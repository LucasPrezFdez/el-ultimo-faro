// Convierte recetas y notas en nodos. Funciona con contexto real u OfflineAudioContext.
import type { Nota } from './musica.ts';
import { duracion, type Capa, type Receta } from './recetas.ts';

export interface Grafo {
  ctx: BaseAudioContext;
  efectos: GainNode;
  musica: GainNode;
  reverb: GainNode;
  filtro: BiquadFilterNode;
  ruido: AudioBuffer;
}
/** Ganancia de cada bus con el mando al máximo. */
export const GANANCIA = { efectos: 4.2, musica: 2.4 };
const CALLA = 0.0001;

/** De 0 (a oscuras) a 1 (depósito lleno) → corte del filtro global. */
export const corteDe = (luz: number): number => 1500 * (18000 / 1500) ** Math.sqrt(Math.max(0, Math.min(1, luz)));

export function creaGrafo(ctx: BaseAudioContext): Grafo {
  const salida = ctx.createGain();
  salida.gain.value = 0.75;
  const compresor = ctx.createDynamicsCompressor();
  compresor.threshold.value = -16;
  compresor.ratio.value = 8;
  compresor.attack.value = 0.002;
  compresor.release.value = 0.18;
  // Tope suave: por mucho que se acumule, nunca pasa de 1.
  const tope = ctx.createWaveShaper();
  tope.curve = Float32Array.from({ length: 2049 }, (_, i) => {
    const x = i / 1024 - 1;
    return Math.abs(x) < 0.6 ? x : Math.sign(x) * (0.6 + 0.35 * Math.tanh((Math.abs(x) - 0.6) / 0.35));
  });
  const filtro = ctx.createBiquadFilter();
  filtro.type = 'lowpass';
  filtro.Q.value = 0.4;
  filtro.frequency.value = corteDe(1);
  filtro.connect(compresor).connect(salida).connect(tope).connect(ctx.destination);

  const efectos = ctx.createGain();
  const musica = ctx.createGain();
  efectos.connect(filtro);
  musica.connect(filtro);

  const n = ctx.sampleRate;
  const ruido = ctx.createBuffer(1, n * 2, n);
  const r = ruido.getChannelData(0);
  for (let i = 0; i < r.length; i++) r[i] = Math.random() * 2 - 1;

  // Sala de piedra mojada: ruido que decae y pierde agudos.
  const largo = Math.floor(n * 1.9);
  const ir = ctx.createBuffer(2, largo, n);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    let previo = 0;
    for (let i = 0; i < largo; i++) {
      const t = i / largo;
      const k = 0.75 - 0.65 * t;
      previo += k * (Math.random() * 2 - 1 - previo);
      d[i] = previo * (1 - t) ** 3;
    }
  }
  const conv = ctx.createConvolver();
  conv.buffer = ir;
  const reverb = ctx.createGain();
  const vuelta = ctx.createGain();
  vuelta.gain.value = 0.55;
  // La vuelta no pasa por los buses: cada envío se toma ya con su volumen aplicado.
  reverb.connect(conv).connect(vuelta).connect(filtro);
  return { ctx, efectos, musica, reverb, filtro, ruido };
}

/** Barrido exponencial seguro. */
function barre(p: AudioParam, [a, b]: readonly [number, number], t: number, dur: number, k = 1): void {
  p.setValueAtTime(Math.max(1, a * k), t);
  if (a !== b) p.exponentialRampToValueAtTime(Math.max(1, b * k), t + dur);
}

function capa(g: Grafo, c: Capa, t0: number, tono: number, destino: AudioNode): AudioScheduledSourceNode[] {
  const { ctx } = g;
  const t = t0 + (c.en ?? 0);
  const fin = t + c.dur;
  const env = ctx.createGain();
  const atq = Math.min(c.atq ?? 0.004, c.dur * 0.7);
  env.gain.setValueAtTime(CALLA, t);
  env.gain.exponentialRampToValueAtTime(c.g, t + atq);
  // Cae a un 4 % y se cierra en recta: el golpe conserva cuerpo y no chasquea.
  env.gain.exponentialRampToValueAtTime(c.g * 0.04, fin - Math.min(0.02, c.dur * 0.1));
  env.gain.linearRampToValueAtTime(0, fin);
  env.connect(destino);
  const fuentes: AudioScheduledSourceNode[] = [];
  let ultimo: AudioNode;
  if (c.o === 'ruido') {
    const s = ctx.createBufferSource();
    s.buffer = g.ruido;
    s.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = c.q ?? 1;
    barre(f.frequency, c.f, t, c.dur, tono);
    s.connect(f);
    ultimo = f;
    s.start(t, Math.random() * 1.5);
    fuentes.push(s);
  } else {
    const o = ctx.createOscillator();
    o.type = c.o;
    barre(o.frequency, c.f, t, c.dur, tono);
    if (c.fm) {
      const m = ctx.createOscillator();
      const mg = ctx.createGain();
      m.frequency.value = c.f[0] * c.fm.razon * tono;
      mg.gain.setValueAtTime(c.f[0] * c.fm.indice * tono, t);
      mg.gain.exponentialRampToValueAtTime(1, fin);
      m.connect(mg).connect(o.frequency);
      m.start(t);
      fuentes.push(m);
    }
    ultimo = o;
    o.start(t);
    fuentes.push(o);
  }
  if (c.filtro) {
    const f = ctx.createBiquadFilter();
    f.type = c.filtro.tipo;
    f.Q.value = c.filtro.q ?? 1;
    barre(f.frequency, c.filtro.f, t, c.dur);
    ultimo.connect(f);
    ultimo = f;
  }
  ultimo.connect(env);
  for (const f of fuentes) f.stop(fin + 0.02);
  return fuentes;
}

export interface Voz {
  fin: number;
  prioridad: number;
  corta(): void;
}

/** Programa un efecto. `tono` varía la afinación; `alAcabar` avisa al liberar. */
export function toca(g: Grafo, r: Receta, t: number, o: { vol?: number; pan?: number; tono?: number; alAcabar?: () => void } = {}): Voz {
  const { ctx } = g;
  const bus = ctx.createGain();
  bus.gain.value = o.vol ?? 1;
  const pan = ctx.createStereoPanner();
  pan.pan.value = o.pan ?? 0;
  bus.connect(pan).connect(g.efectos);
  const envio = ctx.createGain();
  // El envío se toma ya con el volumen de efectos para que el silencio sea real.
  envio.gain.value = r.rev * g.efectos.gain.value;
  pan.connect(envio).connect(g.reverb);
  const fuentes = r.capas.flatMap((c) => capa(g, c, t, o.tono ?? 1, bus));
  let vivas = fuentes.length;
  const libera = () => {
    if (--vivas > 0) return;
    pan.disconnect();
    envio.disconnect();
    o.alAcabar?.();
  };
  for (const f of fuentes) f.onended = libera;
  return {
    fin: t + duracion(r),
    prioridad: r.prioridad,
    corta: () => {
      bus.gain.setTargetAtTime(0, ctx.currentTime, 0.015);
      for (const f of fuentes) f.stop(ctx.currentTime + 0.08);
    },
  };
}

/** Programa una nota de música. `destino` es la ganancia de la pista. */
export function tocaNota(g: Grafo, n: Nota, t0: number, destino: AudioNode, envio: AudioNode): void {
  const { ctx } = g;
  const t = t0 + n.en;
  const fin = t + n.dur;
  const env = ctx.createGain();
  const pan = ctx.createStereoPanner();
  pan.pan.value = n.pan;
  env.connect(pan).connect(destino);
  const fuentes: AudioScheduledSourceNode[] = [];
  const osc = (tipo: OscillatorType, hz: number, a: AudioNode, desafina = 0) => {
    const o = ctx.createOscillator();
    o.type = tipo;
    o.frequency.value = hz;
    o.detune.value = desafina;
    o.connect(a);
    fuentes.push(o);
    return o;
  };
  const filtro = (tipo: BiquadFilterType, f: number, q = 0.7) => {
    const b = ctx.createBiquadFilter();
    b.type = tipo;
    b.frequency.value = f;
    b.Q.value = q;
    b.connect(env);
    return b;
  };
  const modula = (o: OscillatorNode, razon: number, indice: number, cae: number) => {
    const m = ctx.createOscillator();
    const mg = ctx.createGain();
    m.frequency.value = n.hz * razon;
    mg.gain.setValueAtTime(n.hz * indice, t);
    mg.gain.exponentialRampToValueAtTime(0.5, t + cae);
    m.connect(mg).connect(o.frequency);
    fuentes.push(m);
  };
  const percute = (atq = 0.005) => {
    env.gain.setValueAtTime(CALLA, t);
    env.gain.exponentialRampToValueAtTime(n.g, t + atq);
    env.gain.exponentialRampToValueAtTime(n.g * 0.02, fin - Math.min(0.02, n.dur * 0.1));
    env.gain.linearRampToValueAtTime(0, fin);
  };
  const sostiene = (atq: number) => {
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(n.g, t + n.dur * atq);
    env.gain.setValueAtTime(n.g, t + n.dur * 0.7);
    env.gain.linearRampToValueAtTime(0, fin);
  };
  let rev = 0.35;
  switch (n.timbre) {
    case 'colchon': {
      const f = filtro('lowpass', 900);
      osc('sawtooth', n.hz, f, -7);
      osc('triangle', n.hz, f, 6);
      sostiene(0.3);
      break;
    }
    case 'coro': {
      const b = filtro('bandpass', 620, 1.4);
      const o = osc('sawtooth', n.hz, b, -5);
      osc('sawtooth', n.hz, b, 8);
      const lfo = ctx.createOscillator();
      const lg = ctx.createGain();
      lfo.frequency.value = 4.6;
      lg.gain.value = n.hz * 0.006;
      lfo.connect(lg).connect(o.frequency);
      fuentes.push(lfo);
      sostiene(0.35);
      rev = 0.7;
      break;
    }
    case 'cristal':
      modula(osc('sine', n.hz, env), 3.5, 0.9, 0.25);
      percute();
      rev = 0.6;
      break;
    case 'metal':
      modula(osc('sine', n.hz, env), 1.41, 2.2, n.dur * 0.6);
      percute();
      rev = 0.5;
      break;
    case 'pulsada':
      osc('triangle', n.hz, filtro('lowpass', n.hz * 4));
      percute(0.008);
      break;
    case 'gota': {
      const o = osc('sine', n.hz, env);
      o.frequency.setValueAtTime(n.hz * 0.7, t);
      o.frequency.exponentialRampToValueAtTime(n.hz, t + 0.05);
      percute();
      rev = 0.7;
      break;
    }
    case 'bajo': {
      const f = filtro('lowpass', 420, 2);
      osc('triangle', n.hz, f);
      osc('sawtooth', n.hz, f, 4);
      if (n.dur > 1) sostiene(0.12);
      else percute(0.012);
      rev = 0.08;
      break;
    }
    case 'bombo': {
      const o = osc('sine', n.hz, env);
      o.frequency.setValueAtTime(n.hz * 3, t);
      o.frequency.exponentialRampToValueAtTime(n.hz, t + 0.06);
      percute(0.003);
      rev = 0.12;
      break;
    }
    case 'siseo': {
      const s = ctx.createBufferSource();
      s.buffer = g.ruido;
      s.loop = true;
      s.connect(filtro('highpass', 5200));
      fuentes.push(s);
      percute(0.003);
      rev = 0.1;
      break;
    }
  }
  const e = ctx.createGain();
  e.gain.value = rev;
  pan.connect(e).connect(envio);
  let vivas = fuentes.length;
  for (const f of fuentes) {
    f.onended = () => {
      if (--vivas > 0) return;
      pan.disconnect();
      e.disconnect();
    };
    f.start(t);
    f.stop(fin + 0.03);
  }
}

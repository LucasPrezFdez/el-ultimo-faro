// Comprueba en Chrome que cada efecto y cada música suena, no satura y termina.
// Uso: node tools/audio.ts
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

interface Medida {
  id: string;
  pico: number;
  rms: number;
  cola: number;
}
const servidor = await createServer({ server: { port: 5184, strictPort: true }, logLevel: 'error' });
let navegador;
const fallos: string[] = [];
try {
  await servidor.listen();
  navegador = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  const pagina = await navegador.newPage();
  pagina.on('pageerror', (e) => fallos.push(`error de página: ${e.message}`));
  await pagina.route('**/vacia.html', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>audio</title>' }));
  await pagina.goto('http://localhost:5184/vacia.html');
  const medidas = await pagina.evaluate(async (): Promise<Medida[]> => {
    const importa = (r: string) => import(/* @vite-ignore */ r);
    const { creaGrafo, GANANCIA, toca, tocaNota } = await importa('/src/audio/grafo.ts');
    const { RECETAS, duracion } = await importa('/src/audio/recetas.ts');
    const { PISTAS, compas, duracionCompas } = await importa('/src/audio/musica.ts');
    const HZ = 32000;
    const mide = (id: string, b: AudioBuffer, activo: number): Medida => {
      let pico = 0;
      let suma = 0;
      let cola = 0;
      const corte = Math.floor(activo * HZ);
      for (let c = 0; c < b.numberOfChannels; c++) {
        const d = b.getChannelData(c);
        for (let i = 0; i < d.length; i++) {
          const x = Math.abs(d[i]!);
          pico = Math.max(pico, x);
          if (i < corte) suma += x * x;
          if (i > d.length - HZ * 0.1) cola = Math.max(cola, x);
        }
      }
      return { id, pico, rms: Math.sqrt(suma / corte / b.numberOfChannels), cola };
    };
    const rinde = async (id: string, activo: number, programa: (g: { musica: GainNode; efectos: GainNode; reverb: GainNode }) => void) => {
      const ctx = new OfflineAudioContext(2, Math.ceil((activo + 2.6) * HZ), HZ);
      const g = creaGrafo(ctx);
      // Los volúmenes por defecto de la fachada.
      g.efectos.gain.value = 0.7 ** 2 * GANANCIA.efectos;
      g.musica.gain.value = 0.45 ** 2 * GANANCIA.musica;
      programa(g);
      return mide(id, await ctx.startRendering(), activo);
    };
    const res: Medida[] = [];
    for (const [id, r] of Object.entries(RECETAS)) res.push(await rinde(id, duracion(r), (g) => toca(g, r, 0)));
    const pista = (g: { musica: GainNode; reverb: GainNode }, p: string, segundos: number) => {
      const envio = new GainNode(g.musica.context, { gain: g.musica.gain.value * 0.6 });
      envio.connect(g.reverb);
      let fin = 0;
      for (let n = 0, t = 0; t < segundos; n++, t += duracionCompas(p)) {
        for (const x of compas(p, n)) {
          tocaNota(g, x, t, g.musica, envio);
          fin = Math.max(fin, t + x.en + x.dur);
        }
      }
      return fin;
    };
    for (const p of PISTAS) {
      let fin = 0;
      for (let n = 0, t = 0; t < 16; n++, t += duracionCompas(p)) for (const x of compas(p, n)) fin = Math.max(fin, t + x.en + x.dur);
      res.push(await rinde(`música ${p}`, fin, (g) => pista(g, p, 16)));
    }
    // Peor caso: volumen al máximo, música de jefe y diez efectos fuertes a la vez.
    res.push(
      await rinde('peor caso', 12, (g) => {
        g.efectos.gain.value = GANANCIA.efectos;
        g.musica.gain.value = GANANCIA.musica;
        pista(g, 'jefe', 8);
        ['critico', 'recibir', 'golpe_fuego', 'golpe_fisico', 'muerte_jefe', 'fase_jefe', 'marea_inicio', 'fanal', 'victoria', 'vapor'].forEach((id, i) => toca(g, RECETAS[id], 1 + i * 0.045, { vol: 1.35 }));
      }),
    );
    return res;
  });
  for (const m of medidas) {
    const mal = m.rms < 0.004 ? 'no se oye' : m.pico >= 1 ? 'satura' : m.cola > 0.004 ? 'no acaba' : '';
    if (mal) fallos.push(`${m.id}: ${mal}`);
    console.log(`${m.id.padEnd(20)} pico ${m.pico.toFixed(3)}  rms ${m.rms.toFixed(4)}  cola ${m.cola.toFixed(5)} ${mal}`);
  }
  // La fachada real: cambia de pista muchas veces y comprueba que los nodos no se acumulan.
  const vivo = await pagina.evaluate(async () => {
    const { Sonido } = await import(/* @vite-ignore */ '/src/audio/audio.ts' as string);
    let vivos = 0;
    let maximo = 0;
    for (const C of [OscillatorNode, AudioBufferSourceNode]) {
      const start = C.prototype.start;
      C.prototype.start = function (this: AudioScheduledSourceNode, ...a: []) {
        maximo = Math.max(maximo, ++vivos);
        this.addEventListener('ended', () => vivos--);
        return start.apply(this, a);
      };
    }
    const s = new Sonido();
    s.volumen(0.7, 0.45);
    s.desbloquea();
    const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
    await espera(300);
    for (const b of ['galeria', 'viviendas', 'maquinas', 'coral', 'fosa', null]) {
      s.ambiente(b, false, 0.5);
      for (let k = 0; k < 30; k++) s.interfaz('elegir');
      await espera(500);
    }
    s.ambiente('fosa', true, 0.1);
    await espera(6000);
    const enJefe = vivos;
    s.silencio();
    // La nota más larga programada (dos compases de la fosa) dura unos 12 s.
    await espera(15000);
    return { maximo, enJefe, alFinal: vivos };
  });
  console.log(`fachada en vivo: máximo ${vivo.maximo} fuentes, ${vivo.enJefe} con música de jefe, ${vivo.alFinal} tras el silencio`);
  if (vivo.enJefe === 0) fallos.push('la música en vivo no programa notas');
  if (vivo.alFinal > 0) fallos.push('quedan fuentes tras el silencio');
  if (vivo.maximo > 400) fallos.push('se acumulan fuentes');
} finally {
  await navegador?.close();
  await servidor.close();
}
if (fallos.length) {
  console.error(`\nFallos:\n${fallos.join('\n')}`);
  process.exitCode = 1;
} else console.log('\nAudio correcto.');

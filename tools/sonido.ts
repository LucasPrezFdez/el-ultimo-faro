// Renderiza en Chrome, sin altavoces, cada efecto y cada pista tal como suenan
// en el juego y mide pico, volumen y chasquidos. Uso: node tools/sonido.ts
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

interface Medida { id: string; pico: number; rms: number; cola: number; inicio: number }
const servidor = await createServer({ server: { port: 5198, strictPort: true }, logLevel: 'error' });
await servidor.listen();
const nav = await chromium.launch({ channel: 'chrome' });
const fallos: string[] = [];
try {
  const p = await nav.newPage();
  await p.goto('http://localhost:5198/');
  const { efectos, pistas, mudo, aluvion } = await p.evaluate(async () => {
    const raiz = '/src/audio/';
    const G = (await import(/* @vite-ignore */ `${raiz}grafo.ts`)) as typeof import('../src/audio/grafo.ts');
    const R = (await import(/* @vite-ignore */ `${raiz}recetas.ts`)) as typeof import('../src/audio/recetas.ts');
    const M = (await import(/* @vite-ignore */ `${raiz}musica.ts`)) as typeof import('../src/audio/musica.ts');
    const HZ = 44100;
    const mide = (id: string, b: AudioBuffer, dur: number): Medida => {
      const canales = [b.getChannelData(0), b.getChannelData(1)];
      let pico = 0;
      let suma = 0;
      const n = Math.floor(dur * HZ);
      for (const d of canales) for (let i = 0; i < d.length; i++) {
        const a = Math.abs(d[i]!);
        if (!Number.isFinite(a)) throw new Error(`${id}: muestra no finita`);
        if (a > pico) pico = a;
        if (i < n) suma += a * a;
      }
      const ventana = (de: number) => Math.max(...canales.map((d) => d.subarray(de, de + 200).reduce((m, x) => Math.max(m, Math.abs(x)), 0)));
      return { id, pico, rms: Math.sqrt(suma / (2 * n)), cola: ventana(b.length - 200), inicio: Math.abs(canales[0]![0]!) };
    };
    const pinta = async (seg: number, vol: number, f: (g: ReturnType<typeof G.creaGrafo>) => void) => {
      const ctx = new OfflineAudioContext(2, Math.ceil(seg * HZ), HZ);
      const g = G.creaGrafo(ctx);
      // Los volúmenes con los que arranca el juego.
      g.efectos.gain.value = (0.7 * vol) ** 2 * G.GANANCIA.efectos;
      g.musica.gain.value = (0.45 * vol) ** 2 * G.GANANCIA.musica;
      f(g);
      return ctx.startRendering();
    };
    const ids = Object.keys(R.RECETAS) as (keyof typeof R.RECETAS)[];
    const efectos: Medida[] = [];
    for (const id of ids) {
      const r = R.receta(id);
      const d = R.duracion(r);
      efectos.push(mide(id, await pinta(d + 2.5, 1, (g) => void G.toca(g, r, 0.01)), d));
    }
    const pistas: Medida[] = [];
    for (const pista of M.PISTAS) {
      const c = M.duracionCompas(pista);
      const seg = 8 * c;
      pistas.push(mide(pista, await pinta(seg, 1, (g) => {
        const gan = g.ctx.createGain();
        const envio = g.ctx.createGain();
        gan.gain.value = M.NIVEL[pista];
        envio.gain.value = g.musica.gain.value * 0.6;
        gan.connect(g.musica);
        envio.connect(g.reverb);
        for (let k = 0; k < 8; k++) for (const n of M.compas(pista, k)) G.tocaNota(g, n, k * c + 0.05, gan, envio);
      }), seg));
    }
    const mudo = mide('mudo', await pinta(3, 0, (g) => void G.toca(g, R.receta('victoria'), 0.01)), 3);
    // El peor caso: todos los efectos a la vez con el volumen al máximo.
    const aluvion = mide('aluvión', await pinta(4, 1 / 0.7, (g) => ids.forEach((id) => void G.toca(g, R.receta(id), 0.01))), 4);
    return { efectos, pistas, mudo, aluvion };
  });
  const db = (x: number) => (x > 0 ? (20 * Math.log10(x)).toFixed(1) : '−∞').padStart(6);
  const comprueba = (c: boolean, m: string) => void (c || fallos.push(m));
  for (const [titulo, l] of [['Efectos', efectos], ['Música', pistas]] as const) {
    console.log(`${titulo} (pico y volumen medio en dBFS)`);
    for (const m of [...l].sort((a, b) => b.rms - a.rms)) console.log(`  ${m.id.padEnd(20)} ${db(m.pico)} ${db(m.rms)}`);
  }
  for (const m of [...efectos, ...pistas]) {
    comprueba(m.pico < 0.96, `${m.id} roza la saturación`);
    comprueba(m.pico > 0.01, `${m.id} casi no se oye`);
    comprueba(m.inicio < 0.02, `${m.id} empieza con un chasquido`);
  }
  for (const m of efectos) comprueba(m.cola < 0.01, `${m.id} se corta antes de apagarse`);
  comprueba(mudo.pico === 0, 'con el volumen a cero se oye algo');
  comprueba(aluvion.pico < 1, 'todo a la vez satura');
  const r = pistas.map((m) => 20 * Math.log10(m.rms));
  comprueba(Math.max(...r) - Math.min(...r) < 9, 'hay demasiada diferencia de volumen entre pistas');
  console.log(`Todo a la vez, al máximo: ${db(aluvion.pico)} dBFS. Volumen a cero: ${mudo.pico === 0 ? 'silencio' : 'suena'}.`);
} finally {
  await nav.close();
  await servidor.close();
}
console.log(fallos.length ? `Fallos:\n${fallos.join('\n')}` : 'Sonido correcto.');
process.exit(fallos.length ? 1 : 0);

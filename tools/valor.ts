// Mide lo que aporta cada talento y objeto: lo regala al empezar y compara con las mismas semillas sin él.
// Uso: node tools/valor.ts [--n 198] [--hilos 8] [--solo id,id] [--salida valor.tmp.json]
import { appendFileSync } from 'node:fs';
import { writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { creaBot, juega } from '../src/bots/bots.ts';
import { CLASES, HABILIDADES, OBJETOS } from '../src/datos/catalogo.ts';
import { Juego } from '../src/nucleo/motor.ts';
import type { Clase } from '../src/nucleo/tipos.ts';

interface Prueba {
  id: string;
  clases: Clase[];
}
interface Medida extends Prueba {
  /** Fracción de victorias y planta media. */
  gana: number;
  piso: number;
}
const TODAS = CLASES.map((c) => c.id);

function regala(j: Juego, id: string): void {
  if (!id) return;
  const g = j.jug;
  const o = OBJETOS.find((x) => x.id === id);
  if (!o) g.habilidades.push({ id, nivel: 1, recarga: 0 });
  else if (o.hueco === 'arma') g.arma = id;
  else if (o.hueco === 'abrigo') g.abrigo = id;
  else if (o.hueco === 'farol') g.farolObj = id;
  else if (o.hueco === 'reliquia') g.reliquias.push(id);
  else g.consumibles.push(id, id);
  j.refresca();
  g.vida = Math.min(g.vida, j.vidaMax());
  g.luz = Math.min(g.luz, j.luzMax());
}
function mide(p: Prueba, n: number): Medida {
  let gana = 0;
  let piso = 0;
  for (let i = 0; i < n; i++) {
    const semilla = 40_000_000 + i;
    const j = Juego.nueva(semilla, p.clases[i % p.clases.length]!);
    regala(j, p.id);
    const r = juega(j, creaBot('experto', semilla));
    if (r.gana) gana++;
    piso += r.piso;
  }
  return { ...p, gana: gana / n, piso: piso / n };
}

if (!isMainThread) {
  parentPort!.on('message', (p: Prueba) => parentPort!.postMessage(mide(p, workerData as number)));
} else {
  const arg = (k: string, d: string) => {
    const i = process.argv.indexOf(`--${k}`);
    return i >= 0 ? process.argv[i + 1]! : d;
  };
  const n = Number(arg('n', '198'));
  const solo = arg('solo', '').split(',').filter(Boolean);
  const pruebas: Prueba[] = [
    ...HABILIDADES.filter((h) => !CLASES.some((c) => c.habilidades.includes(h.id))).map((h) => ({ id: h.id, clases: h.clase === 'comun' ? TODAS : [h.clase] })),
    ...OBJETOS.map((o) => ({ id: o.id, clases: TODAS })),
  ].filter((p) => !solo.length || solo.includes(p.id));
  // Referencias: el conjunto de clases y cada una por separado.
  const cola: Prueba[] = [{ id: '', clases: TODAS }, ...TODAS.map((c) => ({ id: '', clases: [c] })), ...pruebas];
  const total = cola.length;
  const hechas: Medida[] = [];
  const base = new Map<string, Medida>();
  const hilos = Math.min(total, Number(arg('hilos', String(Math.max(1, availableParallelism() - 1)))));
  const termina = () => {
    const l = hechas
      .filter((m) => m.id)
      .map((m) => {
        const b = base.get(m.clases.join())!;
        return { id: m.id, victorias: Math.round((m.gana - b.gana) * 1000) / 10, plantas: Math.round((m.piso - b.piso) * 100) / 100 };
      })
      .sort((a, b) => b.plantas - a.plantas);
    writeFileSync(arg('salida', 'valor.tmp.json'), JSON.stringify(l, null, 1));
    for (const x of l) console.log(`${x.id.padEnd(24)} ${x.victorias >= 0 ? '+' : ''}${x.victorias.toFixed(1)} puntos   ${x.plantas >= 0 ? '+' : ''}${x.plantas.toFixed(2)} plantas`);
  };
  for (let h = 0; h < hilos; h++) {
    const w = new Worker(new URL(import.meta.url), { workerData: n });
    const da = () => {
      const p = cola.shift();
      if (p) w.postMessage(p);
      else void w.terminate();
    };
    w.on('message', (m: Medida) => {
      hechas.push(m);
      // Rastro parcial: si se corta, no se pierde lo medido.
      appendFileSync(`${arg('salida', 'valor.tmp.json')}l`, `${JSON.stringify(m)}\n`);
      process.stderr.write(`${hechas.length}/${total}\n`);
      if (!m.id) base.set(m.clases.join(), m);
      if (hechas.length === total) termina();
      da();
    });
    da();
  }
}

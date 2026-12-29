// Simula partidas en varios hilos y resume el equilibrio.
// Uso: node tools/simular.ts [--n 2000] [--niveles novato,medio,experto] [--clases a,b] [--semilla 1] [--json ruta] [--guardia 0-8] [--breve]
import { mkdirSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { creaBot, juega, PESOS, type NivelBot } from '../src/bots/bots.ts';
import { CLASES, HABILIDADES, OBJETOS } from '../src/datos/catalogo.ts';
import { AJUSTE, EQ } from '../src/nucleo/equilibrio.ts';
import { Juego } from '../src/nucleo/motor.ts';
import type { Clase } from '../src/nucleo/tipos.ts';

/** Ajustes de prueba: --eq vidaJefe=0.6,marea=180 --aj farero.vida=1.1 */
function ajusta(eq: string, aj: string, pb: string): void {
  for (const x of pb.split(',').filter(Boolean)) {
    const [k, v] = x.split('=');
    if (!(k! in PESOS)) throw new Error('No existe PESOS.' + k);
    (PESOS as Record<string, number>)[k!] = Number(v);
  }
  for (const x of eq.split(',').filter(Boolean)) {
    const [k, v] = x.split('=');
    // Las listas se tocan por posición: farolGasto.2=1
    const [c, i] = k!.split('.') as [string, string | undefined];
    if (!(c in EQ)) throw new Error('No existe EQ.' + c);
    if (i !== undefined) (EQ as unknown as Record<string, number[]>)[c]![Number(i)] = Number(v);
    else (EQ as unknown as Record<string, number>)[c] = Number(v);
  }
  for (const x of aj.split(',').filter(Boolean)) {
    const [k, v] = x.split('=');
    const [c, q] = k!.split('.') as [Clase, 'vida' | 'dano'];
    AJUSTE[c][q] = Number(v);
  }
}

interface Encargo {
  nivel: NivelBot;
  clase: Clase;
  semilla: number;
}
interface Ficha extends Encargo {
  gana: boolean;
  piso: number;
  turnos: number;
  invalidas: number;
  bloqueo: boolean;
  motivos: string[];
  conEnemigo: number;
  pulsaciones: number;
  acciones: number;
  turnosNormal: number;
  plantasNormal: number;
  causa: string;
  bajas: number;
  luz: number;
  oscuro: number;
  objetos: string[];
  habilidades: string[];
  usos: Record<string, number>;
}

if (!isMainThread) {
  const { lista, eq, aj, pb, guardia } = workerData as { lista: Encargo[]; eq: string; aj: string; pb: string; guardia: number };
  ajusta(eq, aj, pb);
  for (const e of lista) {
    const j = Juego.nueva(e.semilla, e.clase, 1, guardia);
    const r = juega(j, creaBot(e.nivel, e.semilla));
    const m = j.g.marcas;
    const f: Ficha = { ...e, gana: r.gana, piso: r.piso, turnos: r.turnos, invalidas: r.invalidas, bloqueo: r.bloqueo, motivos: r.motivos, conEnemigo: r.conEnemigo, pulsaciones: r.pulsaciones, acciones: r.acciones, turnosNormal: r.turnosNormal, plantasNormal: r.plantasNormal, causa: r.causa, bajas: m.bajas, luz: Math.round(m.luzGastada), oscuro: m.turnosOscuro, objetos: m.objetos, habilidades: j.jug.habilidades.map((h) => h.id), usos: m.usos };
    parentPort!.postMessage(f);
  }
} else {
  const arg = (n: string, d: string) => {
    const i = process.argv.indexOf(`--${n}`);
    return i >= 0 ? process.argv[i + 1]! : d;
  };
  const n = Number(arg('n', '2000'));
  const niveles = arg('niveles', 'novato,medio,experto').split(',') as NivelBot[];
  const clases = arg('clases', CLASES.map((c) => c.id).join(',')).split(',') as Clase[];
  const semilla = Number(arg('semilla', '1'));
  const encargos: Encargo[] = [];
  for (let i = 0; i < n; i++) {
    const clase = clases[i % clases.length]!;
    const nivel = niveles[Math.floor(i / clases.length) % niveles.length]!;
    encargos.push({ nivel, clase, semilla: semilla * 100003 + i });
  }
  const hilos = Math.min(Math.max(1, Number(arg('hilos', String(availableParallelism() - 1)))), encargos.length);
  const t0 = Date.now();
  const fichas: Ficha[] = [];
  await Promise.all(
    Array.from({ length: hilos }, (_, h) => {
      const w = new Worker(new URL(import.meta.url), { workerData: { lista: encargos.filter((_, i) => i % hilos === h), eq: arg('eq', ''), aj: arg('aj', ''), pb: arg('pb', ''), guardia: Number(arg('guardia', '0')) } });
      w.on('message', (f: Ficha) => fichas.push(f));
      return new Promise<void>((ok, mal) => {
        w.on('error', mal);
        w.on('exit', (c) => (c ? mal(new Error(`hilo terminado con ${c}`)) : ok()));
      });
    }),
  );
  const pct = (a: number, b: number) => (b ? `${((100 * a) / b).toFixed(1)} %` : '—');
  const media = (l: number[]) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0);
  console.log(`${fichas.length} partidas en ${((Date.now() - t0) / 1000).toFixed(0)} s con ${hilos} hilos`);
  for (const nv of niveles) {
    const l = fichas.filter((f) => f.nivel === nv);
    const g = l.filter((f) => f.gana);
    console.log(`\n${nv}: ${pct(g.length, l.length)} victorias · turnos al ganar ${media(g.map((f) => f.turnos)).toFixed(0)} · bloqueos ${l.filter((f) => f.bloqueo).length} · acciones inválidas ${l.reduce((a, f) => a + f.invalidas, 0)}`);
    const suma = (g: (f: Ficha) => number) => l.reduce((a, f) => a + g(f), 0);
    console.log(`  ritmo: enemigos a la vista el ${((100 * suma((f) => f.conEnemigo)) / l.length).toFixed(0)} % de los turnos y el ${((100 * suma((f) => f.conEnemigo * f.acciones)) / suma((f) => f.pulsaciones)).toFixed(0)} % de las pulsaciones · ${(suma((f) => f.turnosNormal) / Math.max(1, suma((f) => f.plantasNormal))).toFixed(0)} turnos por planta normal`);
    const mot = new Map<string, number>();
    for (const f of l) for (const x of f.motivos) mot.set(x, (mot.get(x) ?? 0) + 1);
    if (mot.size) console.log(`  motivos: ${[...mot].map(([x, y]) => `${x} ${y}`).join(', ')}`);
    for (const c of clases) {
      const k = l.filter((f) => f.clase === c);
      const v = k.filter((f) => f.gana).length;
      const p = v / Math.max(1, k.length);
      const err = 196 * Math.sqrt((p * (1 - p)) / Math.max(1, k.length));
      console.log(`  ${c.padEnd(15)} ${pct(v, k.length).padStart(7)} ±${err.toFixed(1)}  (${k.length})  planta media ${(media(k.map((f) => f.piso)) + 1).toFixed(1)}`);
    }
    console.log(`  planta media global ${(media(l.map((f) => f.piso)) + 1).toFixed(2)}`);
    if (process.argv.includes('--breve')) continue;
    const mu = l.filter((f) => !f.gana);
    const porPiso = Array.from({ length: 15 }, (_, p) => mu.filter((f) => f.piso === p).length);
    console.log(`  muertes por planta: ${porPiso.map((x, p) => `${p + 1}:${((100 * x) / Math.max(1, mu.length)).toFixed(0)}%`).join(' ')}`);
    const marea = mu.filter((f) => f.causa === 'la marea');
    if (marea.length) console.log(`  ahogados por planta: ${marea.map((f) => f.piso + 1).sort((a, b) => a - b).join(' ')}`);
    const causas = new Map<string, number>();
    for (const f of mu) causas.set(f.causa, (causas.get(f.causa) ?? 0) + 1);
    console.log(`  causas: ${[...causas].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([c, x]) => `${c} ${x}`).join(', ')}`);
  }
  if (!process.argv.includes('--breve') && niveles.includes('experto')) {
    const ex = fichas.filter((f) => f.nivel === 'experto');
    const tabla = (ids: string[], tiene: (f: Ficha, id: string) => boolean, claseDe?: (id: string) => string) => {
      const filas = ids.map((id) => {
        const cl = claseDe?.(id);
        const base = cl && cl !== 'comun' ? ex.filter((f) => f.clase === cl) : ex;
        const con = base.filter((f) => f.piso >= 5 && tiene(f, id));
        const sin = base.filter((f) => f.piso >= 5 && !tiene(f, id));
        const g = con.filter((f) => f.gana).length / Math.max(1, con.length);
        const s = sin.filter((f) => f.gana).length / Math.max(1, sin.length);
        return { id, n: con.length, dif: g - s, g };
      });
      const suf = filas.filter((f) => f.n >= 12).sort((a, b) => b.dif - a.dif);
      const p = (f: (typeof filas)[number]) => `${f.id} ${f.dif >= 0 ? '+' : ''}${(100 * f.dif).toFixed(0)} (${f.n})`;
      console.log(`    mejores: ${suf.slice(0, 10).map(p).join(', ')}`);
      console.log(`    peores:  ${suf.slice(-10).map(p).join(', ')}`);
      const cero = filas.filter((f) => f.n === 0).map((f) => f.id);
      if (cero.length) console.log(`    nunca vistos: ${cero.join(', ')}`);
    };
    console.log('\nDiferencia de victorias con y sin (experto, pasada la planta 6):');
    console.log('  habilidades');
    tabla(HABILIDADES.map((h) => h.id), (f, id) => f.habilidades.includes(id), (id) => HABILIDADES.find((h) => h.id === id)!.clase);
    console.log('  objetos');
    tabla(OBJETOS.map((o) => o.id), (f, id) => f.objetos.includes(id));
    const sinUso = HABILIDADES.filter((h) => h.tipo === 'activa' && ex.some((f) => f.habilidades.includes(h.id)) && !ex.some((f) => f.usos[h.id]));
    console.log(`  activas aprendidas y nunca usadas: ${sinUso.map((h) => h.id).join(', ') || 'ninguna'}`);
  }
  const ruta = arg('json', '');
  if (ruta) {
    mkdirSync('informes-sim', { recursive: true });
    writeFileSync(ruta, JSON.stringify(fichas));
  }
}

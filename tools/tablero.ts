// Capturas y rendimiento del tablero en escenas fijas. Sale con error si un dibujo pasa de media del límite.
// Uso: node tools/tablero.ts [filtro] [--limite=8]
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import type { Banco, Escena } from '../src/ui/tablero/prueba.ts';

const SALIDA = 'capturas-tmp';
mkdirSync(SALIDA, { recursive: true });
const args = process.argv.slice(2);
const filtro = args.find((a) => !a.startsWith('--')) ?? '';
/** Milisegundos por dibujo: medio fotograma a 60 por segundo. */
const LIMITE = Number(args.find((a) => a.startsWith('--limite='))?.slice(9) ?? 8);
const contraste = { altoContraste: true, paleta: 'rojoverde' as const };
const escenas: [string, Escena, ('ser' | 'area' | 'camino')?][] = [
  ['galeria', { piso: 0, poblada: true, turnos: 2 }],
  ['viviendas', { piso: 3, poblada: true, explora: true, turnos: 2 }],
  ['maquinas', { piso: 6, poblada: true, explora: true, turnos: 2 }],
  ['coral', { piso: 9, poblada: true, explora: true, turnos: 2 }],
  ['fosa', { piso: 12, poblada: true, explora: true, turnos: 2 }],
  ['jefe', { piso: 5, explora: true, turnos: 3 }],
  ['oscuridad', { piso: 3, poblada: true, farol: 0, turnos: 2 }],
  ['superficies', { piso: 7, superficies: true, explora: true, turnos: 1 }],
  ['punteria', { piso: 1, poblada: true, turnos: 1 }, 'area'],
  ['camino', { piso: 9, turnos: 1 }, 'camino'],
  ['marea', { piso: 4, marea: true, explora: true, turnos: 0 }],
  ['zonatexto', { piso: 5, jefe: 'regulador', explora: true, turnos: 0, en: 2, ajustes: { escalaTexto: 1.5 } }],
  ['cubierto', { piso: 8, jefe: 'regulador', explora: true, turnos: 0, junto: [0, -1], clase: 'buzo' }],
  ['flanco', { piso: 14, jefe: 'luz_falsa', explora: true, turnos: 0, junto: [1, 0], clase: 'contrabandista' }],
  ['texto150', { piso: 3, poblada: true, explora: true, turnos: 2, ajustes: { escalaTexto: 1.5 } }],
  ['hallazgos', { piso: 9, hallazgos: true, turnos: 1 }],
  ['contraste', { piso: 6, poblada: true, explora: true, turnos: 2, ajustes: contraste }],
];

const servidor = await createServer({ server: { port: 5182, strictPort: true }, logLevel: 'error' });
await servidor.listen();
const nav = await chromium.launch({ channel: 'chrome' });
let mal = 0;
try {
  const pag = await nav.newPage({ viewport: { width: 900, height: 900 } });
  pag.on('pageerror', (e) => (mal++, console.error('ERROR', e.message)));
  pag.on('console', (m) => m.type() === 'error' && (mal++, console.error('CONSOLA', m.text())));
  await pag.goto('http://localhost:5182/tablero.html');
  await pag.waitForFunction(() => 'banco' in window);
  for (const [nombre, e, capa] of escenas) {
    if (!nombre.includes(filtro)) continue;
    await pag.evaluate(([e, capa]) => {
      const b = (window as unknown as { banco: Banco }).banco;
      b.monta(e);
      if (capa) b.apunta(capa);
    }, [e, capa] as const);
    // El primer dibujo llena las cachés: no cuenta.
    await pag.waitForTimeout(400);
    await pag.evaluate(() => (window as unknown as { banco: Banco }).banco.reiniciaCoste());
    await pag.waitForTimeout(700);
    const ms = await pag.evaluate(() => (window as unknown as { banco: Banco }).banco.coste);
    await pag.screenshot({ path: `${SALIDA}/${nombre}.png` });
    console.log(nombre.padEnd(12), `${ms.toFixed(2)} ms`);
    // Sin medida tampoco vale: la prueba no habría probado nada.
    if (!(ms > 0 && ms <= LIMITE)) {
      mal++;
      console.error(`RENDIMIENTO ${nombre}: ${ms.toFixed(2)} ms de media; el límite es ${LIMITE}`);
    }
  }
  if (!filtro || 'anima'.includes(filtro)) {
    // Duración real de turnos con animación, y dos fotogramas intermedios.
    const t = await pag.evaluate(async () => {
      const b = (window as unknown as { banco: Banco }).banco;
      b.monta({ piso: 3, poblada: true, turnos: 1 });
      const r: number[] = [];
      for (let i = 0; i < 12; i++) {
        const g = b.juego.golpeables()[0];
        r.push(await b.anima(g ? { t: 'golpear', a: g.p } : { t: 'esperar' }));
      }
      return r;
    });
    console.log('turnos (ms):', t.map(Math.round).join(' '));
    await pag.evaluate(() => {
      const b = (window as unknown as { banco: Banco }).banco;
      const g = b.juego.golpeables()[0];
      void b.anima(g ? { t: 'golpear', a: g.p } : { t: 'esperar' });
    });
    await pag.waitForTimeout(110);
    await pag.screenshot({ path: `${SALIDA}/anima.png` });
  }
} finally {
  await nav.close();
  await servidor.close();
}
process.exit(mal ? 1 : 0);

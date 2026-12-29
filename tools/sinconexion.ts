// Comprueba sobre dist/ que la segunda visita funciona sin red y que una
// versión nueva llega sola. Uso: npm run build && node tools/sinconexion.ts
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const PUERTO = 5191;
// Misma subcarpeta que en GitHub Pages: las rutas deben ser relativas.
const BASE = '/el-ultimo-faro/';
const DIR = '.cache/sinconexion';
rmSync(DIR, { recursive: true, force: true });
mkdirSync('.cache', { recursive: true });
cpSync('dist', DIR, { recursive: true });

const fallos: string[] = [];
const comprueba = (c: boolean, m: string) => {
  console.log(`${c ? '✓' : '✗'} ${m}`);
  if (!c) fallos.push(m);
};
const servidor = await preview({ base: BASE, build: { outDir: DIR }, preview: { port: PUERTO, strictPort: true }, logLevel: 'error' });
const nav = await chromium.launch({ channel: 'chrome' });
try {
  const ctx = await nav.newContext({ locale: 'es-ES' });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => fallos.push(`excepción: ${e.message}`));
  await p.goto(`http://localhost:${PUERTO}${BASE}`);
  await p.waitForSelector('.menu h1');
  const alcance = await p.evaluate(async () => (await navigator.serviceWorker.ready).scope);
  comprueba(alcance.endsWith(BASE), 'el service worker se instala con el alcance de la subcarpeta');

  await ctx.setOffline(true);
  await p.goto(`http://localhost:${PUERTO}${BASE}?prueba`);
  await p.waitForSelector('.menu h1', { timeout: 10_000 });
  await p.getByRole('button', { name: /Nueva guardia/ }).click();
  await p.getByRole('button', { name: 'Empezar a bajar' }).click();
  await p.waitForSelector('.partida');
  await p.keyboard.press(' ');
  await p.waitForTimeout(400);
  comprueba((await p.evaluate(() => (window as unknown as { __faro: { juego(): { g: { turno: number } } } }).__faro.juego().g.turno)) >= 1, 'sin red se carga y se juega un turno');
  const faltan = await p.evaluate(async () => {
    const l = [...document.querySelectorAll<HTMLLinkElement>('link[rel=icon],link[rel=manifest],link[rel=apple-touch-icon],link[rel=stylesheet]')].map((x) => x.href);
    const r = await Promise.all(l.map((u) => fetch(u).then((x) => (x.ok ? '' : u), () => u)));
    return r.filter(Boolean);
  });
  comprueba(faltan.length === 0, `iconos, estilo y manifiesto también sin red ${faltan.join(' ')}`);
  await ctx.setOffline(false);

  // Se publica otra versión: el HTML nuevo se ve en la primera recarga y la caché vieja se retira.
  writeFileSync(`${DIR}/index.html`, readFileSync(`${DIR}/index.html`, 'utf8').replace('<title>', '<title>Nueva · '));
  writeFileSync(`${DIR}/sw.js`, readFileSync(`${DIR}/sw.js`, 'utf8').replace(/faro-\w{12}/, 'faro-version-nueva'));
  await p.goto(`http://localhost:${PUERTO}${BASE}`);
  comprueba((await p.title()).startsWith('Nueva'), 'una versión nueva llega en la primera recarga');
  let claves: string[] = [];
  for (let k = 0; k < 40 && claves.join() !== 'faro-version-nueva'; k++) {
    await p.waitForTimeout(150);
    claves = await p.evaluate(() => caches.keys());
  }
  comprueba(claves.join() === 'faro-version-nueva', `solo queda la caché nueva (${claves.join()})`);
  await ctx.setOffline(true);
  await p.reload();
  comprueba((await p.title()).startsWith('Nueva'), 'sin red se ve la última versión');
} catch (e) {
  fallos.push(`la prueba se ha interrumpido: ${(e as Error).message}`);
} finally {
  await nav.close();
  await servidor.close();
  rmSync(DIR, { recursive: true, force: true });
}
if (fallos.length) {
  console.error(`\nFallos:\n${[...new Set(fallos)].join('\n')}`);
  process.exit(1);
}
console.log('\nSin conexión: todo en orden.');
process.exit(0);

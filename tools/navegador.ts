// Prueba en navegador real: menús, partida por teclado, guardado y móvil.
// Uso: node tools/navegador.ts [--url=https://…] [--turnos=60] [--puerto=5183]
// Usa el Chrome instalado (no descarga nada) y deja capturas en capturas-tmp/.
import { mkdirSync } from 'node:fs';
import { chromium, type Browser, type Page } from 'playwright-core';
import { createServer, type ViteDevServer } from 'vite';
import type { Juego } from '../src/nucleo/motor.ts';

const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const TURNOS = Number(arg('turnos') ?? 60);
const PUERTO = Number(arg('puerto') ?? 5183);
const DIR = 'capturas-tmp';
mkdirSync(DIR, { recursive: true });

declare global {
  interface Window {
    __faro?: { juego: () => Juego | null; actua: (a: unknown) => unknown; centro: (p: number) => { x: number; y: number } | null };
  }
}
const fallos: string[] = [];
const comprueba = (c: boolean, m: string) => {
  console.log(`${c ? '✓' : '✗'} ${m}`);
  if (!c) fallos.push(m);
};
function vigila(p: Page, nombre: string): void {
  p.on('console', (m) => m.type() === 'error' && fallos.push(`${nombre}: consola: ${m.text()}`));
  p.on('pageerror', (e) => fallos.push(`${nombre}: excepción: ${e.message}`));
  p.on('requestfailed', (r) => fallos.push(`${nombre}: petición fallida: ${r.url()}`));
}
const foto = (p: Page, n: string) => p.screenshot({ path: `${DIR}/${n}.png` });
const estado = (p: Page) =>
  p.evaluate(() => {
    const j = window.__faro?.juego();
    if (!j) return null;
    const g = j.g;
    return { turno: g.turno, piso: g.nivel.piso, estado: g.estado, vida: g.jugador.vida, p: g.jugador.p, eleccion: !!j.eleccion, cerca: j.golpeables().map((s) => s.p), farol: g.jugador.farol, enemigos: j.enemigos().filter((s) => j.ve(s) > 0).length };
  });
/** Desbordes horizontales y botones demasiado pequeños o fuera de la vista. */
const maqueta = (p: Page) =>
  p.evaluate(() => {
    const malos: string[] = [];
    if (document.documentElement.scrollWidth > innerWidth + 1) malos.push(`desborda ${document.documentElement.scrollWidth} > ${innerWidth}`);
    for (const b of document.querySelectorAll<HTMLElement>('.partida button')) {
      const r = b.getBoundingClientRect();
      if (!r.width || b.closest('.lado')) continue;
      if (r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.left < -1) malos.push(`fuera: ${b.textContent}`);
    }
    return malos;
  });

/** Juega con pulsaciones reales. */
async function juegaTurnos(p: Page, hasta: number): Promise<void> {
  for (let k = 0; k < hasta * 6; k++) {
    const e = await estado(p);
    if (!e || e.estado !== 'jugando' || e.turno >= hasta) return;
    if (e.eleccion || (await p.locator('.dialogo').count())) {
      await p.waitForSelector('.dialogo', { timeout: 3000 });
      await p.keyboard.press('1');
      await p.waitForTimeout(80);
      if (await p.locator('.dialogo button.opcion').count()) await p.keyboard.press('Enter');
      continue;
    }
    if (e.cerca.length) {
      const d = e.cerca[0]! - e.p;
      await p.keyboard.press(d === 1 ? 'ArrowRight' : d === -1 ? 'ArrowLeft' : d > 0 ? 'ArrowDown' : 'ArrowUp');
    } else if (!e.enemigos && k % 3 === 0) {
      await p.keyboard.press('o');
      await p.waitForTimeout(500);
    } else await p.keyboard.press(['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', ' '][Math.floor(Math.random() * 5)]!);
    await p.waitForTimeout(40);
  }
}

let servidor: ViteDevServer | null = null;
let nav: Browser | null = null;
try {
  let url = arg('url');
  if (!url) {
    servidor = await createServer({ server: { port: PUERTO, strictPort: true }, logLevel: 'error' });
    await servidor.listen();
    url = `http://localhost:${PUERTO}/`;
  }
  url += `${url.includes('?') ? '&' : '?'}prueba`;
  nav = await chromium.launch({ channel: 'chrome', headless: true });

  // ── Escritorio ──
  const ctx = await nav.newContext({ viewport: { width: 1366, height: 768 }, locale: 'es-ES' });
  const p = await ctx.newPage();
  vigila(p, 'escritorio');
  await p.goto(url, { waitUntil: 'load' });
  await p.waitForSelector('.menu h1');
  comprueba((await p.title()) === 'El Último Faro', 'la página carga con su título');
  await foto(p, '01-menu');
  for (const [n, t] of [['Códice', '02-codice'], ['Hoja de servicio', '03-servicio'], ['Opciones', '04-opciones'], ['Ayuda', '05-ayuda']] as const) {
    await p.getByRole('button', { name: n, exact: true }).click();
    await p.waitForSelector('.dialogo');
    await p.waitForTimeout(200);
    await foto(p, t);
    await p.keyboard.press('Escape');
    comprueba((await p.locator('.dialogo').count()) === 0, `${n}: abre y se cierra con Escape`);
  }
  // Reasignar una tecla y comprobar que el foco no sale del diálogo
  await p.getByRole('button', { name: 'Opciones', exact: true }).click();
  await p.locator('.bloque-teclas summary').click();
  await p.locator('[data-orden="farol"]').click();
  await p.keyboard.press('k');
  comprueba((await p.locator('[data-orden="farol"] kbd').textContent()) === 'K', 'se puede reasignar una tecla');
  for (let k = 0; k < 60; k++) await p.keyboard.press('Tab');
  comprueba(await p.evaluate(() => !!document.activeElement?.closest('.dialogo')), 'el foco no escapa del diálogo');
  await p.getByRole('button', { name: 'Restaurar teclas' }).click();
  await p.keyboard.press('Escape');
  // Tutorial
  await p.getByRole('button', { name: /Aprender el oficio/ }).click();
  await p.waitForSelector('.partida-tutorial');
  await p.waitForTimeout(500);
  await foto(p, '06-tutorial');
  await p.keyboard.press('f');
  await p.waitForTimeout(500);
  await foto(p, '07-tutorial-luz');
  await p.keyboard.press('Escape');
  await p.getByRole('button', { name: 'Dejar el aprendizaje' }).click();
  // Partida
  await p.getByRole('button', { name: /Nueva guardia/ }).click();
  await p.waitForSelector('.clases');
  await foto(p, '08-clases');
  await p.fill('#semilla', 'prueba');
  await p.getByRole('button', { name: 'Empezar a bajar' }).click();
  await p.waitForSelector('.partida');
  await p.waitForTimeout(700);
  await foto(p, '09-partida');
  comprueba((await maqueta(p)).length === 0, `escritorio sin desbordes ${await maqueta(p)}`);
  await juegaTurnos(p, 25);
  await p.waitForTimeout(400);
  await foto(p, '10-partida-25');
  // Puntería con vista previa sobre un enemigo puesto delante
  if ((await estado(p))?.estado === 'jugando') {
    await p.evaluate(() => {
      const F = window.__faro!;
      const j = F.juego()!;
      while (j.eleccion) F.actua({ t: 'elegir', i: j.eleccion.opciones.length - 1 });
      const e = j.enemigos().sort((a, b) => a.id - b.id)[0];
      const q = [1, -1, 21, -21].map((d) => j.jug.p + d).find((x) => j.libre(x));
      if (e && q !== undefined && !j.golpeables().length) e.p = q;
      j.jug.vida = j.vidaMax();
      F.actua({ t: 'esperar' });
    });
    await p.waitForTimeout(300);
    await p.keyboard.press('1');
    await p.waitForTimeout(150);
    comprueba((await p.locator('.orden-si').textContent())?.includes('Usar') ?? false, 'un talento con objetivo abre la puntería');
    await foto(p, '10b-punteria');
    const t = (await estado(p))!.turno;
    await p.keyboard.press('Enter');
    comprueba((await estado(p))!.turno === t + 1, 'Intro confirma y gasta un turno');
    await p.waitForTimeout(600);
  }
  await p.keyboard.press('l');
  await p.waitForSelector('.lectura');
  comprueba(((await p.locator('.lectura').textContent()) ?? '').includes('Vida'), 'L lee el entorno');
  await p.keyboard.press('Escape');
  await p.keyboard.press('i');
  await p.waitForSelector('.dialogo');
  await foto(p, '11-equipo');
  await p.keyboard.press('Escape');
  await juegaTurnos(p, TURNOS);
  await p.waitForTimeout(300);
  await foto(p, '12-partida-fin');
  const antes = await estado(p);
  comprueba(!!antes && (antes.turno >= Math.min(50, TURNOS) || antes.estado !== 'jugando'), `se juega por teclado (${antes?.turno} turnos)`);
  if (antes?.estado === 'jugando') {
    await p.reload({ waitUntil: 'load' });
    await p.getByRole('button', { name: /^Continuar/ }).click();
    await p.waitForSelector('.partida');
    const luego = await estado(p);
    comprueba(luego?.turno === antes.turno && luego.vida === antes.vida && luego.p === antes.p, 'al recargar continúa en el mismo turno');
  }
  // Final
  await p.evaluate(() => {
    const j = window.__faro!.juego()!;
    while (j.eleccion) window.__faro!.actua({ t: 'elegir', i: j.eleccion.opciones.length - 1 });
    j.jug.vida = 1;
    j.jug.estados.push({ e: 'veneno', turnos: 9, pot: 50 });
    window.__faro!.actua({ t: 'esperar' });
  });
  await p.waitForSelector('.final', { timeout: 8000 });
  await p.waitForTimeout(300);
  await foto(p, '13-final');
  comprueba(await p.getByText('Se apagó el farol').isVisible(), 'la derrota lleva al resumen');
  await ctx.close();

  // ── Paneles, pausa y opciones en plena partida ──
  const co = await nav.newContext({ viewport: { width: 1366, height: 768 }, locale: 'es-ES' });
  const o = await co.newPage();
  vigila(o, 'opciones');
  await o.goto(url, { waitUntil: 'load' });
  await o.getByRole('button', { name: /Nueva guardia/ }).click();
  await o.getByRole('button', { name: 'Empezar a bajar' }).click();
  await o.waitForSelector('.partida');
  // Abre un cofre y, antes de que salga el botín, el panel de equipo.
  await o.evaluate(() => {
    const F = window.__faro!;
    const j = F.juego()!;
    j.g.seres = [];
    const q = [1, -1, 21, -21].map((d) => j.jug.p + d).find((x) => j.libre(x))!;
    j.nivel.rasgos.push({ tipo: 'cofre', p: q, usado: false });
    j.refresca();
    F.actua({ t: 'mover', a: q });
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'i', code: 'KeyI' }));
  });
  await o.waitForTimeout(1200);
  comprueba((await o.locator('.dialogo').count()) === 1 && (await o.locator('.dialogo h2').textContent()) === 'Equipo y talentos', 'el botín espera a que se cierre Equipo');
  await o.keyboard.press('Escape');
  await o.waitForTimeout(100);
  comprueba((await o.locator('.dialogo-eleccion').count()) === 1, 'al cerrar Equipo vuelve la elección pendiente');
  await o.keyboard.press('1');
  await o.waitForTimeout(1100);
  comprueba(!(await estado(o))!.eleccion && (await o.locator('.dialogo').count()) === 0, 'la elección se resuelve y se sigue jugando');
  comprueba((await o.locator('[data-foco="explorar"] span').textContent()) === 'Explorar', 'tras elegir no queda un paseo fantasma');
  await o.keyboard.press('Escape');
  comprueba((await o.locator('.dialogo h2').allTextContents()).join() === 'Pausa', 'tras elegir, el primer Escape abre la pausa');
  const desliza = (n: string, v: number) =>
    o.getByLabel(n, { exact: true }).evaluate((e, x) => {
      (e as HTMLInputElement).value = String(x);
      e.dispatchEvent(new Event('input', { bubbles: true }));
    }, v);
  const ayuda = () => o.evaluate(() => window.__faro!.juego()!.g.ayuda);
  const dano = o.getByLabel(/^Daño que recibes/);
  await o.getByRole('button', { name: 'Opciones', exact: true }).click();
  await dano.selectOption('0.5');
  await o.getByRole('button', { name: 'Dejarlo como está' }).click();
  comprueba((await ayuda()) === 1 && (await dano.inputValue()) === '1', 'el modo sereno pide confirmación y se puede rechazar');
  await dano.selectOption('0.5');
  await o.getByRole('button', { name: 'Activar', exact: true }).click();
  comprueba((await ayuda()) === 0.5, 'al confirmar se activa el modo sereno');
  // Como una partida empezada en normal con el ajuste ya en sereno.
  await o.evaluate(() => void (window.__faro!.juego()!.g.ayuda = 1));
  await desliza('Efectos', 0.2);
  await desliza('Música', 0);
  comprueba((await ayuda()) === 1, 'mover el volumen no cambia la dificultad');
  await o.keyboard.press('Escape');
  await o.keyboard.press('Escape');
  const volumen = () => o.evaluate(() => { const a = JSON.parse(localStorage.getItem('faro:ajustes')!); return [a.volumenEfectos, a.volumenMusica].join(); });
  await o.keyboard.press('m');
  comprueba((await volumen()) === '0,0', 'M silencia');
  await o.keyboard.press('m');
  comprueba((await volumen()) === '0.2,0', 'M otra vez devuelve los volúmenes de antes');
  await co.close();

  // ── Móvil ──
  const cm = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'es-ES' });
  const m = await cm.newPage();
  vigila(m, 'móvil');
  await m.goto(url, { waitUntil: 'load' });
  await m.waitForSelector('.menu');
  await foto(m, '20-movil-menu');
  await m.getByRole('button', { name: /Nueva guardia/ }).tap();
  await m.waitForSelector('.clases');
  await foto(m, '21-movil-clases');
  await m.fill('#semilla', '7');
  await m.getByRole('button', { name: 'Empezar a bajar' }).tap();
  await m.waitForSelector('.partida');
  await m.waitForTimeout(700);
  const males = await maqueta(m);
  comprueba(males.length === 0, `móvil: todo cabe ${males.join('; ')}`);
  await foto(m, '22-movil-partida');
  const t0 = (await estado(m))!.turno;
  // Toca una casilla libre contigua.
  const toque = await m.evaluate(() => {
    const j = window.__faro!.juego()!;
    const q = [1, 21, -1, -21].map((d) => j.jug.p + d).find((x) => j.libre(x))!;
    return window.__faro!.centro(q)!;
  });
  await m.touchscreen.tap(toque.x, toque.y);
  await m.waitForTimeout(300);
  comprueba((await estado(m))!.turno === t0 + 1, 'móvil: tocar una casilla mueve');
  await m.evaluate(() => {
    const j = window.__faro!.juego()!;
    j.jug.luz = 10;
    window.__faro!.actua({ t: 'esperar' });
  });
  const consejo = await m.locator('.aviso-consejo').boundingBox({ timeout: 2000 });
  const tablero = (await m.locator('.ojo').boundingBox())!;
  comprueba(!!consejo && consejo.y >= tablero.y + tablero.height, 'móvil: el consejo no tapa el tablero');
  await foto(m, '22b-movil-consejo');
  await m.locator('.aviso-consejo').tap();
  comprueba((await m.locator('.aviso-consejo').count()) === 0, 'móvil: el consejo se quita al tocarlo');
  await m.getByRole('button', { name: /^Explorar/ }).tap();
  await m.waitForTimeout(2500);
  await foto(m, '23-movil-explora');
  if (await m.locator('.dialogo').count()) await foto(m, '24-movil-dialogo');
  await cm.close();

  // ── Texto al 150 % ──
  for (const [n, viewport] of [['escritorio', { width: 1366, height: 768 }], ['móvil', { width: 390, height: 844 }]] as const) {
    const cg = await nav.newContext({ viewport, locale: 'es-ES' });
    const g = await cg.newPage();
    vigila(g, `${n} 150 %`);
    await g.addInitScript(() => localStorage.setItem('faro:ajustes', '{"escalaTexto":1.5}'));
    await g.goto(url, { waitUntil: 'load' });
    await g.getByRole('button', { name: /Nueva guardia/ }).click();
    await g.getByRole('button', { name: 'Empezar a bajar' }).click();
    await g.waitForSelector('.partida');
    await g.waitForTimeout(400);
    const x = await maqueta(g);
    comprueba(x.length === 0, `${n} al 150 %: todo cabe ${x.join('; ')}`);
    await cg.close();
  }
} catch (e) {
  fallos.push(`la prueba se ha interrumpido: ${(e as Error).message}`);
} finally {
  await nav?.close();
  await servidor?.close();
}
if (fallos.length) {
  console.error(`\nFallos:\n${[...new Set(fallos)].join('\n')}`);
  process.exit(1);
}
console.log('\nNavegador: todo en orden.');

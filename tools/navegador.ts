// Prueba en navegador real: menús, partida por teclado, guardado y móvil.
// Uso: node tools/navegador.ts [--url=https://…] [--turnos=60] [--puerto=5183]
// Usa el Chrome instalado (no descarga nada) y deja capturas en capturas-tmp/.
import { mkdirSync } from 'node:fs';
import { chromium, type Browser, type Page } from 'playwright-core';
import { createServer, type ViteDevServer } from 'vite';
import { Azar } from '../src/nucleo/azar.ts';
import type { Juego } from '../src/nucleo/motor.ts';
import { rotulo, teclaPara } from '../src/ui/teclas.ts';
import { PASOS } from '../src/ui/tutorial.ts';

/** Un poco más de lo que tarda un diálogo permanente en aceptar elecciones. */
const ESPERA = 320;

const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const TURNOS = Number(arg('turnos') ?? 60);
const PUERTO = Number(arg('puerto') ?? 5183);
const DIR = 'capturas-tmp';
mkdirSync(DIR, { recursive: true });

declare global {
  interface Window {
    __faro?: { juego: () => Juego | null; actua: (a: unknown) => unknown; centro: (p: number) => { x: number; y: number } | null; despide: () => void };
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

/** Espera a que nadie esté andando: un paseo da un paso cada 130 ms. */
async function reposa(p: Page): Promise<Awaited<ReturnType<typeof estado>>> {
  for (let e = await estado(p); ; ) {
    await p.waitForTimeout(450);
    const n = await estado(p);
    if (n?.turno === e?.turno && n?.p === e?.p && n?.estado === e?.estado) return n;
    e = n;
  }
}
/** Lo que se sale por los lados en un diálogo o una pantalla. */
const desbordes = (p: Page, raiz: string) =>
  // El ancho pedido, no `innerWidth`: en móvil crece si la página desborda.
  p.evaluate(([raiz, innerWidth]) => {
    const malos: string[] = [];
    if (document.documentElement.scrollWidth > innerWidth + 1) malos.push(`página ${document.documentElement.scrollWidth}`);
    for (const caja of document.querySelectorAll<HTMLElement>(raiz))
      for (const e of [caja, ...caja.querySelectorAll<HTMLElement>('*')]) {
        const r = e.getBoundingClientRect();
        // Los dibujos llevan un 30 % de aire transparente.
        if (!r.width || e.closest('.solo-lector, svg, canvas')) continue;
        if (r.right > innerWidth + 1 || r.left < -1) malos.push(`${e.tagName}.${e.className} ${Math.round(r.left)}–${Math.round(r.right)}`);
        else if (!e.matches('.codice-casilla') && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflowX !== 'visible') {
          const fin = r.left + e.clientLeft + e.clientWidth;
          const quien = [...e.querySelectorAll('*')].filter((x) => x.getBoundingClientRect().right > fin + 1).at(-1);
          malos.push(`${e.className} corta ${e.scrollWidth - e.clientWidth} px por ${quien?.tagName}.${quien?.className} «${quien?.textContent?.slice(0, 30)}»`);
        }
      }
    return [...new Set(malos)].slice(0, 6);
  }, [raiz, p.viewportSize()!.width] as const);
/** Siempre las mismas pulsaciones: un fallo se puede repetir. */
const azar = new Azar(20);
/** Juega con pulsaciones reales. */
async function juegaTurnos(p: Page, hasta: number): Promise<void> {
  for (let k = 0; k < hasta * 6; k++) {
    const e = await estado(p);
    if (!e || e.estado !== 'jugando' || e.turno >= hasta) return;
    // Aquí se prueba la interfaz, no la suerte de quien pulsa al azar.
    await p.evaluate(() => {
      const j = window.__faro!.juego();
      if (j?.g.estado === 'jugando') j.jug.vida = j.vidaMax();
    });
    if (e.eleccion || (await p.locator('.dialogo').count())) {
      await p.waitForSelector('.dialogo', { timeout: 3000 });
      // Lo recién abierto no acepta elecciones hasta que da tiempo a leerlo.
      await p.waitForTimeout(ESPERA + 40);
      await p.keyboard.press('1');
      await p.waitForTimeout(80);
      continue;
    }
    if (e.cerca.length) {
      const d = e.cerca[0]! - e.p;
      await p.keyboard.press(d === 1 ? 'ArrowRight' : d === -1 ? 'ArrowLeft' : d > 0 ? 'ArrowDown' : 'ArrowUp');
    } else if (!e.enemigos && k % 3 === 0) {
      await p.keyboard.press('o');
      await p.waitForTimeout(500);
    } else await p.keyboard.press(['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', ' '][azar.entero(0, 4)]!);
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
  comprueba((await p.locator('.guia').evaluate((e) => e.scrollHeight - e.clientHeight)) <= 1, 'la guía del tutorial cabe en su sitio');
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
  await reposa(p);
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
  comprueba((await p.locator('.final h1').textContent()) === 'Aquí acaba tu guardia', 'la derrota lleva al resumen, y no habla del farol si quedaba luz');
  comprueba(/Turno \d+\. .+: \d+ de daño.* con 1 de vida\./.test((await p.locator('.final-golpes li').last().textContent()) ?? ''), 'el final cuenta el último golpe con su daño y la vida que quedaba');
  await ctx.close();

  // ── Lo que se decide con el teclado: golpe a distancia, vista previa y ayuda ──
  const ck = await nav.newContext({ viewport: { width: 1366, height: 768 }, locale: 'es-ES' });
  const k = await ck.newPage();
  vigila(k, 'teclado');
  await k.addInitScript(() => localStorage.setItem('faro:ajustes', '{"consejos":false}'));
  await k.goto(url, { waitUntil: 'load' });
  const titulos = async () => (await k.locator('.dialogo h2').allTextContents()).join(' > ');
  const pideAyuda = async (donde: string) => {
    const antes = await titulos();
    await k.keyboard.press('?');
    const con = await titulos();
    await k.keyboard.press('Escape');
    comprueba(con === [antes, 'Manual del torrero'].filter(Boolean).join(' > ') && (await titulos()) === antes, `la ayuda se abre y se cierra en: ${donde}`);
  };
  await pideAyuda('menú');
  await k.getByRole('button', { name: 'Opciones', exact: true }).click();
  await pideAyuda('opciones');
  await k.keyboard.press('Escape');
  await k.getByRole('button', { name: /Nueva guardia/ }).click();
  await pideAyuda('elección de clase');
  comprueba(await k.getByRole('button', { name: 'Ayuda', exact: true }).isVisible(), 'elección de clase: botón de ayuda');
  await k.locator('#c-arponera').check({ force: true });
  await k.locator('#semilla').focus();
  await k.keyboard.type('a?');
  comprueba((await k.inputValue('#semilla')) === 'a?' && (await titulos()) === '', 'escribir ? en la semilla no abre la ayuda');
  await k.fill('#semilla', '7');
  await k.getByRole('button', { name: 'Empezar a bajar' }).click();
  await k.waitForSelector('.partida');
  await k.waitForTimeout(500);
  await pideAyuda('partida');
  await k.keyboard.press('Escape');
  await pideAyuda('pausa');
  await k.locator('.lista-botones').getByText('Bitácora').click();
  comprueba((await titulos()) === 'Bitácora' && (await k.locator('.bitacora-larga li').count()) > 0, 'la bitácora se abre desde la pausa');
  await k.keyboard.press('Escape');
  /** Sala despejada con un enemigo al alcance del arpón, pero no pegado. */
  const escena = () =>
    k.evaluate(() => {
      const j = window.__faro!.juego()!;
      const n = j.nivel;
      const s = j.g.seres.find((x) => x.bando === 'enemigo')!;
      j.g.seres = [s];
      for (let y = 7; y <= 13; y++) for (let x = 7; x <= 13; x++) (n.terreno[y * 21 + x] = 2), (n.superficie[y * 21 + x] = 0), (n.explorado[y * 21 + x] = 1);
      n.rasgos = [];
      n.suelo = [];
      j.jug.p = 10 * 21 + 10;
      j.jug.luz = j.luzMax();
      j.jug.vida = j.vidaMax();
      j.jug.farol = 2;
      s.p = 10 * 21 + 12;
      s.vida = s.vidaMax = 400;
      s.alerta = 2;
      s.estados = [{ e: 'aturdido', turnos: 99, pot: 0 }];
      j.jug.consumibles = ['trueno_enlatado', 'tinta_fosa'];
      j.refresca();
      window.__faro!.actua({ t: 'esperar' });
      return s.id;
    });
  const id = await escena();
  const vida = () => k.evaluate((id) => window.__faro!.juego()!.ser(id)!.vida, id);
  let v = await vida();
  await k.keyboard.press('g');
  await k.waitForTimeout(150);
  comprueba((await vida()) === v && ((await k.locator('.orden-si').textContent()) ?? '').includes('Golpear'), 'G señala a quien alcanza el golpe, sin gastar turno');
  await foto(k, '14-golpe-distancia');
  await k.keyboard.press('Enter');
  comprueba((await vida()) < v, 'Intro golpea a distancia');
  v = await vida();
  await k.keyboard.press('x');
  await k.keyboard.press('Enter');
  comprueba((await vida()) < v, 'examinar e Intro también golpea a distancia');
  for (const [que, tecla] of [['Trueno enlatado', 'Shift+Digit1'], ['Tinta de la fosa', 'Shift+Digit2']] as const) {
    v = await vida();
    const cuantos = () => k.evaluate(() => window.__faro!.juego()!.jug.consumibles.length);
    const n = await cuantos();
    await k.keyboard.press(tecla);
    await k.waitForTimeout(150);
    const texto = (await k.locator('.ficha').textContent()) ?? '';
    comprueba((await cuantos()) === n && /\d+ de daño/.test(texto), `${que}: enseña a quién daña antes de gastarse`);
    await foto(k, `15-previa-${n}`);
    await k.keyboard.press('Enter');
    comprueba((await cuantos()) === n - 1 && (await vida()) < v, `${que}: al confirmar se usa`);
    if ((await k.locator('.dialogo').count()) > 0) {
      await k.waitForTimeout(ESPERA);
      await k.keyboard.press('1');
    }
  }
  // Las cifras de daño (peso 900) se pintan antes que los globos de intención (peso 800) en cada fotograma.
  await k.evaluate(() => {
    const m = { juntos: 0, tapados: 0, fotograma: -1, aviso: false, cifra: false };
    Object.assign(window, { __orden: m });
    const original = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (...a) {
      const t = Number(document.timeline.currentTime);
      if (t !== m.fotograma) Object.assign(m, { fotograma: t, aviso: false, cifra: false });
      if (this.font.startsWith('900')) {
        m.cifra = true;
        if (m.aviso) m.tapados++;
      } else if (this.font.startsWith('800')) {
        if (m.cifra && !m.aviso) m.juntos++;
        m.aviso = true;
      }
      return original.apply(this, a);
    };
  });
  await k.evaluate((id) => {
    const j = window.__faro!.juego()!;
    const s = j.ser(id)!;
    s.p = j.jug.p + 1;
    s.estados = [{ e: 'aturdido', turnos: 99, pot: 0 }];
    j.jug.farol = 2;
    j.jug.luz = j.luzMax();
    j.jug.vida = j.vidaMax();
    j.refresca();
  }, id);
  for (let n = 0; n < 4; n++) {
    // Quieto en su sitio y con un golpe anunciado: así hay siempre globo que tapar.
    await k.evaluate((id) => {
      const j = window.__faro!.juego()!;
      const s = j.ser(id)!;
      window.__faro!.actua({ t: 'golpear', a: s.p });
      s.intencion = { tipo: 'habilidad', hab: j.habsDe(s).findIndex((h) => h.efectos.some((e) => e.t === 'dano')), casillas: [j.jug.p], en: 1, objetivo: -1 };
    }, id);
    await k.waitForTimeout(n === 3 ? 480 : 800);
    if (n === 3) await foto(k, '16-cifras');
  }
  const pintado = await k.evaluate(() => (window as unknown as { __orden: { juntos: number; tapados: number } }).__orden);
  comprueba(pintado.juntos > 0 && pintado.tapados === 0, `las cifras de daño nunca tapan una intención (${pintado.juntos} fotogramas con ambas, ${pintado.tapados} tapadas)`);
  // Explorar se detiene al recoger algo.
  await k.evaluate(() => {
    const j = window.__faro!.juego()!;
    j.g.seres = [];
    j.jug.p = 10 * 21 + 8;
    j.jug.consumibles = [];
    j.jug.luz = 20;
    j.nivel.suelo = [{ p: 10 * 21 + 10, tipo: 'aceite', n: 5 }, { p: 10 * 21 + 12, tipo: 'objeto', id: 'trueno_enlatado' }];
    j.refresca();
    window.__faro!.actua({ t: 'esperar' });
  });
  for (const [que, p2] of [['aceite', 10 * 21 + 10], ['Trueno enlatado', 10 * 21 + 12]] as const) {
    await k.keyboard.press('o');
    await k.waitForTimeout(100);
    const e = await reposa(k);
    comprueba(e?.p === p2 && ((await k.locator('.aviso').allTextContents()).join().includes(`Recoges ${que}`)), `explorar se detiene al recoger ${que}`);
  }
  // Una elección pendiente sigue ahí al cerrar la ayuda.
  await k.evaluate(() => {
    const j = window.__faro!.juego()!;
    j.nivel.rasgos.push({ tipo: 'cofre', p: j.jug.p + 1, usado: false });
    j.refresca();
    window.__faro!.actua({ t: 'mover', a: j.jug.p + 1 });
  });
  await k.waitForSelector('.dialogo-eleccion');
  await pideAyuda('elección de botín');
  comprueba(await k.locator('.dialogo-eleccion').getByRole('button', { name: 'Ayuda', exact: true }).isVisible(), 'elección: botón de ayuda');
  await k.waitForTimeout(ESPERA);
  await k.keyboard.press('1');
  await k.waitForTimeout(200);
  await k.evaluate(() => {
    const j = window.__faro!.juego()!;
    while (j.eleccion) window.__faro!.actua({ t: 'elegir', i: j.eleccion.opciones.length - 1 });
    j.jug.vida = 1;
    j.jug.estados.push({ e: 'veneno', turnos: 9, pot: 50 });
    window.__faro!.actua({ t: 'esperar' });
  });
  await k.waitForSelector('.final', { timeout: 8000 });
  await pideAyuda('resumen final');
  comprueba(await k.getByRole('button', { name: 'Ayuda', exact: true }).isVisible(), 'resumen final: botón de ayuda');
  await ck.close();

  // ── Segunda revisión: Intro, avisos de muerte, luz y paneles ──
  for (const [n, viewport] of [['1366', { width: 1366, height: 768 }], ['1280', { width: 1280, height: 800 }], ['390', { width: 390, height: 844 }]] as const) {
    const cr = await nav.newContext({ viewport, locale: 'es-ES', hasTouch: viewport.width < 500 });
    const r = await cr.newPage();
    vigila(r, `revisión ${n}`);
    await r.addInitScript(() => localStorage.setItem('faro:ajustes', '{"consejos":false}'));
    await r.goto(url, { waitUntil: 'load' });
    await r.getByRole('button', { name: /Nueva guardia/ }).click();
    await r.fill('#semilla', '7');
    await r.getByRole('button', { name: 'Empezar a bajar' }).click();
    await r.waitForSelector('.partida');
    /** Sala despejada, con un enemigo a `d` casillas (0: ninguno) y estos consumibles. */
    const monta = (d: number, consumibles: string[], alerta = 2) =>
      r.evaluate(([d, consumibles, alerta]) => {
        const j = window.__faro!.juego()!;
        const n = j.nivel;
        for (let y = 5; y <= 15; y++) for (let x = 5; x <= 15; x++) (n.terreno[y * 21 + x] = 2), (n.superficie[y * 21 + x] = 0), (n.explorado[y * 21 + x] = 1);
        n.rasgos = [];
        n.suelo = [];
        n.marea = 9999;
        j.jug.p = 220;
        j.jug.luz = j.luzMax();
        j.jug.vida = j.vidaMax();
        j.jug.escudo = 0;
        j.jug.estados = [];
        j.jug.farol = 2;
        j.jug.consumibles = consumibles;
        j.g.seres = [];
        if (d) Object.assign(j.invoca('sanguijuela', 220 + d, 'enemigo', -1)!, { vida: 400, vidaMax: 400, alerta });
        j.refresca();
        window.__faro!.actua({ t: 'farol', modo: 1 });
      }, [d, consumibles, alerta] as const);
    const mira = () => r.evaluate(() => { const j = window.__faro!.juego()!; return { turno: j.g.turno, luz: j.jug.luz, con: j.jug.consumibles.join() }; });
    const avisos = async () => (await r.locator('.aviso').allTextContents()).join(' ');
    const huecos = r.locator('.cons button.con');

    // Intro no gasta nunca lo que no se ha señalado.
    await monta(0, ['trueno_enlatado', 'tinta_fosa', 'frasco_aceite']);
    await huecos.nth(0).click();
    await r.keyboard.press('Enter');
    comprueba((await mira()).con === 'trueno_enlatado,tinta_fosa,frasco_aceite' && /no alcanza a nadie/.test(await avisos()), `${n}: gastar sin nadie delante pide confirmar otra vez`);
    await r.keyboard.press('Enter');
    comprueba((await mira()).con === 'tinta_fosa,frasco_aceite', `${n}: la segunda vez se gasta, y solo ese`);
    await r.waitForTimeout(300);
    for (let k = 0; k < 3; k++) await r.keyboard.press('Enter');
    comprueba((await mira()).con === 'tinta_fosa,frasco_aceite' && (await r.locator('.orden-si').count()) === 0, `${n}: Intro tras usar uno con el ratón no toca el siguiente`);
    await huecos.nth(0).focus();
    // El hueco del que se gastó queda libre: el siguiente conserva su tecla.
    await r.keyboard.press('Shift+Digit1');
    comprueba((await r.locator('.orden-si').count()) === 0 && (await mira()).con === 'tinta_fosa,frasco_aceite', `${n}: repetir la tecla no gasta otra cosa`);
    const deTinta = await r.getByRole('button', { name: /^Usar Tinta de la fosa/ }).getAttribute('data-foco');
    await r.keyboard.press(`Shift+Digit${Number(deTinta!.slice(3)) + 1}`);
    const abierta = (await r.locator('.orden-si').count()) === 1;
    if (abierta) await r.locator('[data-foco="cancelar"]').focus();
    if (abierta) await r.keyboard.press('Enter');
    comprueba(abierta && (await mira()).con === 'tinta_fosa,frasco_aceite', `${n}: Intro sobre «Cancelar» cancela`);

    // Te mata, y por qué.
    await monta(1, []);
    await r.evaluate(() => {
      const j = window.__faro!.juego()!;
      const s = j.g.seres[0]!;
      s.intencion = { tipo: 'habilidad', hab: 0, casillas: [220], en: 1, objetivo: -1 };
      j.jug.vida = 2;
      j.refresca();
    });
    await r.keyboard.press('x');
    await r.keyboard.press('Escape');
    await r.waitForTimeout(150);
    comprueba(await r.locator('.te-mata').isVisible(), `${n}: avisa de que te mata`);
    const mal = await maqueta(r);
    comprueba(mal.length === 0, `${n}: con el aviso de muerte todo cabe ${mal.join('; ')}`);
    await foto(r, `60-te-mata-${n}`);

    // Dormido a la vista: explorar sigue.
    await monta(5, [], 0);
    let antes = await mira();
    await r.keyboard.press('o');
    await r.waitForTimeout(500);
    comprueba((await mira()).turno > antes.turno, `${n}: explorar sigue con alguien dormido a la vista`);
    await reposa(r);

    // Farol apagado con luz ajena.
    await monta(0, []);
    await r.evaluate(() => {
      const j = window.__faro!.juego()!;
      j.nivel.rasgos = [{ tipo: 'fanal', p: 222, usado: true }];
      j.refresca();
      window.__faro!.actua({ t: 'farol', modo: 0 });
    });
    comprueba((await r.locator('.brillo').textContent()) === 'Te ilumina un fanal', `${n}: dice qué te ilumina con el farol apagado`);
    await foto(r, `61-fanal-${n}`);
    await r.evaluate(() => {
      const j = window.__faro!.juego()!;
      j.nivel.rasgos = [];
      j.refresca();
      window.__faro!.actua({ t: 'esperar' });
    });
    comprueba((await r.locator('.brillo').textContent()) === 'Estás a oscuras', `${n}: dice que estás a oscuras`);

    // Puntería: posiciones con palabras, una sola vez.
    await monta(1, ['trueno_enlatado', 'frasco_aceite']);
    await r.keyboard.press('1');
    await r.waitForTimeout(150);
    const dicho = (await r.locator('[role="log"]').textContent()) ?? '';
    comprueba(/(Apunta a una casilla a|Hacia) la derecha\./.test(dicho) && !/Apunta a -?\d/.test(dicho), `${n}: lo que se apunta se dice con palabras «${dicho.slice(-120)}»`);
    await foto(r, `62-punteria-${n}`);
    await r.keyboard.press('Escape');

    if (viewport.width > 860) {
      comprueba((await huecos.nth(0).locator('kbd').textContent()) === '⇧1', `${n}: cada consumible lleva su tecla`);
      // Un panel más largo que su hueco lo dice.
      const cortos = await r.evaluate(async () => {
        const f = document.querySelector<HTMLElement>('.ficha')!;
        const relleno = document.createElement('div');
        relleno.style.height = '2000px';
        f.append(relleno);
        f.dispatchEvent(new Event('scroll'));
        let si = false;
        for (let k = 0; k < 20 && !si; k++) {
          // Si el juego repinta la ficha en medio, el relleno se va con ella.
          if (!relleno.isConnected) f.append(relleno);
          f.dispatchEvent(new Event('scroll'));
          await new Promise((s) => setTimeout(s, 100));
          si = [f, ...document.querySelectorAll('.lado')].some((x) => x.classList.contains('hay-mas'));
        }
        relleno.remove();
        f.dispatchEvent(new Event('scroll'));
        await new Promise((s) => setTimeout(s, 100));
        return si;
      });
      comprueba(cortos, `${n}: el panel que sigue más abajo lo indica`);
    }
    // Al volver al menú no queda nada de la partida en la región viva.
    await r.keyboard.press('Escape');
    await r.locator('.dialogo').getByRole('button', { name: /menú/i }).click();
    await r.waitForSelector('.menu');
    comprueba(((await r.locator('[role="log"]').textContent()) ?? '') === '', `${n}: el menú no arrastra los anuncios de la partida`);
    await cr.close();
  }

  // ── Tutorial: cada texto cabe, y al acabar se despide ──
  for (const [n, viewport, escala] of [['1366', { width: 1366, height: 768 }, 1], ['1280', { width: 1280, height: 800 }, 1], ['390', { width: 390, height: 844 }, 1]] as const) {
    const ct = await nav.newContext({ viewport, locale: 'es-ES', hasTouch: viewport.width < 500 });
    const t = await ct.newPage();
    vigila(t, `tutorial ${n}`);
    await t.addInitScript((e) => localStorage.setItem('faro:ajustes', JSON.stringify({ escalaTexto: e, consejos: false })), escala);
    await t.goto(url, { waitUntil: 'load' });
    await t.getByRole('button', { name: /Aprender el oficio/ }).click();
    await t.waitForSelector('.guia');
    const largos: string[] = [];
    for (const x of PASOS) {
      const sobra = await t.locator('.guia').evaluate((g, texto) => {
        const p = [...g.querySelectorAll('p')].at(-1)!;
        const antes = p.textContent;
        p.textContent = texto;
        const s = g.scrollHeight - g.clientHeight;
        p.textContent = antes;
        return s;
      }, x.texto((o) => rotulo(teclaPara({}, o as Parameters<typeof teclaPara>[1])), viewport.width < 500));
      if (sobra > 1) largos.push(`${x.id} (${sobra} px)`);
    }
    comprueba(largos.length === 0, `${n}: los textos del tutorial caben ${largos.join(', ')}`);
    await t.evaluate(() => window.__faro!.despide());
    await t.waitForSelector('.dialogo h2', { timeout: 4000 });
    comprueba((await t.locator('.dialogo h2').textContent()) === 'Ya conoces el oficio', `${n}: el tutorial se despide`);
    await foto(t, `63-despedida-${n}`);
    await t.getByRole('button', { name: 'Empezar una guardia' }).click();
    comprueba(await t.locator('.clases').isVisible(), `${n}: de la despedida se pasa a elegir clase`);
    await ct.close();
  }

  // ── Opciones: preferencia del sistema y restaurar ──
  const cs = await nav.newContext({ viewport: { width: 1366, height: 768 }, locale: 'es-ES', reducedMotion: 'no-preference' });
  const s = await cs.newPage();
  vigila(s, 'sistema');
  await s.goto(url, { waitUntil: 'load' });
  const quieto = () => s.evaluate(() => document.documentElement.dataset.quieto);
  await s.getByRole('button', { name: 'Opciones', exact: true }).click();
  await s.getByLabel('Alto contraste').check();
  await s.emulateMedia({ reducedMotion: 'reduce' });
  await s.waitForTimeout(100);
  comprueba((await quieto()) === 'si' && (await s.getByLabel('Reducir movimiento').isChecked()), 'movimiento reducido: sigue al sistema aunque se haya guardado otra opción');
  await s.reload({ waitUntil: 'load' });
  comprueba((await quieto()) === 'si', 'movimiento reducido: también al volver a entrar');
  await s.getByRole('button', { name: 'Opciones', exact: true }).click();
  await s.getByLabel('Reducir movimiento').uncheck();
  await s.reload({ waitUntil: 'load' });
  comprueba((await quieto()) === 'no', 'movimiento reducido: lo elegido a mano manda sobre el sistema');
  await s.getByRole('button', { name: 'Opciones', exact: true }).click();
  const controles = () => s.locator('.opciones-cols').evaluate((c) => [...c.querySelectorAll<HTMLInputElement | HTMLSelectElement>('input, select')].map((x) => (x instanceof HTMLInputElement && x.type === 'checkbox' ? String(x.checked) : x.value)).concat([...c.querySelectorAll('output')].map((x) => x.textContent ?? '')).join('|'));
  await s.getByRole('button', { name: 'Restaurar todo' }).click();
  const fabrica = await controles();
  await s.getByLabel('Efectos', { exact: true }).fill('0.1');
  await s.getByLabel('Tamaño del texto').fill('1.3');
  await s.getByLabel('Alto contraste').check();
  await s.getByLabel('Daltonismo').selectOption('rojoverde');
  await s.getByLabel(/^Daño que recibes/).selectOption('0.5');
  const cambiados = await controles();
  await s.getByRole('button', { name: 'Restaurar todo' }).click();
  comprueba(cambiados !== fabrica && (await controles()) === fabrica && /70\s%/.test(fabrica) && (await quieto()) === 'si', '«Restaurar todo» deja los controles con los valores nuevos');
  await cs.close();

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
  // Recién abierta no acepta lo que se pulsa sin leer.
  await o.keyboard.press('1');
  await o.keyboard.press('Enter');
  comprueba((await o.locator('.dialogo-eleccion').count()) === 1 && (await estado(o))!.eleccion, 'una elección recién abierta ignora la pulsación de antes');
  await o.waitForTimeout(ESPERA);
  await o.keyboard.press('Enter');
  comprueba((await o.locator('.dialogo-eleccion').count()) === 1, 'ninguna opción viene enfocada: Intro no elige');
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
  await o.waitForTimeout(ESPERA);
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

  // ── Jefe, mejoras y tienda, en tres tamaños ──
  for (const [n, viewport, escala] of [['escritorio', { width: 1366, height: 768 }, 1], ['escritorio-150', { width: 1366, height: 768 }, 1.5], ['movil', { width: 390, height: 844 }, 1], ['movil-150', { width: 390, height: 844 }, 1.5]] as const) {
    const cj = await nav.newContext({ viewport, locale: 'es-ES', hasTouch: viewport.width < 500 });
    const q = await cj.newPage();
    vigila(q, n);
    await q.addInitScript((e) => localStorage.setItem('faro:ajustes', JSON.stringify({ escalaTexto: e, consejos: false })), escala);
    await q.goto(url, { waitUntil: 'load' });
    await q.getByRole('button', { name: /Nueva guardia/ }).click();
    await q.fill('#semilla', '7');
    await q.getByRole('button', { name: 'Empezar a bajar' }).click();
    await q.waitForSelector('.partida');
    // Una venta de mentira con objetos de verdad: interesa la maqueta.
    await q.evaluate(() => {
      const F = window.__faro!;
      const j = F.juego()!;
      j.g.seres = [];
      j.jug.perlas = 99;
      const c = [1, -1, 21, -21].map((d) => j.jug.p + d).find((x) => j.libre(x))!;
      j.nivel.rasgos.push({ tipo: 'mercader', p: c, usado: false });
      j.refresca();
      F.actua({ t: 'mover', a: c });
    });
    await q.waitForSelector('.eleccion-mercader');
    await q.waitForTimeout(250);
    await foto(q, `30-tienda-${n}`);
    const pie = (await q.getByRole('button', { name: /Despedirse/ }).boundingBox())!;
    comprueba(pie.y >= 0 && pie.y + pie.height <= viewport.height, `${n}: «Despedirse» siempre a la vista`);
    const ancho = await q.locator('.eleccion-mercader .opcion-regla').first().evaluate((e) => e.getBoundingClientRect().width / parseFloat(getComputedStyle(e).fontSize));
    comprueba(ancho > 11, `${n}: el texto de la tienda no va en una columna estrecha (${ancho.toFixed(1)} em)`);
    // Bolsa llena: al decidir qué se deja se ve lo que entra, y Escape vuelve y luego cierra.
    await q.evaluate(() => {
      const j = window.__faro!.juego()!;
      j.jug.consumibles = ['vendas', 'vendas', 'vendas', 'frasco_aceite', 'saco_sal', 'galleta_barco'];
      const e = j.eleccion!;
      j.nivel.rasgos[e.rasgo!]!.venta!.unshift({ objeto: 'trueno_enlatado', precio: 5 });
      window.__faro!.actua({ t: 'elegir', i: e.opciones.length - 1 });
      window.__faro!.actua({ t: 'mover', a: j.nivel.rasgos[e.rasgo!]!.p });
    });
    await q.keyboard.press('Escape');
    await q.waitForTimeout(1100);
    await q.evaluate(() => {
      const j = window.__faro!.juego()!;
      if (!j.eleccion) window.__faro!.actua({ t: 'mover', a: j.nivel.rasgos.at(-1)!.p });
    });
    await q.waitForTimeout(1300);
    await q.locator('.eleccion-mercader .opcion').first().click();
    await q.waitForSelector('.lo-nuevo');
    await q.waitForTimeout(ESPERA);
    comprueba(((await q.locator('.lo-nuevo').textContent()) ?? '').includes('Trueno enlatado'), `${n}: «¿qué dejas?» enseña lo nuevo`);
    await foto(q, `30b-que-dejas-${n}`);
    await q.keyboard.press('Escape');
    await q.waitForTimeout(1100);
    comprueba((await q.locator('.dialogo h2').textContent()) === 'Buhonero de la marea', `${n}: Escape vuelve a la tienda`);
    await q.keyboard.press('Escape');
    await q.waitForTimeout(200);
    comprueba((await q.locator('.dialogo').count()) === 0, `${n}: Escape cierra la tienda`);
    // Forja: antes → después.
    await q.evaluate(() => {
      const F = window.__faro!;
      const j = F.juego()!;
      // Ocupa el sitio de la tienda: puede no quedar otro hueco libre al lado.
      const c = j.nivel.rasgos.pop()!.p;
      j.nivel.rasgos.push({ tipo: 'forja', p: c, usado: false });
      j.refresca();
      F.actua({ t: 'mover', a: c });
    });
    await q.waitForSelector('.eleccion-forja');
    await q.waitForTimeout(250);
    comprueba(((await q.locator('.regla-cambia').first().textContent()) ?? '').includes('→'), `${n}: la forja enseña antes → después`);
    await foto(q, `31-forja-${n}`);
    await q.waitForTimeout(ESPERA);
    await q.locator('.eleccion-forja .opcion').first().click();
    await q.waitForTimeout(300);
    // Planta de jefe con el jefe a la vista y a punto de golpear.
    await q.evaluate(() => {
      const F = window.__faro!;
      const j = F.juego()!;
      while (j.nivel.piso < 2) {
        j.jug.p = j.nivel.salida;
        j.jug.vida = j.vidaMax();
        F.actua({ t: 'bajar' });
        while (j.eleccion) F.actua({ t: 'elegir', i: j.eleccion.opciones.length - 1 });
      }
      const s = j.jefeVivo()!;
      j.g.seres = [s];
      const cerca = [];
      for (let k = 0; k < 441; k++) if (j.libre(k) && Math.abs((k % 21) - (s.p % 21)) + Math.abs(Math.floor(k / 21) - Math.floor(s.p / 21)) === 2) cerca.push(k);
      j.jug.p = cerca[0]!;
      j.jug.luz = j.luzMax();
      if (j.jug.farol !== 2) F.actua({ t: 'farol', modo: 2 });
      s.alerta = 2;
      j.refresca();
      F.actua({ t: 'esperar' });
      j.jug.habilidades[0]!.recarga = 3;
      F.actua({ t: 'esperar' });
      while (j.eleccion) F.actua({ t: 'elegir', i: j.eleccion.opciones.length - 1 });
    });
    await q.waitForTimeout(900);
    // Algunos jefes ciegan: sin estados, la ficha vuelve a verlo.
    await q.evaluate(() => {
      const j = window.__faro!.juego()!;
      j.jug.estados = [];
      j.jug.vida = j.vidaMax();
      j.refresca();
    });
    const medio = (await q.locator('.ojo').boundingBox())!;
    await q.mouse.move(medio.x + medio.width / 2, medio.y + medio.height / 2);
    await q.mouse.move(2, 2);
    comprueba(await q.locator('.jefe-barra').isVisible(), `${n}: barra de jefe`);
    const mal = await maqueta(q);
    comprueba(mal.length === 0, `${n}: planta de jefe sin desbordes ${mal.join('; ')}`);
    await foto(q, `32-jefe-${n}`);
    if (viewport.width > 860) {
      const c = (await q.locator('.ficha-consejo').boundingBox({ timeout: 3000 }))!;
      const caja = (await q.locator('.ficha').boundingBox())!;
      comprueba(c.y + c.height <= caja.y + caja.height, `${n}: la pista del jefe se ve sin desplazar`);
      // El ratón sobre suelo vacío no borra la ficha del jefe.
      const suelo = await q.evaluate(() => {
        const j = window.__faro!.juego()!;
        for (let k = 0; k < 441; k++) if (j.libre(k) && j.nivel.terreno[k] === 2 && !j.nivel.superficie[k] && j.nivel.explorado[k] && j.rasgoEn(k) < 0 && !j.nivel.suelo.some((x) => x.p === k)) return window.__faro!.centro(k);
        return null;
      });
      if (suelo) {
        const titulo = await q.locator('.ficha h3').textContent();
        await q.mouse.move(suelo.x, suelo.y);
        await q.waitForTimeout(80);
        comprueba((await q.locator('.ficha h3').textContent()) === titulo, `${n}: pasar por el suelo mantiene la ficha`);
      }
    } else {
      const chicos = await q.evaluate(() => [...document.querySelectorAll<HTMLElement>('.farol-modo, .con, .orden, .hab, .boton-cauterizar')].filter((b) => b.tagName === 'BUTTON' && b.getBoundingClientRect().height < 43.5).map((b) => b.className));
      comprueba(chicos.length === 0, `${n}: botones de 44 px ${chicos.join('; ')}`);
      // Casillas finas en combate: el primer toque señala y el segundo actúa.
      const jefe = await q.evaluate(() => window.__faro!.centro(window.__faro!.juego()!.jefeVivo()!.p));
      const turno = async () => (await estado(q))!.turno;
      const antes = await turno();
      await q.touchscreen.tap(jefe!.x, jefe!.y);
      await q.waitForTimeout(150);
      comprueba((await turno()) === antes && /Toca otra vez/.test((await q.locator('.previa').textContent()) ?? ''), `${n}: con casillas finas el primer toque solo señala`);
      await foto(q, `33-senala-${n}`);
      await q.touchscreen.tap(jefe!.x, jefe!.y);
      await q.waitForTimeout(500);
      comprueba((await turno()) > antes, `${n}: el segundo toque actúa`);
    }
    await foto(q, `32-jefe-${n}`);
    await cj.close();
  }

  // ── Guardias, faro del día, páginas, cámaras y finales ──
  for (const [n, viewport, escala] of [['escritorio', { width: 1366, height: 768 }, 1], ['escritorio-150', { width: 1366, height: 768 }, 1.5], ['movil', { width: 390, height: 844 }, 1], ['movil-150', { width: 390, height: 844 }, 1.5]] as const) {
    const cv = await nav.newContext({ viewport, locale: 'es-ES', hasTouch: viewport.width < 500, permissions: ['clipboard-read', 'clipboard-write'] });
    const f = await cv.newPage();
    vigila(f, `novedades ${n}`);
    await f.addInitScript((e) => {
      localStorage.setItem('faro:ajustes', JSON.stringify({ escalaTexto: e, consejos: false }));
      if (!localStorage.getItem('faro:progreso')) localStorage.setItem('faro:progreso', JSON.stringify({ clases: { farero: { partidas: 9, victorias: 3, mejorPlanta: 15, guardia: 3, elegida: 2 }, buzo: { partidas: 1, victorias: 0, mejorPlanta: 4 } }, paginas: [0, 5, 6], tutorial: true }));
    }, escala);
    await f.goto(url, { waitUntil: 'load' });
    const cabe = async (que: string, raiz: string) => {
      await f.waitForTimeout(250);
      const x = await desbordes(f, raiz);
      comprueba(x.length === 0, `${n}: ${que} cabe a lo ancho ${x.join('; ')}`);
      await foto(f, `50-${que.normalize('NFD').replace(/[^a-zA-Z]+/g, '').toLowerCase()}-${n}`);
    };
    const guardia = () => f.evaluate(() => window.__faro!.juego()!.g.guardia ?? 0);
    const progreso = () => f.evaluate(() => JSON.parse(localStorage.getItem('faro:progreso')!));
    // Quien no ha ganado con una clase no puede elegir guardia.
    await f.getByRole('button', { name: /Nueva guardia/ }).click();
    comprueba((await f.locator('#guardia').inputValue()) === '2' && (await f.locator('#guardia option').count()) === 4, `${n}: el selector recuerda el grado y ofrece los abiertos`);
    await f.locator('#c-buzo').check({ force: true });
    comprueba((await f.locator('#guardia').count()) === 0, `${n}: sin victoria no hay guardias que elegir`);
    await f.locator('#c-farero').check({ force: true });
    await f.locator('#guardia').selectOption('3');
    comprueba((await f.locator('#guardia-reglas li').count()) === 3, `${n}: la guardia 3 lista sus tres reglas`);
    await cabe('guardias', '.clases');
    await f.fill('#semilla', '7');
    await f.getByRole('button', { name: 'Empezar a bajar' }).click();
    await f.waitForSelector('.partida');
    comprueba((await guardia()) === 3 && (await f.locator('.planta-guardia').isVisible()), `${n}: la guardia se aplica y se ve al jugar`);
    // Página: se lee sin parar la partida.
    await f.evaluate(() => {
      const j = window.__faro!.juego()!;
      j.g.seres = [];
      const q = [1, -1, 21, -21].map((d) => j.jug.p + d).find((x) => j.libre(x))!;
      j.nivel.suelo = [{ p: q, tipo: 'pagina', n: 14 }];
      j.refresca();
    });
    await f.waitForTimeout(250);
    await foto(f, `51-hoja-suelo-${n}`);
    await f.evaluate(() => {
      const j = window.__faro!.juego()!;
      window.__faro!.actua({ t: 'mover', a: j.nivel.suelo[0]!.p });
    });
    await f.waitForTimeout(1300);
    await f.evaluate(() => window.__faro!.actua({ t: 'esperar' }));
    // Donde la nota cae sobre los botones, seguir jugando sí la quita.
    const queda = await f.locator('.aviso-pagina').count();
    comprueba(queda === (n === 'movil-150' ? 0 : 1) && (await f.locator('.dialogo').count()) === 0, `${n}: la página se lee en un aviso que no interrumpe`);
    comprueba((await f.locator('[role="log"]').textContent())!.split('La almeja grande').length === 2, `${n}: el lector de pantalla recibe la página una vez`);
    comprueba((await progreso()).paginas.includes(14), `${n}: la página queda guardada`);
    const fuera = async (que: string, clase: string) => {
      const a = (await f.locator(clase).boundingBox())!;
      const o = (await f.locator('.ojo').boundingBox())!;
      const mando = (await f.locator('.mando').boundingBox())!;
      const libre = (a.y >= o.y + o.height - 1 || a.x + a.width <= o.x + 1 || a.y + a.height <= o.y + 1) && (a.y + a.height <= mando.y + 1 || a.x + a.width <= mando.x + 1);
      comprueba(libre && a.y + a.height <= viewport.height && a.x >= 0, `${n}: ${que} no tapa el tablero ni los mandos`);
    };
    if (queda) {
      await foto(f, `51-pagina-${n}`);
      await fuera('la página', '.aviso-pagina');
      await f.locator('.aviso-pagina').click();
    }
    // Cámara con cofre abisal.
    await f.evaluate(() => {
      const j = window.__faro!.juego()!;
      const l = [1, -1, 21, -21].map((d) => j.jug.p + d).filter((x) => j.libre(x));
      j.nivel.camara = { tipo: 'relicario', casillas: [l[0]!], vista: false };
      const q = [1, -1, 21, -21].map((d) => l[0]! + d).find((x) => x !== j.jug.p && j.libre(x));
      if (q !== undefined) j.nivel.rasgos.push({ tipo: 'cofre', p: q, usado: false, abisal: true });
      j.refresca();
      window.__faro!.actua({ t: 'mover', a: l[0]! });
    });
    await f.waitForTimeout(400);
    await foto(f, `52-camara-${n}`);
    comprueba(((await f.locator('.aviso-camara').textContent()) ?? '').startsWith('Relicario a oscuras'), `${n}: al entrar en una cámara se dice cuál es`);
    await fuera('el rótulo de la cámara', '.aviso-camara');
    // La guardia también consta en la pausa.
    await f.keyboard.press('Escape');
    await f.locator('.pausa-guardia summary').click();
    await cabe('pausa', '.dialogo');
    await f.keyboard.press('Escape');
    const enciende = (parte: number) =>
      f.evaluate((parte) => {
        const j = window.__faro!.juego()!;
        j.g.seres = [];
        j.nivel.piso = 14;
        j.jug.p = j.nivel.salida;
        j.jug.luz = j.luzMax() * parte;
        window.__faro!.actua({ t: 'bajar' });
      }, parte);
    await enciende(1);
    await f.waitForSelector('.final', { timeout: 8000 });
    await cabe('final pleno', '.final-hoja');
    comprueba((await f.locator('.final h1').textContent()) === 'Se hizo la luz' && (await f.locator('.final-guardia').textContent())!.includes('guardia 4'), `${n}: con el depósito lleno, un final y la guardia siguiente abierta`);
    comprueba((await progreso()).clases.farero.guardia === 4, `${n}: ganar en la guardia 3 abre la 4`);
    await f.getByRole('button', { name: 'Repetir la guardia 3' }).click();
    await f.waitForSelector('.partida');
    comprueba((await guardia()) === 3, `${n}: repetir conserva el grado`);
    await enciende(0.2);
    await f.waitForSelector('.final', { timeout: 8000 });
    await cabe('final tenue', '.final-hoja');
    comprueba((await f.locator('.final h1').textContent()) === 'Queda una llama', `${n}: con poca luz, el otro final`);
    await f.getByRole('button', { name: 'Menú', exact: true }).click();
    // Códice y hoja de servicio.
    await f.getByRole('button', { name: 'Códice', exact: true }).click();
    await f.getByRole('button', { name: 'Cuaderno', exact: true }).click();
    comprueba((await f.locator('.codice-casilla').count()) === 20 && (await f.locator('.codice-casilla.por-ver').count()) === 16, `${n}: el cuaderno enseña las 20 páginas y cuáles faltan`);
    comprueba((await f.getByRole('button', { name: 'Página sin encontrar, Fosa Abisal' }).count()) === 4, `${n}: las que faltan dicen de qué zona son`);
    await f.getByRole('button', { name: 'Diario del ingeniero' }).click();
    comprueba((await f.locator('.pagina-texto').textContent())!.startsWith('La almeja grande'), `${n}: la página se relee en el códice`);
    await cabe('cuaderno', '.dialogo');
    await f.keyboard.press('Escape');
    await f.getByRole('button', { name: 'Hoja de servicio', exact: true }).click();
    await cabe('servicio', '.dialogo');
    await f.keyboard.press('Escape');
    // Faro del día.
    await f.getByRole('button', { name: /^Faro del día/ }).click();
    await cabe('dia', '.dialogo');
    await f.locator('.dialogo').getByRole('button', { name: 'Empezar a bajar' }).click();
    await f.waitForSelector('.partida');
    const primera = await f.evaluate(() => [window.__faro!.juego()!.g.semilla, window.__faro!.juego()!.jug.clase].join());
    // La marca se guarda aunque se vuelva a cargar la página a media partida.
    await f.reload({ waitUntil: 'load' });
    await f.getByRole('button', { name: /^Continuar/ }).click();
    await f.waitForSelector('.partida');
    await f.evaluate(() => {
      const j = window.__faro!.juego()!;
      while (j.eleccion) window.__faro!.actua({ t: 'elegir', i: j.eleccion.opciones.length - 1 });
      j.jug.vida = 1;
      j.jug.estados.push({ e: 'veneno', turnos: 9, pot: 50 });
      window.__faro!.actua({ t: 'esperar' });
    });
    await f.waitForSelector('.final', { timeout: 8000 });
    await cabe('final del dia', '.final-hoja');
    await f.getByRole('button', { name: 'Copiar resultado' }).click();
    await f.waitForTimeout(150);
    const copiado = await f.evaluate(() => navigator.clipboard.readText());
    comprueba(copiado.startsWith('El Último Faro, faro del') && copiado.includes('Planta 1 de 15') && !/https?:/.test(copiado), `${n}: el resultado del día se copia`);
    await f.getByRole('button', { name: 'Repetir este faro' }).click();
    await f.waitForSelector('.partida');
    comprueba((await f.evaluate(() => [window.__faro!.juego()!.g.semilla, window.__faro!.juego()!.jug.clase].join())) === primera, `${n}: repetir el faro del día da la misma torre`);
    await f.reload({ waitUntil: 'load' });
    comprueba((await f.getByRole('button', { name: /^Faro del día/ }).textContent())!.includes('Planta 1 de 15'), `${n}: el menú enseña la mejor marca del día`);
    await cabe('menu', '.menu-hoja');
    await cv.close();
  }

  // ── Ampliación ── Cada clic cae en la casilla que se ve, también en los bordes.
  for (const [n, viewport] of [['escritorio', { width: 1366, height: 768 }], ['móvil', { width: 390, height: 844 }]] as const) {
    const cz = await nav.newContext({ viewport, locale: 'es-ES' });
    const z = await cz.newPage();
    vigila(z, `ampliación ${n}`);
    await z.goto(url, { waitUntil: 'load' });
    await z.getByRole('button', { name: /Nueva guardia/ }).click();
    await z.fill('#semilla', 'prueba');
    await z.getByRole('button', { name: 'Empezar a bajar' }).click();
    await z.waitForSelector('.partida');
    const r = await z.evaluate(() => {
      const F = window.__faro!;
      const j = F.juego()!;
      const l = j.nivel.terreno.flatMap((t, k) => (t === 2 ? [k] : []));
      const [a, b] = [F.centro(l[0]!)!, F.centro(l.at(-1)!)!];
      const filas = Math.floor(l.at(-1)! / 21) - Math.floor(l[0]! / 21);
      return { perdidas: l.filter((k) => !F.centro(k)).length, lado: (b.y - a.y) / filas, marco: document.querySelector('.ojo')!.getBoundingClientRect().width / 21.7 };
    });
    comprueba(r.perdidas === 0, `${n}: todo el suelo se puede señalar`);
    comprueba(r.lado >= r.marco * 1.14, `${n}: casillas ampliadas (${r.marco.toFixed(1)} → ${r.lado.toFixed(1)} px)`);
    await cz.close();
  }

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
  // El tablero no se mueve al ganar o perder estados, y se puede leer la bitácora.
  const sitio = async () => JSON.stringify(await m.locator('.ojo').boundingBox());
  const ponEstados = (l: string[]) => m.evaluate((l) => {
    const j = window.__faro!.juego()!;
    j.g.seres = [];
    j.jug.vida = j.vidaMax();
    j.jug.estados = l.map((e) => ({ e, turnos: 9, pot: 1 })) as typeof j.jug.estados;
    j.refresca();
    window.__faro!.actua({ t: 'esperar' });
  }, l);
  await ponEstados([]);
  await m.waitForTimeout(150);
  const sin = await sitio();
  await ponEstados(['debil', 'lento', 'fragil']);
  await m.waitForTimeout(150);
  comprueba((await sitio()) === sin && (await m.locator('.zona-estados .estado').count()) === 3, 'móvil: el tablero no se mueve al cambiar los estados');
  await foto(m, '22c-movil-estados');
  await ponEstados([]);
  await m.locator('.ver-bitacora').tap();
  comprueba((await m.locator('.dialogo h2').textContent()) === 'Bitácora', 'móvil: la bitácora se abre desde el tablero');
  await m.locator('.dialogo .cierra').tap();
  // Golpe y talento dicen lo que hacen antes de gastarlos.
  await m.evaluate(() => {
    const j = window.__faro!.juego()!;
    const q = [1, -1, 21, -21].map((d) => j.jug.p + d).find((x) => j.libre(x))!;
    Object.assign(j.invoca('sanguijuela', q, 'enemigo', -1)!, { vida: 90, vidaMax: 90, alerta: 2 });
    j.jug.luz = j.luzMax();
    j.jug.farol = 2;
    j.refresca();
    window.__faro!.actua({ t: 'esperar' });
  });
  await m.waitForTimeout(700);
  await foto(m, '22d-movil-golpe');
  await m.locator('.hab').first().tap();
  await m.waitForTimeout(200);
  const previa = (await m.locator('.previa').textContent()) ?? '';
  comprueba((await m.locator('.previa').isVisible()) && /\d+ de (daño|vida).*de luz/.test(previa) && (await sitio()) === sin, `móvil: al apuntar se lee el efecto y el coste «${previa}»`);
  await foto(m, '22e-movil-previa');
  await m.getByRole('button', { name: /^Cancelar/ }).tap();
  await m.evaluate(() => {
    const j = window.__faro!.juego()!;
    j.g.seres = [];
    j.refresca();
    window.__faro!.actua({ t: 'esperar' });
  });
  await m.getByRole('button', { name: /^Explorar/ }).tap();
  await m.waitForTimeout(2500);
  await foto(m, '23-movil-explora');
  if (await m.locator('.dialogo').count()) await foto(m, '24-movil-dialogo');
  // Morir con un enemigo pegado y a la vista lleva a la pantalla final, también con el dedo.
  await m.evaluate(() => {
    const j = window.__faro!.juego()!;
    while (j.eleccion) window.__faro!.actua({ t: 'elegir', i: j.eleccion.opciones.length - 1 });
    const q = [1, -1, 21, -21].map((d) => j.jug.p + d).find((x) => j.libre(x))!;
    Object.assign(j.invoca('sanguijuela', q, 'enemigo', -1)!, { vida: 90, vidaMax: 90, alerta: 2 });
    j.jug.luz = j.luzMax();
    j.jug.farol = 2;
    j.jug.reliquias = [];
    j.refresca();
    j.jug.escudo = 0;
    j.jug.vida = 1;
    for (let k = 0; k < 12 && j.g.estado === 'jugando'; k++) window.__faro!.actua({ t: 'esperar' });
  });
  const final = await m.waitForSelector('.final', { timeout: 6000 }).catch(() => null);
  comprueba(!!final, 'móvil: morir junto a un enemigo lleva a la pantalla final');
  await foto(m, '24b-movil-final');
  await cm.close();

  // ── Móvil tumbado: se pide girarlo en vez de enseñar una pantalla rota ──
  const ch = await nav.newContext({ viewport: { width: 844, height: 390 }, locale: 'es-ES', isMobile: true, hasTouch: true });
  const t = await ch.newPage();
  vigila(t, 'tumbado');
  await t.goto(url, { waitUntil: 'load' });
  await t.getByRole('button', { name: /Nueva guardia/ }).tap();
  await t.getByRole('button', { name: 'Empezar a bajar' }).tap();
  await t.waitForSelector('.partida');
  comprueba(await t.locator('.gira').isVisible(), 'tumbado: pide girar el móvil');
  await foto(t, '25-movil-tumbado');
  await t.setViewportSize({ width: 390, height: 844 });
  await t.waitForTimeout(300);
  comprueba(!(await t.locator('.gira').isVisible()), 'tumbado: al girarlo se juega');
  await ch.close();

  // ── Dos pestañas, importar con permiso y subir de guardia ──
  const cd = await nav.newContext({ viewport: { width: 1280, height: 800 }, locale: 'es-ES' });
  const [a, b] = [await cd.newPage(), await cd.newPage()];
  for (const x of [a, b]) {
    vigila(x, 'dos pestañas');
    await x.goto(url, { waitUntil: 'load' });
    await x.waitForSelector('.menu');
  }
  await a.getByRole('button', { name: /Nueva guardia/ }).click();
  await a.getByRole('button', { name: 'Empezar a bajar' }).click();
  await a.waitForSelector('.partida');
  await b.getByRole('button', { name: /Continuar/ }).click({ timeout: 4000 });
  await b.waitForSelector('.partida');
  await b.waitForTimeout(400);
  await a.evaluate(() => window.__faro!.actua({ t: 'esperar' }));
  await b.waitForSelector('.menu', { timeout: 4000 }).catch(() => null);
  comprueba((await b.locator('.menu').count()) === 1 && (await b.getByText('sigue en otra pestaña').count()) > 0, 'dos pestañas: la que se queda atrás se cierra y lo dice');
  comprueba((await estado(a))!.turno === 1, 'dos pestañas: la buena sigue en su turno');
  // Ganar abre la guardia 1 y el botón principal sube a ella.
  await a.evaluate(() => {
    const j = window.__faro!.juego()!;
    j.g.seres = [];
    j.nivel.piso = 14;
    j.nivel.salida = j.jug.p;
    j.refresca();
    window.__faro!.actua({ t: 'bajar' });
  });
  if (await a.waitForSelector('.final', { timeout: 5000 }).catch(() => null)) {
    await foto(a, '26-final-guardia');
    await a.getByRole('button', { name: 'Subir a la guardia 1' }).click({ timeout: 3000 });
    await a.waitForSelector('.partida');
    comprueba((await a.evaluate(() => window.__faro!.juego()!.g.guardia)) === 1, 'el final ofrece subir a la guardia recién abierta');
  } else comprueba(false, 'la victoria lleva al final');
  await cd.close();

  // ── Texto grande en móvil: ninguna pantalla ni diálogo se sale ──
  for (const [ancho, escala] of [[390, 1.25], [390, 1.5], [360, 1.15], [360, 1.5], [390, 0.85]] as const) {
    const cg = await nav.newContext({ viewport: { width: ancho, height: 844 }, locale: 'es-ES', isMobile: true, hasTouch: true });
    const g = await cg.newPage();
    const n = `${ancho}-${Math.round(escala * 100)}`;
    vigila(g, n);
    await g.addInitScript((e) => localStorage.setItem('faro:ajustes', JSON.stringify({ escalaTexto: e, consejos: false })), escala);
    await g.goto(url, { waitUntil: 'load' });
    const mide = async (que: string, raiz: string) => {
      await g.waitForTimeout(250);
      const x = await desbordes(g, raiz);
      comprueba(x.length === 0, `${n} %: ${que} cabe a lo ancho ${x.join('; ')}`);
      await foto(g, `40-${n}-${que.normalize('NFD').replace(/\W+/g, '').toLowerCase()}`);
    };
    await mide('menú', '.menu-hoja');
    for (const t of ['Códice', 'Hoja de servicio', 'Opciones', 'Ayuda']) {
      await g.getByRole('button', { name: t, exact: true }).click();
      if (t === 'Opciones') await g.locator('.bloque-teclas summary').click();
      await mide(t, '.dialogo');
      await g.keyboard.press('Escape');
    }
    await g.getByRole('button', { name: /Nueva guardia/ }).click();
    await mide('clases', '.clases');
    await g.fill('#semilla', '7');
    await g.getByRole('button', { name: 'Empezar a bajar' }).click();
    await g.waitForSelector('.partida');
    await g.evaluate(() => Object.assign(window.__faro!.juego()!.jug, { arma: 'vara_galvanica', abrigo: 'peto_remachado', reliquias: ['ojo_vidrio', 'polvora_seca'], consumibles: ['trueno_enlatado', 'tinta_fosa'] }));
    await g.keyboard.press('i');
    await mide('Equipo', '.dialogo');
    await g.keyboard.press('Escape');
    await g.getByRole('button', { name: /^Menú/ }).tap();
    await mide('Pausa', '.dialogo');
    await g.locator('.lista-botones').getByText('Bitácora').tap();
    await mide('Bitácora', '.dialogo');
    await g.locator('.dialogo .cierra').tap();
    await g.evaluate(() => {
      const j = window.__faro!.juego()!;
      j.g.seres = [];
      const c = [1, -1, 21, -21].map((d) => j.jug.p + d).find((x) => j.libre(x))!;
      j.nivel.rasgos.push({ tipo: 'cofre', p: c, usado: false });
      j.refresca();
      window.__faro!.actua({ t: 'mover', a: c });
    });
    await g.waitForSelector('.dialogo-eleccion');
    await mide('elección', '.dialogo');
    await g.evaluate(() => {
      const j = window.__faro!.juego()!;
      while (j.eleccion) window.__faro!.actua({ t: 'elegir', i: j.eleccion.opciones.length - 1 });
      j.jug.vida = 1;
      j.jug.estados.push({ e: 'veneno', turnos: 9, pot: 50 });
      window.__faro!.actua({ t: 'esperar' });
    });
    await g.waitForSelector('.final', { timeout: 8000 });
    await mide('final', '.final-hoja');
    await cg.close();
  }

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

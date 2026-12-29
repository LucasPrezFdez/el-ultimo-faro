// Rehace las imágenes publicadas a partir del propio juego: iconos, la de
// compartir (public/) y las del README (docs/capturas/). Uso: node tools/estampas.ts
import { mkdirSync, statSync } from 'node:fs';
import { chromium, type Browser, type Page } from 'playwright-core';
import { createServer } from 'vite';
import { creaBot } from '../src/bots/bots.ts';
import { distancia } from '../src/nucleo/rejilla.ts';
import { Juego } from '../src/nucleo/motor.ts';
import type { Clase, Partida } from '../src/nucleo/tipos.ts';

const PUERTO = 5190;
const URL = `http://localhost:${PUERTO}/`;
const DIR = 'docs/capturas';
mkdirSync(DIR, { recursive: true });

/** Juega con el bot hasta el momento más vistoso de una planta: varios enemigos cerca, iluminados y con intención. */
function escena(clase: Clase, piso: number, desde: number): Partida {
  for (let s = desde; s < desde + 400; s++) {
    const j = Juego.nueva(s, clase);
    const b = creaBot('experto', s);
    let mejor: Partida | null = null;
    let nota = 0;
    for (let k = 0; k < 3000 && j.g.estado === 'jugando' && j.nivel.piso <= piso; k++) {
      j.actua(b.decide(j));
      if (j.nivel.piso !== piso || j.eleccion || j.jug.farol !== 2 || j.g.estado !== 'jugando' || j.jug.vida < j.vidaMax() * 0.35) continue;
      const cerca = j.enemigos().filter((e) => j.ve(e) === 2 && distancia(e.p, j.jug.p) <= 6);
      const v = cerca.length + cerca.filter((e) => e.intencion.tipo === 'habilidad').length + (cerca.some((e) => e.intencion.casillas.length > 2) ? 2 : 0) + j.nivel.explorado.filter(Boolean).length / 80;
      if (v > nota) {
        nota = v;
        mejor = structuredClone(j.g);
      }
    }
    if (mejor && nota >= (piso % 3 === 2 ? 5 : 8)) return mejor;
  }
  throw new Error(`Sin escena para ${clase} en la planta ${piso + 1}`);
}

async function abre(nav: Browser, ancho: number, alto: number, partida?: Partida, escala = 1): Promise<Page> {
  const c = await nav.newContext({ viewport: { width: ancho, height: alto }, deviceScaleFactor: escala, locale: 'es-ES' });
  await c.addInitScript((g) => {
    // Sin consejos ni avisos: la captura enseña el juego en marcha.
    localStorage.setItem('faro:ajustes', '{"consejos":false}');
    if (g) localStorage.setItem('faro:partida', g);
  }, partida ? JSON.stringify(partida) : '');
  const p = await c.newPage();
  await p.goto(URL, { waitUntil: 'load' });
  if (partida) {
    await p.getByRole('button', { name: /^Continuar/ }).click();
    await p.waitForSelector('.partida');
  }
  await p.waitForTimeout(1200);
  return p;
}
async function foto(p: Page, ruta: string, calidad = 86): Promise<void> {
  await p.screenshot({ path: ruta, type: 'jpeg', quality: calidad });
  const kb = statSync(ruta).size / 1024;
  console.log(`${ruta} ${kb.toFixed(0)} kB`);
  if (kb > 300) throw new Error(`${ruta} pasa de 300 kB`);
}

const servidor = await createServer({ server: { port: PUERTO, strictPort: true }, logLevel: 'error' });
await servidor.listen();
const nav = await chromium.launch({ channel: 'chrome' });
try {
  for (const n of [192, 512]) {
    const p = await nav.newPage({ viewport: { width: n, height: n } });
    await p.goto(`${URL}icono.svg`);
    await p.screenshot({ path: `public/icono-${n}.png` });
    await p.close();
  }
  const galeria = escena('farero', 1, 10);
  let p = await abre(nav, 1366, 768);
  await foto(p, `${DIR}/menu.jpg`);
  await p.getByRole('button', { name: /Nueva guardia/ }).click();
  await p.waitForTimeout(400);
  await foto(p, `${DIR}/clases.jpg`);
  await p.context().close();
  for (const [n, g] of [['galeria', galeria], ['jefe', escena('buzo', 5, 40)], ['coral', escena('arponera', 9, 100)]] as const) {
    p = await abre(nav, 1366, 768, g);
    await foto(p, `${DIR}/${n}.jpg`);
    await p.context().close();
  }
  p = await abre(nav, 390, 844, escena('pirotecnica', 7, 70), 2);
  await foto(p, `${DIR}/movil.jpg`, 78);
  await p.context().close();

  // Imagen para compartir: la torre del menú, el título y un tablero de verdad.
  p = await abre(nav, 900, 900, galeria, 1.5);
  const tablero = await p.evaluate(() => document.querySelector<HTMLCanvasElement>('.ojo canvas, canvas.ojo')!.toDataURL('image/png'));
  await p.context().close();
  p = await abre(nav, 1200, 630);
  await p.evaluate((img) => {
    const torre = document.querySelector('.torre')!.outerHTML;
    document.body.innerHTML = `<div style="position:fixed;inset:0;overflow:hidden;background:#08171d">
      <div class="og-torre" style="position:absolute;inset:0 auto 0 0;width:330px">${torre}</div>
      <div style="position:absolute;left:372px;top:0;bottom:0;width:330px;display:flex;flex-direction:column;justify-content:center;gap:22px">
        <h1 style="font-size:84px;line-height:.95">El Último Faro</h1>
        <p style="margin:0;font-size:25px;line-height:1.35;color:var(--bruma)">Baja por un faro invertido y decide en qué gastas la luz.</p>
      </div>
      <div style="position:absolute;right:-70px;top:15px;width:600px;height:600px;border-radius:50%;background:url(${img}) center/103%"></div></div>`;
    const s = document.querySelector<SVGElement>('.og-torre svg')!;
    s.style.cssText = 'width:100%;height:100%';
    s.setAttribute('viewBox', '-40 0 500 955');
    s.setAttribute('preserveAspectRatio', 'xMidYMin slice');
  }, tablero);
  await p.waitForTimeout(400);
  await foto(p, 'public/og.jpg', 88);
} finally {
  await nav.close();
  await servidor.close();
}
process.exit(0);

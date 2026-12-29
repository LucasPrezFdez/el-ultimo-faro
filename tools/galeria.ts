// Captura la hoja de sprites en capturas-tmp/. Uso: node tools/galeria.ts
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const servidor = await createServer({ configFile: false, root: '.', server: { port: 5181, strictPort: true, watch: null }, logLevel: 'error' });
await servidor.listen();
const nav = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const p = await nav.newPage({ viewport: { width: 1600, height: 900 } });
  p.on('pageerror', (e) => console.error('ERROR', e.message));
  p.on('console', (m) => m.type() === 'error' && console.error('CONSOLA', m.text()));
  await p.goto('http://localhost:5181/galeria.html');
  await p.waitForFunction(() => document.title.startsWith('listo'), undefined, { timeout: 60_000 });
  console.log(await p.title());
  const cortados = await p.evaluate(() => document.body.dataset.cortados);
  if (cortados) {
    console.error('Sprites recortados:', cortados);
    process.exitCode = 1;
  }
  mkdirSync('capturas-tmp', { recursive: true });
  for (const id of ['cuerpos', 'detalles', 'clases', 'iconos', 'zoom', 'jefes', 'objetos']) await p.locator(`#${id}`).screenshot({ path: `capturas-tmp/${id}.png` });
} finally {
  await nav.close();
  await servidor.close();
}

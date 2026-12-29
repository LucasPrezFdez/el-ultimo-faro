// Hoja de contactos para revisar el arte. Solo desarrollo: ninguna pantalla la importa.
import { ENEMIGOS, JEFES, OBJETOS } from '../../datos/catalogo.ts';
import { COLOR_RAREZA } from '../tablero/paleta.ts';
import type { Aspecto, Clase, CuerpoSprite, DetalleSprite } from '../../nucleo/tipos.ts';
import { CLASES_ARTE } from './clases.ts';
import { CUERPOS } from './cuerpos.ts';
import { DETALLES } from './detalles.ts';
import { DIBUJOS } from './iconos.ts';
import { pintaClase, pintaIcono, pintaSer } from './indice.ts';

const TONOS: [string, string][] = [['#c8583f', '#f0b36a'], ['#3f8fa8', '#c4e6dc'], ['#7a5cb0', '#e6b8e0'], ['#5c8f4e', '#e0d88a'], ['#b8843a', '#7fd0c8'], ['#8d9aa6', '#e07a4a']];
const cuerpos = Object.keys(CUERPOS) as CuerpoSprite[];
const detalles = Object.keys(DETALLES) as DetalleSprite[];
const clases = Object.keys(CLASES_ARTE) as Clase[];

function hoja(id: string, ancho: number, alto: number, pinta: (c: CanvasRenderingContext2D) => void): void {
  const l = document.createElement('canvas');
  l.id = id;
  l.width = ancho;
  l.height = alto;
  document.body.append(l);
  const c = l.getContext('2d')!;
  c.fillStyle = '#1d2a3f';
  c.fillRect(0, 0, ancho, alto);
  c.font = '12px sans-serif';
  c.fillStyle = '#fff';
  pinta(c);
}
const en = (c: CanvasRenderingContext2D, x: number, y: number, fn: () => void) => {
  c.save();
  c.translate(x, y);
  fn();
  c.restore();
};
const aspecto = (cuerpo: CuerpoSprite, i: number, detalle?: DetalleSprite[]): Aspecto => ({ cuerpo, tono: TONOS[i % 6]![0], tono2: TONOS[i % 6]![1], ...(detalle ? { detalle } : {}) });

hoja('cuerpos', 1600, 780, (c) => cuerpos.forEach((b, i) => {
  const [x, y] = [(i % 8) * 200, Math.floor(i / 8) * 156];
  const claroF = (i + Math.floor(i / 8)) % 2;
  c.fillStyle = claroF ? '#8b8468' : '#1d2a3f';
  c.fillRect(x, y, 200, 156);
  c.fillStyle = '#fff';
  c.fillText(b, x + 6, y + 150);
  en(c, x + 8, y + 24, () => pintaSer(c, aspecto(b, i), 96));
  en(c, x + 112, y + 14, () => pintaSer(c, aspecto(b, i), 48));
  en(c, x + 116, y + 84, () => pintaSer(c, aspecto(b, i), 32));
  en(c, x + 158, y + 84, () => pintaSer(c, aspecto(b, i), 32, { silueta: '#5b7088', volteado: true }));
}));
hoja('detalles', 1600, 660, (c) => detalles.forEach((d, i) => {
  const [x, y] = [(i % 8) * 200, Math.floor(i / 8) * 220];
  c.fillStyle = '#fff';
  c.fillText(d, x + 6, y + 214);
  for (let k = 0; k < 4; k++) en(c, x + 12 + (k % 2) * 96, y + 26 + Math.floor(k / 2) * 98, () => pintaSer(c, aspecto((['marinero', 'cangrejo', 'pez', 'ojo'] as const)[k]!, i + k, [d]), 72));
}));
hoja('clases', 1600, 460, (c) => {
  clases.forEach((b, i) => {
    en(c, 30 + i * 262, 50, () => pintaClase(c, b, 160, { farol: 2 }));
    ([0, 1, 2] as const).forEach((f) => en(c, 10 + i * 262 + f * 58, 250, () => pintaClase(c, b, 48, { farol: f })));
    en(c, 190 + i * 262, 258, () => pintaClase(c, b, 32, { farol: 2 }));
    en(c, 224 + i * 262, 258, () => pintaClase(c, b, 32, { silueta: '#8fa6c0' }));
  });
  (['langosta', 'pulpo', 'sirena', 'caldera', 'rape', 'escafandra'] as const).forEach((b, i) => {
    en(c, 20 + i * 262, 345, () => pintaSer(c, aspecto(b, i, ['corona']), 90, { jefe: true }));
    en(c, 150 + i * 262, 360, () => pintaSer(c, aspecto(b, i + 1), 64, { elite: true }));
  });
});
hoja('zoom', 1600, 640, (c) => (['gota', 'esqueleto', 'sombra', 'isopodo', 'manos', 'cangrejo', 'medusa', 'erizo', 'ave', 'sirena', 'mueble', 'gusano'] as const).forEach((b, i) => en(c, 40 + (i % 6) * 262, 40 + Math.floor(i / 6) * 310, () => pintaSer(c, aspecto(b, i, b === 'cangrejo' ? ['corona'] : undefined), 210))));
const iconos = Object.keys(DIBUJOS);
hoja('iconos', 1600, Math.ceil(iconos.length / 14) * 104, (c) => iconos.forEach((n, i) => {
  const [x, y] = [(i % 14) * 114, Math.floor(i / 14) * 104];
  c.fillStyle = (i + Math.floor(i / 14)) % 2 ? '#26344b' : '#141d2e';
  c.fillRect(x, y, 114, 104);
  c.fillStyle = '#fff';
  c.fillText(n, x + 4, y + 99);
  const col = ['#f2c14e', '#6cc5e0', '#c98af0', '#ff8a5c'][i % 4]!;
  en(c, x + 4, y + 6, () => pintaIcono(c, n, 72, col));
  en(c, x + 80, y + 6, () => pintaIcono(c, n, 28, col));
}));

// Los diez jefes, enteros: el recuadro es el aire que dejan los retratos.
hoja('jefes', 1600, 660, (c) => JEFES.forEach((d, i) => en(c, 60 + (i % 5) * 316, 70 + Math.floor(i / 5) * 320, () => {
  c.strokeStyle = '#ffffff44';
  c.strokeRect(-54, -54, 288, 288);
  pintaSer(c, d.aspecto, 180, { jefe: true });
  c.fillStyle = '#fff';
  c.fillText(d.nombre, 0, 250);
})));
hoja('objetos', 1600, 800, (c) => OBJETOS.forEach((o, i) => en(c, (i % 15) * 106 + 6, Math.floor(i / 15) * 100 + 4, () => {
  pintaIcono(c, o.icono, 68, COLOR_RAREZA[o.rareza]);
  en(c, 70, 0, () => pintaIcono(c, o.icono, 28, COLOR_RAREZA[o.rareza]));
  c.fillStyle = '#fff';
  c.font = '10px sans-serif';
  c.fillText(o.id, 0, 84);
})));
// Ningún sprite toca el borde de su lienzo (sin contar halos tenues).
const cortados: string[] = [];
for (const d of [...ENEMIGOS, ...JEFES]) {
  const l = document.createElement('canvas');
  l.width = l.height = 160;
  const x = l.getContext('2d', { willReadFrequently: true })!;
  x.translate(30, 30);
  pintaSer(x, d.aspecto, 100, { jefe: JEFES.includes(d as (typeof JEFES)[number]) });
  const px = x.getImageData(0, 0, 160, 160).data;
  for (let i = 0; i < 160; i++)
    if ([i, 159 * 160 + i, i * 160, i * 160 + 159].some((q) => px[q * 4 + 3]! > 150)) {
      cortados.push(d.id);
      break;
    }
}
document.body.dataset.cortados = cortados.join(' ');

// Medida: 20 seres animados por fotograma, con la caché caliente.
const m = document.createElement('canvas').getContext('2d')!;
m.canvas.width = m.canvas.height = 900;
const pasada = (t: number) => {
  for (let i = 0; i < 20; i++) en(m, (i % 5) * 60, Math.floor(i / 5) * 60, () => pintaSer(m, aspecto(cuerpos[i]!, i), 48, { t }));
};
pasada(1);
m.getImageData(0, 0, 1, 1);
const t0 = performance.now();
for (let i = 0; i < 200; i++) pasada(i / 60);
m.getImageData(0, 0, 1, 1);
document.title = `listo ${((performance.now() - t0) / 200).toFixed(3)} ms por fotograma`;

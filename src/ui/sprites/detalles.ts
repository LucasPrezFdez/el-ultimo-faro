// Añadidos que se anclan a cualquier cuerpo. Los de atrás se pintan antes.
import type { DetalleSprite } from '../../nucleo/tipos.ts';
import type { Anclas } from './cuerpos.ts';
import { claro, el, oscuro, poli, puntas, rec, TINTA, type Kit } from './kit.ts';

const ORO = '#e0a63c';
const HIERRO = '#8d9aa6';
export const DETRAS: ReadonlySet<DetalleSprite> = new Set(['alas', 'aletas', 'tentaculos', 'espinas', 'capucha', 'vapor']);

type Pinta = (k: Kit, q: Anclas, a: string, b: string) => void;
export const DETALLES: Record<DetalleSprite, Pinta> = {
  alas(k, { lomo: [x, y] }, _a, b) {
    for (const s of [-1, 1]) k.v(`M${x + s * 6} ${y + 8}Q${x + s * 16} ${y - 34} ${x + s * 50} ${y - 34}Q${x + s * 46} ${y - 18} ${x + s * 48} ${y - 8}Q${x + s * 38} ${y - 8} ${x + s * 36} ${y + 6}Q${x + s * 26} ${y + 2} ${x + s * 22} ${y + 16}Z`, b, { sombra: 6 }).t(`M${x + s * 10} ${y + 2}Q${x + s * 22} ${y - 22} ${x + s * 45} ${y - 28}M${x + s * 14} ${y + 4}L${x + s * 42} ${y - 12}`, oscuro(b), 2);
  },
  aletas(k, { torso: [x, y, rx, ry], cab: [cx, cy] }, _a, b) {
    k.v(`M${cx - 14} ${cy + 10}Q${cx - 18} ${cy - 18} ${cx + 8} ${cy - 16}Q${cx + 2} ${cy - 6} ${cx + 10} ${cy + 8}Z`, b, { sombra: 4 });
    for (const s of [-1, 1]) k.v(`M${x + s * rx * 0.8} ${y - 6}L${x + s * (rx + 18)} ${y - 14}Q${x + s * (rx + 12)} ${y} ${x + s * (rx + 17)} ${y + 12}L${x + s * rx * 0.7} ${y + ry * 0.5}Z`, b, { sombra: 4 });
  },
  tentaculos(k, { torso: [x, y, rx, ry] }, _a, b) {
    for (const [f, c] of [[-1, -16], [-0.45, 8], [0.45, -8], [1, 16]] as const) k.l(`M${x + f * rx * 0.8} ${y + ry * 0.4}Q${x + f * rx + c} ${y + ry + 6} ${x + f * (rx + 12)} ${Math.min(94, y + ry + 20)}`, b, 6);
  },
  espinas(k, { torso: [x, y, rx, ry] }, _a, b) {
    for (let g = -170; g <= -10; g += 23) {
      const t = (g * Math.PI) / 180;
      const [c, s] = [Math.cos(t), Math.sin(t)];
      const [px, py] = [x + c * rx * 0.85, y + s * ry * 0.85];
      k.v(poli(px - s * 5, py + c * 5, px + c * 20, py + s * 20, px + s * 5, py - c * 5), claro(b, 0.3), { sombra: 2, luz: 1, raya: false });
    }
  },
  capucha(k, { cab: [x, y, w], torso: [, ty, rx, ry] }, _a, b) {
    k.v(`M${x} ${y - 14}Q${x + w * 0.95} ${y + 2} ${x + w * 0.85} ${y + 30}Q${x + rx * 1.35} ${ty} ${x + rx * 1.5} ${ty + ry}L${x - rx * 1.5} ${ty + ry}Q${x - rx * 1.35} ${ty} ${x - w * 0.85} ${y + 30}Q${x - w * 0.95} ${y + 2} ${x} ${y - 14}Z`, b, { sombra: 7 });
  },
  vapor(k, { lomo: [x, y] }) {
    for (const [dx, dy, r] of [[-6, -20, 9], [-18, -30, 11], [-4, -38, 8], [10, -32, 7]] as const) k.v(el(x + dx, y + dy, r), '#c9d6dc', { sombra: 4, luz: 3, raya: false });
  },
  corona(k, { cab: [x, y, w] }) {
    const h = w * 0.55;
    k.v(poli(x - h, y + 5, x - h - 2, y - 12, x - h * 0.45, y - 3, x, y - 16, x + h * 0.45, y - 3, x + h + 2, y - 12, x + h, y + 5), ORO, { sombra: 4 });
    k.f(el(x, y - 1, 2.6), '#c23b4e').f(el(x - h * 0.6, y + 1, 1.8), '#7fe0ff').f(el(x + h * 0.6, y + 1, 1.8), '#7fe0ff');
  },
  farol(k, { mano: [x, y] }) {
    k.brillo(x, y + 14, 24, '#ffc25a', 0.8);
    k.t(`M${x} ${y}V${y + 5}`, TINTA, 4).v(rec(x - 6, y + 7, 12, 14, 2), '#ffd98a', { sombra: 0, luz: 0 }).llama(x, y + 20, 11);
    k.v(`M${x - 8} ${y + 8}L${x} ${y + 1}L${x + 8} ${y + 8}Z`, HIERRO, { sombra: 2 }).v(rec(x - 8, y + 20, 16, 4, 1), HIERRO, { sombra: 1 });
  },
  cuerno(k, { cab: [x, y] }) {
    k.v(`M${x - 7} ${y + 7}Q${x} ${y - 10} ${x + 13} ${y - 24}Q${x + 14} ${y - 4} ${x + 7} ${y + 8}Z`, '#e9dcb8', { sombra: 4 }).t(`M${x - 3} ${y}L${x + 8} ${y + 3}M${x + 2} ${y - 8}L${x + 10} ${y - 5}`, '#8a7650', 2);
  },
  cadena(k, { torso: [x, y, rx, ry] }) {
    for (let i = 0; i < 6; i++) {
      const f = i / 5;
      const px = x - rx + f * rx * 2;
      const py = y - ry * 0.35 + f * ry * 0.9;
      k.con((c) => {
        c.translate(px, py);
        c.rotate(0.42);
        k.t(el(0, 0, 6, i % 2 ? 2 : 4), TINTA, 6).t(el(0, 0, 6, i % 2 ? 2 : 4), '#a9b5bf', 2.6);
      });
    }
  },
  percebes(k, { torso: [x, y, rx, ry] }) {
    for (const [fx, fy, r] of [[-0.6, -0.35, 6], [-0.3, -0.7, 4.6], [0.62, 0.3, 5.4], [-0.72, 0.25, 4]] as const) k.v(el(x + fx * rx, y + fy * ry, r), '#d9d2bf', { sombra: 2, luz: 2, raya: false }).f(el(x + fx * rx, y + fy * ry, r * 0.42), '#2b2f3a');
  },
  dientes(k, { boca: [x, y] }) {
    k.f(el(x, y, 13, 7), TINTA).f(el(x, y, 11, 5), '#5a1420').dientes(x - 10, y - 4, x + 10, y - 4, 4, 6).dientes(x - 9, y + 4, x + 9, y + 4, 4, -5);
  },
  sombrero(k, { cab: [x, y, w] }, _a, b) {
    const h = w * 0.62;
    k.v(`M${x - h - 5} ${y + 5}Q${x - h} ${y - 14} ${x - 4} ${y - 11}Q${x} ${y - 20} ${x + 4} ${y - 11}Q${x + h} ${y - 14} ${x + h + 5} ${y + 5}Q${x} ${y - 5} ${x - h - 5} ${y + 5}Z`, oscuro(b, 0.45), { sombra: 4 });
    k.t(`M${x - h - 3} ${y + 3}Q${x} ${y - 7} ${x + h + 3} ${y + 3}`, ORO, 2.4).f(el(x, y - 8, 3), '#f1e8cc');
  },
  grietas(k, { torso: [x, y, rx, ry] }) {
    const d = `M${x - rx * 0.7} ${y - ry * 0.5}L${x - rx * 0.3} ${y - ry * 0.1}L${x - rx * 0.45} ${y + ry * 0.3}L${x - rx * 0.1} ${y + ry * 0.7}M${x - rx * 0.3} ${y - ry * 0.1}L${x} ${y}M${x + rx * 0.75} ${y - ry * 0.3}L${x + rx * 0.45} ${y + ry * 0.05}L${x + rx * 0.6} ${y + ry * 0.45}`;
    k.t(d, TINTA, 4.4).t(d, '#ffb45a', 1.7);
  },
  brillo(k, { torso: [x, y, rx, ry] }, _a, b) {
    const c = claro(b, 0.45);
    k.con((x2) => {
      x2.globalCompositeOperation = 'lighter';
      k.brillo(x, y, Math.max(rx, ry) * 1.5, b, 0.45);
    });
    for (const [fx, fy, r] of [[-0.9, -0.9, 8], [1, -0.6, 6], [0.8, 0.8, 5]] as const) k.f(puntas(x + fx * rx, y + fy * ry, r, r * 0.25, 4), c);
  },
  algas(k, { cab: [x, y, w], torso: [tx, ty, rx] }) {
    for (const [px, py, l, s] of [[x - w * 0.45, y + 4, 26, -1], [x + w * 0.4, y + 6, 20, 1], [tx - rx * 0.7, ty, 22, 1]] as const) k.l(`M${px} ${py}q${s * 7} ${l * 0.33} 0 ${l * 0.6}t${s * 2} ${l * 0.4}`, '#4f8a4a', 4.5);
    k.l(`M${x - w * 0.5} ${y + 5}Q${x} ${y - 5} ${x + w * 0.45} ${y + 6}`, '#4f8a4a', 5);
  },
  remaches(k, { torso: [x, y, rx, ry] }) {
    for (let g = 20; g < 380; g += 45) {
      const t = (g * Math.PI) / 180;
      const [px, py] = [x + Math.cos(t) * rx * 0.8, y + Math.sin(t) * ry * 0.8];
      k.f(el(px, py, 3.4), TINTA).f(el(px, py, 2.3), '#e2c07a').f(el(px - 0.7, py - 0.8, 0.9), '#fff8e0');
    }
  },
  antenas(k, { cab: [x, y] }, a, b) {
    for (const s of [-1, 1]) k.t(`M${x + s * 5} ${y + 5}Q${x + s * 8} ${y - 16} ${x + s * 24} ${y - 20}`, TINTA, 5.4).t(`M${x + s * 5} ${y + 5}Q${x + s * 8} ${y - 16} ${x + s * 24} ${y - 20}`, claro(a), 2.4).v(el(x + s * 24, y - 20, 4), b, { sombra: 1, luz: 1, raya: false });
  },
  baston(k, { mano: [x, y] }, _a, b) {
    k.t(`M${x} ${y - 32}L${x - 2} 91`, TINTA, 7.4).t(`M${x} ${y - 32}L${x - 2} 91`, '#8a5a34', 4);
    k.brillo(x, y - 36, 16, b, 0.8).v(puntas(x, y - 36, 9, 5, 6), b, { sombra: 2 });
  },
  ancla(k, { mano: [x, y] }) {
    const t = (c: string, w: number) => k.t(`M${x} ${y - 16}V${y + 22}M${x - 9} ${y - 8}H${x + 9}M${x - 14} ${y + 10}Q${x - 12} ${y + 23} ${x} ${y + 23}Q${x + 12} ${y + 23} ${x + 14} ${y + 10}`, c, w).t(el(x, y - 20, 4), c, w * 0.7);
    t(TINTA, 9);
    t(HIERRO, 4.6);
  },
  red(k, { torso: [x, y, rx, ry] }) {
    k.con((c) => {
      c.clip(new Path2D(el(x, y, rx * 1.02, ry * 1.02)));
      let d = '';
      for (let i = -80; i < 80; i += 10) d += `M${x + i} ${y - 40}L${x + i + 50} ${y + 40}M${x + i + 50} ${y - 40}L${x + i} ${y + 40}`;
      k.t(d, 'rgba(10,18,32,.7)', 3).t(d, '#d9c79a', 1.4);
    });
    for (const s of [-1, 0, 1]) k.v(el(x + s * rx * 0.8, y + ry * 0.75, 3.6), '#c9553f', { sombra: 1, luz: 1, raya: false });
  },
  muchosojos(k, { torso: [x, y, rx, ry] }, _a, b) {
    for (const [fx, fy, r] of [[-0.62, -0.1, 4.6], [-0.25, 0.42, 3.6], [0.55, 0.42, 4.4], [0.15, 0.72, 3], [-0.6, 0.55, 2.8], [0.8, -0.1, 3.2]] as const) k.ojo(x + fx * rx, y + fy * ry, r, claro(b, 0.4));
  },
};

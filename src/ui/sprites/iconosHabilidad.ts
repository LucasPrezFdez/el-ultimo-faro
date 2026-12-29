// Dibujos propios de talentos que antes compartían icono con otro.
import { claro, el, mezcla, oscuro, poli, puntas, rec, TINTA, type Kit } from './kit.ts';

type Icono = (k: Kit, c: string) => void;
const H = '#c3ced6';
const M = '#94623a';
const O = '#dba53f';
const P = '#efe0bb';
const R = '#d1483c';
const doble = (k: Kit, d: string, c: string, w: number) => k.t(d, TINTA, w + 5).t(d, c, w);

export const DIBUJOS_HABILIDAD: Record<string, Icono> = {
  /** Pulso firme: retícula de puntería. */
  mira: (k, c) => {
    k.t(el(50, 50, 30), TINTA, 14).t(el(50, 50, 30), c, 8);
    doble(k, 'M50 4V34M50 66V96M4 50H34M66 50H96', H, 6);
    k.v(el(50, 50, 7), R, { sombra: 2 });
  },
  /** Mal de ojo: pupila rasgada que gotea. */
  maldeojo: (k, c) => {
    k.brillo(50, 44, 48, c, 0.5);
    k.v('M2 26Q30 34 50 18Q70 34 98 26Q88 72 50 74Q12 72 2 26Z', '#2a2142', { sombra: 7 }).v(el(50, 46, 24, 20), c, { sombra: 0 }).f('M50 26Q60 46 50 66Q40 46 50 26Z', TINTA);
    for (const [x, y] of [[28, 72], [50, 78], [72, 72]] as const) k.v(`M${x} ${y}Q${x + 9} ${y + 14} ${x} ${y + 18}Q${x - 9} ${y + 14} ${x} ${y}Z`, R, { sombra: 2 });
  },
  /** Sangre en el agua: la aleta acude a la gota. */
  cebo: (k, c) => {
    k.v('M50 2Q64 22 64 30A14 14 0 0 1 36 30Q36 22 50 2Z', R, { sombra: 5 });
    k.v('M22 74Q30 44 66 40Q58 56 72 74Z', '#6e7c8c', { sombra: 7 });
    k.v('M2 74Q14 62 26 74T50 74T74 74T98 74V94H2Z', mezcla(c, '#2f7f9c', 0.6), { sombra: 5 });
    doble(k, 'M20 86H42M58 86H80', '#e8f6fa', 3);
  },
  /** Escurridiza: unos grilletes abiertos. */
  grilletes: (k, c) => {
    k.t('M8 44A21 21 0 1 0 40 40', TINTA, 15).t('M8 44A21 21 0 1 0 40 40', H, 9);
    k.t('M62 74A21 21 0 1 0 60 40', TINTA, 15).t('M62 74A21 21 0 1 0 60 40', H, 9);
    doble(k, 'M22 28L34 10M50 26L50 6M78 28L66 10', c, 6);
    doble(k, 'M42 62H48M54 60H58', O, 6);
  },
  /** Piel curtida: un cuero tensado en su bastidor. */
  bastidor: (k, c) => {
    k.l('M12 6V94', M, 8).l('M88 6V94', M, 8).l('M6 14H94', M, 8).l('M6 86H94', M, 8);
    k.v('M30 26Q50 34 70 26L74 40Q66 50 74 62L70 76Q50 68 30 76L26 62Q34 50 26 40Z', mezcla(c, '#b9824e', 0.6), { sombra: 7 });
    k.t('M30 28L14 16M70 28L86 16M30 74L14 84M70 74L86 84M28 50H14M72 50H86', P, 3);
  },
  /** Bomba de humo: la bola y la nube que suelta. */
  bombahumo: (k, c) => {
    const g = mezcla(c, '#b4bec8', 0.6);
    k.v('M34 54Q14 50 22 34Q20 14 42 16Q52 0 68 12Q90 8 88 30Q100 44 82 54Z', g, { sombra: 8 });
    k.v(el(42, 70, 25), '#3b4658', { sombra: 8 }).v(rec(33, 39, 18, 10, 2), H, { sombra: 2 }).f(el(33, 62, 7, 4, -40), '#cfe0ec').t('M22 74Q42 84 62 74', c, 5);
  },
  /** Buena mecha: tijeras que recortan el pabilo en ángulo. */
  despabiladera: (k, c) => {
    k.v(rec(8, 60, 26, 36, 3), P, { sombra: 5 }).t('M21 60V40', TINTA, 9).t('M21 60V42', M, 5).llama(21, 40, 34, c);
    k.v(poli(32, 40, 72, 56, 68, 64), H, { sombra: 2 }).v(poli(32, 56, 72, 44, 74, 53), H, { sombra: 2 });
    k.t(el(82, 36, 11), TINTA, 11).t(el(82, 36, 11), claro(c, 0.3), 6).t(el(82, 72, 11), TINTA, 11).t(el(82, 72, 11), claro(c, 0.3), 6).f(el(66, 53, 4), oscuro(O)).f(puntas(44, 20, 7, 2, 4), '#fff6d0');
  },
};

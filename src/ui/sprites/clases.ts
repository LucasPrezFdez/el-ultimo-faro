// Las seis personas jugables. Cada una se reconoce por la silueta antes que por el color.
import type { Clase } from '../../nucleo/tipos.ts';
import { el, poli, puntas, rec, TINTA, type Kit } from './kit.ts';

const PIEL = '#e0a682';
const LATON = '#d29a3e';
const HIERRO = '#aab6c0';
const MADERA = '#8a5a34';

/** Farol de mano; `f` = 0 apagado, 1 tenue, 2 pleno. */
function farol(k: Kit, x: number, y: number, f: 0 | 1 | 2, e = 1): void {
  k.con((c) => {
    c.translate(x, y);
    c.scale(e, e);
    if (f) k.brillo(0, 12, f === 2 ? 34 : 20, '#ffc45c', f === 2 ? 0.95 : 0.6);
    k.t('M-5 3Q0 -7 5 3', TINTA, 4.4).t('M-5 3Q0 -7 5 3', LATON, 2);
    k.v(rec(-7, 5, 14, 15, 2), f === 2 ? '#fff0b8' : f === 1 ? '#f0b45a' : '#2c3a4c', { sombra: 0, luz: 0 });
    if (f) k.llama(0, 19, f === 2 ? 14 : 9);
    else k.t('M-3 9L2 16', '#5c7088', 1.6);
    k.v(poli(-9, 6, -5, 0, 5, 0, 9, 6), LATON, { sombra: 2, luz: 1 }).v(rec(-9, 19, 18, 5, 1), LATON, { sombra: 2, luz: 1 });
  });
}
const cara = (k: Kit, x: number, y: number, sep = 9): void => {
  k.f(el(x, y, 2.3, 3), TINTA).f(el(x + sep, y, 2.3, 3), TINTA);
};

export const CLASES_ARTE: Record<Clase, (k: Kit, f: 0 | 1 | 2) => void> = {
  farero(k, f) {
    // Maza al hombro, chubasquero amarillo y barba enorme.
    k.t('M24 62L10 14', TINTA, 9).t('M24 62L10 14', MADERA, 5).v(rec(-2, 4, 23, 16, 3), HIERRO, { sombra: 4 });
    k.l('M41 78V89H48', '#33435a', 9).l('M59 78V89H66', '#33435a', 9);
    k.v('M34 42Q50 34 66 42L74 82Q50 88 26 82Z', '#e9b23a', { sombra: 8 }).t('M50 50V83', '#8f6414', 2.4);
    k.l('M36 48L25 60', '#e9b23a', 10).v(el(24, 62, 5), PIEL, { sombra: 2 });
    k.l('M64 48L78 54', '#e9b23a', 10).v(el(81, 54, 5), PIEL, { sombra: 2 });
    k.v(el(51, 30, 16, 15), PIEL, { sombra: 4 });
    k.v('M34 30Q36 38 44 35Q52 31 60 35Q67 38 68 29Q74 50 58 58Q52 64 45 58Q30 50 34 30Z', '#eee6d4', { sombra: 6 });
    k.f(el(54, 40, 4, 1.8), '#7a4030');
    cara(k, 48, 27);
    k.v('M24 28Q30 22 34 18Q36 4 52 4Q68 4 70 18Q74 22 80 25Q52 16 24 28Z', '#e9b23a', { sombra: 4 });
    farol(k, 84, 56, f, 1.15);
  },
  arponera(k, f) {
    // Arpón larguísimo en diagonal, pañuelo rojo y trenza.
    k.t('M92 4L22 92', TINTA, 7).t('M92 4L22 92', MADERA, 3.6);
    k.l('M44 72L38 89H45', '#3b2f3f', 7).l('M55 72L62 89H69', '#3b2f3f', 7);
    k.v('M36 44Q50 37 63 44L62 62L68 78Q50 84 32 78L38 62Z', '#2f7f8c', { sombra: 6 }).t('M37 61Q50 65 63 61', '#e8d6a8', 4);
    farol(k, 34, 62, f, 0.8);
    k.l('M38 48Q30 58 44 63', '#2f7f8c', 7).v(el(46, 63, 4.4), PIEL, { sombra: 2 });
    k.l('M61 48Q74 48 68 36', '#2f7f8c', 7).v(el(68, 34, 4.4), PIEL, { sombra: 2 });
    k.l('M36 26Q20 32 24 48', '#5a2d1c', 7).f(el(24, 50, 3.4), '#d8483a');
    k.v(el(50, 27, 14, 14), PIEL, { sombra: 4 });
    k.v('M35 26Q32 8 50 8Q68 9 65 22Q50 14 35 26Z', '#d8483a', { sombra: 4 }).v('M36 22L22 16L28 28Z', '#d8483a', { sombra: 2 });
    cara(k, 50, 27, 8);
    k.t('M52 35Q56 36 58 34', '#7a4030', 2);
    k.v('M99 -5L95 16L89 11L77 12Z', HIERRO, { sombra: 3 }).t('M84 12L78 22L88 18', TINTA, 5).t('M84 12L78 22L88 18', HIERRO, 2.4);
  },
  buzo(k, f) {
    // Esfera de latón enorme sobre un cuerpo ancho.
    k.v(rec(20, 80, 26, 11, 4), '#5f6a74', { sombra: 3 }).v(rec(54, 80, 26, 11, 4), '#5f6a74', { sombra: 3 });
    k.v('M26 52Q50 44 74 52L78 82H22Z', '#9c7f58', { sombra: 8 }).t('M50 60V80', '#5e4a30', 2.4);
    k.l('M26 56Q12 60 14 70', '#9c7f58', 13).v(el(14, 73, 7), LATON, { sombra: 3 });
    k.t('M12 88L18 48', TINTA, 9).t('M12 88L18 48', HIERRO, 5).v('M8 48Q8 34 20 34L18 42L24 43L28 36Q32 48 20 52Z', HIERRO, { sombra: 3 });
    k.l('M74 56Q88 58 86 66', '#9c7f58', 13);
    farol(k, 87, 66, f, 0.95);
    k.v('M22 56Q24 44 50 44Q76 44 78 56Q50 66 22 56Z', LATON, { sombra: 4 });
    k.v(el(50, 27, 28, 26), LATON, { sombra: 9 }).v(el(21, 28, 6, 9), LATON, { sombra: 3 }).v(rec(43, -4, 14, 8, 3), LATON, { sombra: 2 });
    k.f(el(55, 28, 18, 17), TINTA).v(el(55, 28, 15, 14), '#1c4a5c', { sombra: 0, luz: 0 }).f(el(49, 23, 5, 7, 30), 'rgba(190,235,250,.7)');
    k.f(el(56, 30, 2.4, 3), '#ffe9c0').f(el(64, 30, 2.4, 3), '#ffe9c0');
    k.t('M55 11V17M55 39V45M37 28H43M67 28H73', '#7a5418', 3);
    for (const x of [32, 44, 56, 68]) k.f(el(x, 55, 2), '#fff0c4');
  },
  pirotecnica(k, f) {
    // Melena encrespada, gafas, delantal y mechero con llama viva.
    k.l('M43 74V89H49', '#4a3a34', 8).l('M58 74V89H64', '#4a3a34', 8);
    k.v(puntas(49, 25, 29, 20, 11, -100), '#e8622c', { sombra: 7 });
    k.v('M35 44Q50 37 65 44L70 78Q50 84 30 78Z', '#7d3b34', { sombra: 6 });
    k.v('M39 46H61L65 80Q50 84 35 80Z', '#c99a5c', { sombra: 5 }).t('M41 62H59', '#6e4a22', 2.4);
    k.l('M37 48Q22 54 24 64', '#7d3b34', 8).v(el(24, 66, 5), '#4a3a34', { sombra: 2 });
    farol(k, 23, 67, f, 0.9);
    k.l('M63 48Q76 52 82 42', '#7d3b34', 8).v(el(83, 40, 5), '#4a3a34', { sombra: 2 });
    k.brillo(85, 16, 22, '#ff9a3a', 0.8).v(rec(80, 24, 10, 15, 2), LATON, { sombra: 3 }).llama(85, 25, 24);
    k.v(el(50, 29, 14, 13), PIEL, { sombra: 4 });
    k.v('M34 22Q50 14 66 22L65 27Q50 20 35 27Z', '#4a3a34', { sombra: 0, luz: 0 });
    k.v(el(44, 21, 6.4), '#7fe0d0', { sombra: 2 }).v(el(57, 21, 6.4), '#7fe0d0', { sombra: 2 });
    cara(k, 47, 32, 8);
    k.t('M47 38Q52 42 57 37', '#7a2f20', 2.2);
    for (const [x, y] of [[42, 52], [48, 55], [54, 55]] as const) k.v(rec(x - 2.4, y, 5, 8, 1), '#d8483a', { sombra: 1, luz: 1, raya: false });
  },
  contrabandista(k, f) {
    // Capa triangular, tricornio ancho y embozo; solo se ven los ojos.
    k.l('M44 78L42 89H49', '#1c2233', 7).l('M56 78L58 89H65', '#1c2233', 7);
    k.v('M50 24Q66 30 72 52L84 82Q70 78 62 85L50 80L38 85Q30 78 14 84L28 52Q34 30 50 24Z', '#4a4270', { sombra: 9 });
    k.v('M50 44L58 80L50 78L42 80Z', '#262b44', { sombra: 0, luz: 0 }).f(el(50, 47, 3.4), LATON);
    k.l('M66 54L82 60', '#4a4270', 8).v(el(84, 60, 4.6), PIEL, { sombra: 2 });
    k.v('M83 57L89 28L95 34L90 59Z', '#dce5ea', { sombra: 3 }).t('M80 57L94 61', TINTA, 6).t('M80 57L94 61', LATON, 2.8);
    farol(k, 24, 60, f, 0.72);
    k.v(el(51, 27, 14, 13), PIEL, { sombra: 0 });
    k.v('M34 30Q52 36 67 29Q68 46 51 48Q36 46 34 30Z', '#a8324a', { sombra: 4 });
    cara(k, 47, 26, 10);
    k.v('M14 22Q22 8 38 12Q50 -4 64 11Q80 6 88 19Q68 16 52 23Q34 16 14 22Z', '#262b44', { sombra: 4 }).t('M17 20Q34 14 52 21Q68 14 85 17', LATON, 2.2);
    k.t('M66 10Q78 -4 86 2', TINTA, 6).t('M66 10Q78 -4 86 2', '#d8483a', 3);
  },
  medium(k, f) {
    // Vestido de campana, velo largo con tocado de luna y campanilla.
    k.v('M50 40Q64 44 66 58Q74 76 84 90H16Q26 76 34 58Q36 44 50 40Z', '#3c6e78', { sombra: 9 });
    k.t('M24 84Q50 92 76 84M42 60Q38 74 34 84M58 60Q62 74 66 84', '#1f414c', 2.4);
    k.v('M30 24Q22 48 20 70Q30 66 36 50ZM70 24Q78 48 80 70Q70 66 64 50Z', '#bfe6de', { sombra: 5 });
    k.l('M38 50Q24 54 18 34', '#3c6e78', 7);
    k.v('M17 33Q26 35 26 46Q28 52 33 55H1Q6 52 8 46Q8 35 17 33Z', LATON, { sombra: 4 }).v(el(17, 58, 4), HIERRO, { sombra: 1, luz: 1, raya: false }).t('M8 48H26', '#7a5418', 2.4);
    k.v(el(17, 30, 5), PIEL, { sombra: 2 });
    k.l('M62 50Q76 52 80 46', '#3c6e78', 7).v(el(82, 44, 4.4), PIEL, { sombra: 2 });
    farol(k, 83, 45, f, 0.95);
    k.v('M50 12Q70 14 68 34L62 46H38L32 34Q30 14 50 12Z', '#bfe6de', { sombra: 5 });
    k.v(el(51, 31, 12, 13), PIEL, { sombra: 4 }).v('M39 28Q42 18 52 19Q62 19 63 28Q51 22 39 28Z', '#20222e', { sombra: 0, luz: 0 });
    k.t('M44 32Q47 35 50 32M54 32Q57 35 60 32', TINTA, 2.4).t('M49 39H55', '#7a2f40', 2.2);
    k.v('M37 10A15 13 0 0 0 65 10A17 9 0 0 1 37 10Z', '#f3e7b8', { sombra: 2 }).f(el(51, 8, 3), '#f3e7b8');
    k.f(el(51, 48, 3), '#c23b4e');
  },
};

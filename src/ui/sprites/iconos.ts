// Iconos de habilidades y objetos. `c` es el color de acento (rareza o clase).
import { DIBUJOS_HABILIDAD } from './iconosHabilidad.ts';
import { DIBUJOS_OBJETO } from './iconosObjeto.ts';
import { claro, el, mezcla, oscuro, poli, puntas, rec, TINTA, type Kit } from './kit.ts';

type Icono = (k: Kit, c: string) => void;
const H = '#c3ced6'; // hierro
const M = '#94623a'; // madera
const O = '#dba53f'; // latón
const P = '#efe0bb'; // papel y hueso
const R = '#d1483c'; // rojo
const V = '#a9dce4'; // vidrio

const mango = (k: Kit, d: string, w = 6, c = M) => k.l(d, c, w);
const lineas = (k: Kit, d: string, c: string, w: number) => k.t(d, TINTA, w + 5).t(d, c, w);
const frasco = (k: Kit, c: string) => {
  k.v('M40 20H60V38Q82 48 82 68Q82 90 50 90Q18 90 18 68Q18 48 40 38Z', V, { sombra: 0 });
  k.f('M23 64Q50 56 77 64Q80 86 50 86Q20 86 23 64Z', c).f('M23 64Q50 56 77 64Q50 72 23 64Z', claro(c)).v(rec(38, 10, 24, 13, 3), M, { sombra: 3 }).t('M30 60Q32 50 40 46', '#fff', 4);
};
const vial = (k: Kit, c: string) => {
  k.v('M36 22H64V74Q64 92 50 92Q36 92 36 74Z', V, { sombra: 0 }).f('M40 48Q50 44 60 48V74Q60 88 50 88Q40 88 40 74Z', c).f(el(50, 47.5, 10, 3), claro(c)).v(rec(33, 10, 34, 13, 3), M, { sombra: 3 }).t('M42 30V60', '#fff', 3);
};
const farolillo = (k: Kit, m: string, l: string) => {
  k.brillo(50, 56, 46, l, 0.6);
  lineas(k, 'M36 24Q50 -2 64 24', m, 4);
  k.v(rec(30, 36, 40, 42, 5), mezcla(l, '#fff6d8', 0.45), { sombra: 0, luz: 0 }).llama(50, 76, 34, mezcla(l, '#ff8a2a', 0.35));
  k.t('M40 38V76M60 38V76', TINTA, 3).v('M22 38Q30 20 50 20Q70 20 78 38Z', m).v(rec(24, 76, 52, 13, 4), m, { sombra: 4 });
};
const esfera = (k: Kit, x: number, y: number, r: number, c: string) => k.v(el(x, y, r), c, { sombra: r * 0.35 }).f(el(x - r * 0.35, y - r * 0.4, r * 0.24, r * 0.16, -35), '#ffffff');
const cara = (k: Kit, x: number, y: number, r: number) => k.f(el(x - r, y, r * 0.55, r * 0.7), TINTA).f(el(x + r, y, r * 0.55, r * 0.7), TINTA);

export const DIBUJOS: Record<string, Icono> = {
  // ───────── Habilidades ─────────
  aceite: (k, c) => k.v('M8 74Q6 58 26 60Q34 46 52 54Q74 46 78 60Q96 60 92 76Q84 92 50 90Q14 92 8 74Z', '#5b4a2a').f(el(34, 72, 10, 4), '#d9b560').f(el(62, 66, 6, 2.6), '#d9b560').v('M50 6Q66 26 66 36A16 16 0 0 1 34 36Q34 26 50 6Z', c),
  aceitera: (k, c) => k.v('M14 46H58V84Q36 92 14 84Z', c).v('M12 48Q36 18 60 48Z', c, { sombra: 4 }).l('M56 62Q74 58 88 26', O, 7).l('M16 52Q0 60 14 76', O, 5).v(el(36, 28, 5), O).f('M90 30Q98 42 92 48Q84 46 90 30Z', '#ffd35a'),
  aliento: (k, c) => { for (const [y, w] of [[30, 80], [52, 92], [74, 70]] as const) lineas(k, `M10 ${y}H${w - 16}Q${w} ${y} ${w} ${y - 11}Q${w - 6} ${y - 21} ${w - 16} ${y - 11}`, c, 5); },
  ancla: (k, c) => { lineas(k, 'M50 26V86M32 36H68M12 60Q16 88 50 88Q84 88 88 60', c, 8); k.t(el(50, 16, 9), TINTA, 10).t(el(50, 16, 9), c, 5).v(poli(4, 68, 12, 50, 24, 64), c, { sombra: 3 }).v(poli(96, 68, 88, 50, 76, 64), c, { sombra: 3 }); },
  anclaje: (k, c) => { k.f(el(50, 80, 44, 13), 'rgba(255,210,110,.4)').t(el(50, 80, 40, 11), c, 3); farolillo(k, O, c); k.v(poli(42, 86, 58, 86, 50, 100), H, { sombra: 3 }); },
  andanada: (k, c) => { for (const g of [-0.5, 0, 0.5]) k.con((x) => { x.translate(50, 96); x.rotate(g); mango(k, 'M0 -8V-62', 4); k.v(poli(-10, -58, 0, -90, 10, -58, 0, -64), c, { sombra: 3 }); }); },
  bengala: (k, c) => { k.l('M24 90L56 46', R, 13).t('M32 70L42 78M40 58L50 66', '#fff', 3).brillo(66, 30, 34, c, 0.9).v(puntas(66, 30, 28, 11, 8), c, { sombra: 0 }).f(puntas(66, 30, 16, 7, 8, -70), '#fffbe0'); },
  bomba: (k, c) => { lineas(k, 'M62 30Q68 12 82 20', P, 4); k.v(el(44, 60, 32), '#3b4658', { sombra: 9 }).v(poli(54, 24, 74, 36, 68, 46, 50, 34), H, { sombra: 3 }).f(el(32, 46, 8, 5, -40), '#cfe0ec').v(puntas(85, 20, 14, 6, 7), c, { sombra: 0 }); },
  bombona: (k, c) => k.v(rec(28, 26, 44, 64, 16), c).v(rec(42, 10, 16, 16, 3), O).l('M32 14H68', O, 6).f(rec(28, 48, 44, 12), P).t('M28 48H72M28 60H72', TINTA, 2.6),
  brasa: (k, c) => { k.brillo(50, 60, 46, '#ff7a22', 0.7).v(poli(8, 78, 24, 54, 46, 60, 50, 86, 20, 90), '#4a3030').v(poli(50, 86, 54, 58, 78, 52, 94, 76, 82, 90), '#4a3030').v(poli(30, 58, 48, 34, 70, 46, 66, 66, 40, 70), '#6a2f28').t('M18 76L32 66L40 80M62 78L72 64L84 78M42 56L54 46L60 60', '#ffb03a', 4); k.f(el(34, 24, 4), c).f(el(62, 20, 5), c).f(el(50, 10, 3), c); },
  brazo: (k, c) => k.l('M14 84L52 84Q86 82 78 52L66 24', '#d99a74', 21).v(el(60, 20, 14, 12), '#d99a74').t('M52 20V28M60 22V30M68 20V27', TINTA, 2.6).l('M14 84H22', c, 24).t('M46 66Q58 56 68 66', oscuro('#d99a74'), 3),
  brujula: (k, c) => { k.v(el(50, 52, 40), O, { sombra: 7 }).v(el(50, 52, 30), P, { sombra: 0, luz: 0 }).t('M50 26V32M50 72V78M24 52H30M70 52H76', TINTA, 4).v(poli(50, 28, 58, 52, 42, 52), c, { sombra: 0, luz: 0 }).v(poli(50, 76, 58, 52, 42, 52), '#4a5a6c', { sombra: 0, luz: 0 }).f(el(50, 52, 4), TINTA).v(rec(44, 3, 12, 10, 3), O, { sombra: 2 }); },
  calavera: (k, c) => k.v('M50 8C92 8 92 56 74 66V86H26V66C8 56 8 8 50 8Z', P, { sombra: 8 }).f(el(35, 44, 10, 12), TINTA).f(el(65, 44, 10, 12), TINTA).f(el(36, 46, 4), c).f(el(66, 46, 4), c).f(poli(50, 54, 57, 66, 43, 66), TINTA).t('M38 74V86M50 74V86M62 74V86', TINTA, 4),
  cambio: (k, c) => { lineas(k, 'M16 44Q22 18 54 20L72 24', c, 9); lineas(k, 'M84 56Q78 82 46 80L28 76', claro(c, 0.6), 9); k.v(poli(64, 6, 94, 28, 64, 42), c, { sombra: 4 }).v(poli(36, 94, 6, 72, 36, 58), claro(c, 0.6), { sombra: 4 }); },
  campana: (k, c) => { k.v('M50 12Q74 14 74 44Q76 62 90 72H10Q24 62 26 44Q26 14 50 12Z', O, { sombra: 8 }).v(rec(6, 68, 88, 10, 4), O, { sombra: 3 }).v(el(50, 85, 8), '#5a6472', { sombra: 3 }).v(rec(44, 3, 12, 11, 3), H, { sombra: 2 }).t('M27 54H73', c, 5); lineas(k, 'M6 30Q0 40 4 52M94 30Q100 40 96 52', c, 3); },
  catalejo: (k, c) => k.l('M14 80L34 64', O, 13).l('M34 64L58 44', c, 18).l('M60 42L80 26', O, 23).v(el(84, 23, 8, 14, 40), V, { sombra: 0 }),
  chispa: (k, c) => k.brillo(50, 50, 48, c, 0.6).v(puntas(50, 50, 46, 13, 8), c, { sombra: 0 }).f(puntas(50, 50, 27, 9, 8, -67), '#fff6d0').f(el(16, 18, 4), c).f(el(86, 82, 4), c),
  clavo: (k, c) => k.v(poli(42, 24, 58, 24, 53, 82, 50, 92, 47, 82), H, { sombra: 5 }).v(rec(28, 10, 44, 15, 5), c, { sombra: 5 }).t('M14 84L30 78M86 84L70 78M20 96L36 86M80 96L64 86', c, 4),
  cofre: (k, c) => k.v('M10 46Q10 18 34 18H66Q90 18 90 46Z', M).v(rec(10, 46, 80, 40, 3), M).t('M26 20V84M74 20V84M10 46H90', TINTA, 9).t('M26 20V84M74 20V84M10 46H90', O, 5).v(rec(40, 38, 20, 22, 3), c, { sombra: 4 }).f(el(50, 47, 3), TINTA).t('M50 48V55', TINTA, 3),
  corazon: (k, c) => k.v('M50 90C-4 54 8 12 34 14Q46 15 50 28Q54 15 66 14C92 12 104 54 50 90Z', c, { sombra: 9 }).f(el(29, 33, 8, 5, -40), '#fff'),
  coro: (k, c) => { for (const [x, y, e] of [[24, 60, 0.8], [76, 60, 0.8], [50, 52, 1.05]] as const) k.con((g) => { g.translate(x, y); g.scale(e, e); k.v('M-20 36C-20 -10 -16 -34 0 -34C16 -34 20 -10 20 36L10 28L0 36L-10 28Z', c, { sombra: 6 }); cara(k, 0, -12, 7); k.f(el(0, 3, 6, 9), TINTA); }); },
  corriente: (k, c) => { for (const y of [24, 48, 72]) lineas(k, `M8 ${y}Q22 ${y - 14} 36 ${y}T64 ${y}L74 ${y - 3}`, y === 48 ? claro(c, 0.6) : c, 7); k.v(poli(70, 32, 97, 47, 70, 62), claro(c, 0.6), { sombra: 3 }); },
  cuchara: (k, c) => k.l('M22 88L58 46', H, 8).v(el(68, 32, 24, 17, -50), H, { sombra: 7 }).f(el(68, 32, 15, 9, -50), c),
  cuchillos: (k, c) => { for (const g of [-0.75, 0, 0.75]) k.con((x) => { x.translate(50, 92); x.rotate(g); k.v(poli(-7, -30, 0, -86, 7, -30), H, { sombra: 3 }); mango(k, 'M0 -8V-26', 8, c); k.t('M-9 -29H9', TINTA, 5); }); },
  culata: (k, c) => { k.v('M8 60L20 34L56 28L92 14L96 26L62 42L44 56L34 84L10 86Z', M, { sombra: 7 }).t('M58 34L94 20', H, 6); lineas(k, 'M72 56L88 48M74 68L92 70M66 78L76 92', c, 4); },
  delantal: (k, c) => { lineas(k, 'M36 22Q50 -2 64 22', M, 4); lineas(k, 'M26 48L6 42M74 48L94 42', M, 4); k.v('M34 20H66Q66 40 78 46L82 88Q50 96 18 88L22 46Q34 40 34 20Z', c, { sombra: 8 }).v(rec(34, 58, 32, 20, 3), oscuro(c, 0.2), { sombra: 3 }); },
  destello: (k, c) => k.brillo(50, 50, 50, c, 0.8).v(puntas(50, 50, 48, 12, 4), c, { sombra: 0 }).v(puntas(50, 50, 27, 11, 4, -45), claro(c, 0.6), { sombra: 0 }).f(el(50, 50, 9), '#ffffff'),
  diana: (k, c) => k.v(el(48, 54, 38), c, { sombra: 6 }).f(el(48, 54, 27), P).f(el(48, 54, 17), c).f(el(48, 54, 7), P).l('M50 52L84 16', M, 4).v(poli(80, 20, 82, 4, 90, 8, 96, 16, 84, 20), H, { sombra: 2 }),
  drenar: (k, c) => { k.v('M50 92C14 66 20 40 36 40Q46 41 50 50Q54 41 64 40C80 40 86 66 50 92Z', R, { sombra: 6 }); for (const d of ['M36 46Q20 30 34 8', 'M50 48Q42 28 52 6', 'M64 46Q80 32 68 8']) lineas(k, d, c, 4); for (const [x, y] of [[34, 8], [52, 6], [68, 8]] as const) k.v(el(x, y, 6), c, { sombra: 2, luz: 2, raya: false }); },
  embate: (k, c) => { lineas(k, 'M6 34H32M2 52H28M6 70H32', c, 5); k.v('M36 26Q66 14 84 34L96 52L84 70Q66 88 36 78Q46 52 36 26Z', O, { sombra: 8 }).f(el(66, 48, 12), TINTA).f(el(66, 48, 8.5), V); },
  escafandra: (k, c) => k.v('M12 72Q16 60 50 60Q84 60 88 72V90H12Z', c, { sombra: 6 }).v(el(50, 40, 34, 32), O, { sombra: 9 }).v(el(17, 42, 7, 10), O, { sombra: 3 }).v(el(83, 42, 7, 10), O, { sombra: 3 }).f(el(50, 41, 21), TINTA).v(el(50, 41, 17), '#1c5a70', { sombra: 0, luz: 0 }).f(el(43, 34, 5, 8, 30), '#d8f4fa'),
  escudo: (k, c) => k.v('M50 6Q70 18 90 16Q92 70 50 94Q8 70 10 16Q30 18 50 6Z', c, { sombra: 8 }).t('M50 22V78M28 42H72', P, 8),
  espanto: (k, c) => { k.brillo(50, 50, 50, c, 0.5).v('M50 6C88 6 88 46 78 64L84 94L66 82L50 94L34 82L16 94L22 64C12 46 12 6 50 6Z', c, { sombra: 8 }); k.f(poli(24, 30, 46, 42, 30, 50), TINTA).f(poli(76, 30, 54, 42, 70, 50), TINTA).f(el(50, 66, 11, 14), TINTA).dientes(41, 57, 59, 57, 3, 6); },
  espejo: (k, c) => k.l('M50 66V92', O, 10).v(el(50, 38, 32, 34), O, { sombra: 6 }).v(el(50, 38, 23, 25), c, { sombra: 0, luz: 0 }).f(poli(36, 52, 58, 14, 68, 24, 46, 60), '#ffffff'),
  fantasma: (k, c) => { k.brillo(50, 50, 48, c, 0.5).v('M18 90C18 40 20 8 50 8C80 8 82 40 82 90L71 80L60 92L50 80L40 92L29 80Z', c, { sombra: 8 }); cara(k, 52, 38, 11); k.f(el(52, 58, 6, 8), TINTA); },
  fuelle: (k, c) => { k.l('M34 58L12 80', O, 8).v('M32 46Q38 20 74 8Q80 12 92 28Q80 62 50 66Z', c, { sombra: 7 }).t('M44 38L58 58M56 26L72 50M68 16L84 38', TINTA, 3).l('M80 16L92 4', M, 7); k.f(el(16, 92, 5), '#ff9a2a').f(el(6, 84, 3), '#ff9a2a'); },
  furia: (k, c) => { k.v(puntas(50, 50, 48, 33, 12), c, { sombra: 0 }).v(el(50, 52, 29), mezcla(c, R, 0.6), { sombra: 7 }); k.t('M28 38L44 47M72 38L56 47', TINTA, 6).f(el(38, 53, 5), '#fff2c0').f(el(62, 53, 5), '#fff2c0').f(rec(36, 63, 28, 11, 3), TINTA).dientes(38, 63.5, 62, 63.5, 4, 6); },
  garfio: (k, c) => { lineas(k, 'M70 22V58Q70 84 46 84Q22 84 22 58', H, 9); k.v(poli(8, 64, 20, 34, 38, 60, 24, 58), H, { sombra: 3 }).t(el(70, 14, 7), TINTA, 11).t(el(70, 14, 7), H, 5).l('M70 32V46', c, 13); lineas(k, 'M70 7Q88 -2 97 14', P, 3); },
  gota: (k, c) => k.v('M50 4Q82 46 82 62A32 32 0 0 1 18 62Q18 46 50 4Z', c, { sombra: 10 }).f(el(36, 58, 6, 12, 15), '#ffffff'),
  grito: (k, c) => { k.v('M10 34Q24 10 46 18Q58 26 54 40L42 48L56 58Q50 82 28 78L12 90Z', '#d99a74', { sombra: 6 }).f(el(36, 34, 4), TINTA).f('M54 40L42 48L56 58Z', '#5a1420'); lineas(k, 'M66 34Q74 48 66 62M78 24Q92 48 78 72', c, 6); },
  haz: (k, c) => k.f(poli(28, 40, 98, 8, 98, 60, 28, 52), claro(c, 0.3)).f(poli(28, 43, 98, 24, 98, 42, 28, 49), '#fffbe0').v(poli(12, 92, 17, 58, 37, 58, 42, 92), P).f(poli(15, 72, 39, 72, 40, 82, 14, 82), R).v(rec(14, 34, 26, 24, 3), c, { sombra: 0 }).v(poli(10, 36, 27, 16, 44, 36), R, { sombra: 3 }),
  hoz: (k, c) => { mango(k, 'M30 94L48 58', 9); k.v('M42 62Q4 34 44 6Q34 34 58 46Q80 54 94 34Q90 74 58 68Q50 66 42 62Z', c, { sombra: 6 }); },
  humo: (k, c) => { const g = mezcla(c, '#b4bec8', 0.6); k.v('M20 90Q2 88 6 70Q8 58 22 58Q16 36 38 32Q38 10 58 12Q78 14 74 34Q94 38 86 58Q98 64 94 78Q90 92 76 90Z', g, { sombra: 11 }); lineas(k, 'M30 74Q30 60 44 62Q54 66 46 74M52 46Q50 32 62 32Q72 36 64 44M66 74Q66 62 78 66', '#f2f7fa', 3); },
  lanza: (k, c) => { k.v(el(66, 34, 13, 20, 45), oscuro(c, 0.2), { sombra: 4 }).v(el(38, 62, 13, 20, 45), oscuro(c, 0.2), { sombra: 4 }); mango(k, 'M8 92L76 24', 6); k.v(poli(66, 20, 97, 3, 80, 34), H, { sombra: 4 }); },
  llama: (k, c) => k.brillo(50, 56, 50, c, 0.5).llama(50, 92, 84, c),
  luna: (k, c) => k.v('M62 6A46 46 0 1 0 92 66A38 38 0 0 1 62 6Z', c, { sombra: 8 }).f(puntas(76, 28, 12, 3, 4), '#fff6d0').f(puntas(92, 46, 6, 2, 4), '#fff6d0'),
  mano: (k, c) => { k.brillo(50, 50, 48, '#ff8a2a', 0.5); for (const d of ['M34 54L26 22', 'M46 50L44 12', 'M58 50L62 14', 'M68 56L78 26']) k.l(d, '#d99a74', 10); k.l('M34 72L14 54', '#d99a74', 10).v('M28 52Q50 42 74 54L68 90H38Z', '#d99a74', { sombra: 7 }).llama(51, 84, 28, c); },
  mecha: (k, c) => { lineas(k, 'M10 88Q40 92 38 68Q34 46 54 48Q72 48 70 32', P, 8); k.t('M16 92L22 84M36 84L44 78M32 62L42 58M46 44L52 52', M, 3).llama(70, 34, 32, c); },
  moneda: (k, c) => k.v(el(50, 50, 40), c, { sombra: 7 }).t(el(50, 50, 30), oscuro(c, 0.4), 4).v(poli(44, 70, 47, 40, 43, 34, 50, 24, 57, 34, 53, 40, 56, 70), P, { sombra: 0 }).t('M38 70H62', TINTA, 4),
  ojo: (k, c) => { k.v('M4 50Q50 6 96 50Q50 94 4 50Z', P, { sombra: 6 }).v(el(50, 50, 21), c, { sombra: 5 }).f(el(50, 50, 10), TINTA).f(el(43, 42, 5), '#fff'); lineas(k, 'M18 22L26 32M50 8V20M82 22L74 32', c, 3); },
  ola: (k, c) => { k.v('M4 90V66C10 26 48 4 80 20C96 30 94 50 80 52C82 38 66 34 58 46C50 62 70 78 96 74V90Z', c, { sombra: 8 }); k.t('M22 72Q26 40 54 28', '#ffffff', 5).f(el(88, 14, 4), claro(c, 0.7)).f(el(94, 28, 3), claro(c, 0.7)); },
  pies: (k, c) => { const p = (x: number, y: number, g: number) => k.con((z) => { z.translate(x, y); z.rotate(g); k.v('M-12 -20Q0 -32 12 -20Q16 0 8 8Q12 24 2 28Q-10 28 -9 10Q-16 0 -12 -20Z', c, { sombra: 5 }); }); p(30, 64, -0.15); p(70, 36, 0.2); lineas(k, 'M20 34V18M34 32V14M84 84V72M70 86V74', claro(c, 0.6), 3); },
  placa: (k, c) => { k.v('M20 10H80L90 24V68L50 94L10 68V24Z', c, { sombra: 8 }).t('M50 12V90M14 46H86', oscuro(c, 0.6), 4); for (const [x, y] of [[26, 24], [74, 24], [26, 62], [74, 62]] as const) k.f(el(x, y, 5.5), TINTA).f(el(x, y, 3.6), P); },
  puas: (k, c) => k.v(puntas(50, 54, 48, 22, 11), H, { sombra: 5 }).v(el(50, 54, 21), c, { sombra: 6 }),
  puerta: (k, c) => { k.brillo(50, 50, 50, c, 0.5).v('M16 92V42Q16 6 50 6Q84 6 84 42V92Z', '#5a6472', { sombra: 6 }).v('M28 92V44Q28 18 50 18Q72 18 72 44V92Z', c, { sombra: 0, luz: 0 }); k.f('M38 92Q36 48 50 42Q64 48 62 92Z', '#fffbe0'); },
  punal: (k, c) => { k.v(poli(38, 54, 78, 4, 92, 4, 92, 20, 48, 64), H, { sombra: 5 }).t('M46 56L88 8', '#ffffff', 3); mango(k, 'M36 66L14 90', 11, c); k.l('M28 48L54 74', O, 8); },
  rayo: (k, c) => k.brillo(50, 50, 48, c, 0.6).v(poli(58, 2, 18, 54, 44, 56, 34, 98, 82, 40, 54, 40, 74, 2), c, { sombra: 6 }),
  red: (k, c) => { k.con((x) => { x.clip(new Path2D('M8 26Q50 6 92 26Q86 76 50 92Q14 76 8 26Z')); let d = ''; for (let i = -100; i < 120; i += 17) d += `M${i} 0L${i + 100} 100M${i + 100} 0L${i} 100`; k.t(d, TINTA, 8).t(d, P, 3.6); }); lineas(k, 'M8 26Q50 6 92 26Q86 76 50 92Q14 76 8 26Z', P, 4); for (const [x, y] of [[8, 26], [92, 26], [50, 92], [50, 16]] as const) k.v(el(x, y, 7), c, { sombra: 3 }); },
  relevo: (k, c) => { k.v('M50 88C14 64 20 34 36 34Q46 35 50 46Q54 35 64 34C80 34 86 64 50 88Z', c, { sombra: 6 }); lineas(k, 'M10 50A41 41 0 0 1 78 20', P, 6); k.v(poli(68, 6, 92, 26, 66, 34), P, { sombra: 3 }); },
  reloj: (k, c) => k.v(rec(18, 6, 64, 12, 4), O).v(rec(18, 82, 64, 12, 4), O).v('M26 18H74Q74 40 56 50Q74 60 74 82H26Q26 60 44 50Q26 40 26 18Z', V, { sombra: 0 }).f('M34 32H66Q62 42 50 48Q38 42 34 32Z', c).f('M30 80Q34 66 50 62Q66 66 70 80Z', c).t('M50 48V64', c, 3),
  rodar: (k, c) => { lineas(k, 'M14 58A37 37 0 1 1 60 86', c, 7); k.v(poli(66, 72, 66, 98, 42, 86), c, { sombra: 3 }).v('M32 52Q34 32 52 32Q70 36 68 54Q64 68 48 66Q34 66 32 52Z', c, { sombra: 6 }).v(el(58, 42, 9), '#e0a682', { sombra: 3 }).l('M44 62L58 60L56 52', oscuro(c, 0.3), 6); },
  sal: (k, c) => { k.v('M24 40Q14 88 24 92H76Q86 88 76 40Q50 30 24 40Z', P, { sombra: 8 }).v('M28 24Q50 34 72 24L76 42Q50 52 24 42Z', P, { sombra: 3 }).t('M26 38Q50 48 74 38', M, 6); k.f(poli(50, 56, 62, 66, 58, 80, 42, 80, 38, 66), c); for (const [x, y] of [[36, 12], [52, 6], [66, 13]] as const) k.v(rec(x - 4, y - 4, 8, 8), '#ffffff', { sombra: 0 }); },
  salto: (k, c) => { k.f(el(50, 88, 34, 7), 'rgba(0,0,0,.4)'); k.l('M46 44L30 62L36 78', c, 9).l('M50 46L70 54L66 72', c, 9).l('M48 30L50 48', c, 14).l('M46 30L26 22', c, 8).l('M54 30L74 18', c, 8).v(el(54, 14, 10), '#e0a682', { sombra: 3 }); lineas(k, 'M14 66V88M88 60V84M50 72V90', claro(c, 0.65), 3); },
  sombra: (k, c) => { k.v('M50 4Q74 8 70 34Q92 50 84 94L68 84L50 94L32 84L16 94Q8 50 30 34Q26 8 50 4Z', '#2a2f4a', { sombra: 7 }); k.f('M34 28L48 33L38 38Z', c).f('M66 28L52 33L62 38Z', c); lineas(k, 'M4 60H16M0 74H12M84 60H98M88 74H100', c, 3); },
  susurro: (k, c) => { k.v('M10 50Q24 18 42 30Q48 34 54 30Q74 18 90 50Q70 82 50 80Q30 82 10 50Z', R, { sombra: 7 }).f('M16 50Q34 44 50 48Q66 44 84 50Q50 62 16 50Z', '#3a0d18'); lineas(k, 'M50 92V22', '#e0a682', 13); k.v(el(50, 18, 6.5, 8), '#e0a682', { sombra: 2 }).f(el(50, 14, 3.4, 3), P); lineas(k, 'M12 22Q4 14 12 6M88 22Q96 14 88 6', c, 3); },
  tajo: (k, c) => { k.v('M4 66Q40 2 97 24Q56 26 40 58Q28 82 4 66Z', c, { sombra: 0 }).f('M12 62Q42 16 80 25Q48 32 34 56Q24 72 12 62Z', '#ffffff'); mango(k, 'M58 92L70 74', 9); k.v(poli(62, 70, 90, 36, 82, 80), H, { sombra: 4 }); },
  tonel: (k, c) => k.v('M22 12H78Q94 50 78 88H22Q6 50 22 12Z', M, { sombra: 8 }).t('M38 12Q32 50 38 88M62 12Q68 50 62 88', oscuro(M, 0.6), 3).t('M18 28H82M18 72H82', TINTA, 11).t('M18 28H82M18 72H82', c, 6.4).v(el(50, 50, 7), P, { sombra: 2 }),
  traca: (k, c) => { lineas(k, 'M14 10Q44 24 86 18', P, 4); for (const [x, y, l] of [[24, 22, R], [44, 28, c], [64, 28, R]] as const) k.v(rec(x - 8, y, 16, 36, 3), l, { sombra: 4 }).f(rec(x - 8, y + 9, 16, 5), P); k.brillo(70, 74, 30, c, 0.7).v(puntas(68, 74, 27, 11, 9), c, { sombra: 0 }).f(puntas(68, 74, 14, 6, 9), '#fffbe0'); },
  tuerca: (k, c) => k.con((x) => { x.rotate(0.1); k.v('M50 6L88 28V70L50 92L12 70V28Z' + el(50, 49, 17), H, { sombra: 7 }).t(el(50, 49, 17), TINTA, 5).t(el(50, 49, 11), c, 3); }),
  velo: (k, c) => k.v('M8 8H46Q40 40 48 54Q36 70 44 94H12Q18 50 8 8Z', c, { sombra: 7 }).v('M92 8H60Q54 34 62 52Q50 70 60 94H88Q82 50 92 8Z', c, { sombra: 7 }).f('M52 10Q46 36 54 52Q44 74 52 92Q60 74 56 52Q50 32 52 10Z', '#fffbe0'),
  venda: (k, c) => k.v('M40 58L92 66V88L36 84Z', P, { sombra: 5 }).v(el(38, 50, 32, 34), P, { sombra: 8 }).t(el(38, 50, 21, 23), '#a89670', 3).t(el(38, 50, 11, 12), '#a89670', 3).v(rec(62, 66, 20, 20, 2), P, { sombra: 0, luz: 0 }).t('M72 69V83M65 76H79', c === P ? R : mezcla(c, R, 0.5), 6),
  vial,
  vinculo: (k, c) => { k.t(el(33, 50, 22, 15, -25), TINTA, 13).t(el(33, 50, 22, 15, -25), c, 7).t(el(67, 50, 22, 15, -25), TINTA, 13).t(el(67, 50, 22, 15, -25), claro(c, 0.65), 7).t('M44 62Q52 60 54 48', TINTA, 13).t('M42 63Q53 60 54 45', c, 7); },

  // ───────── Armas ─────────
  maza: (k, c) => { mango(k, 'M18 92L60 38', 9); k.con((x) => { x.translate(66, 28); x.rotate(0.65); k.v(rec(-26, -16, 52, 32, 5), H, { sombra: 7 }).f(rec(-6, -16, 12, 32), c); }); },
  arpon: (k, c) => { mango(k, 'M8 92L72 28', 6); k.v('M97 3L88 36L80 28L70 42L68 30L58 32L72 20L64 12Z', H, { sombra: 4 }).l('M34 66L46 54', c, 9); lineas(k, 'M14 86Q30 96 40 84Q44 72 56 78', P, 3); },
  llave: (k, c) => { k.l('M22 82L66 36', H, 13).v('M58 24Q62 6 82 6L74 22L82 30L96 22Q96 42 78 46Q62 46 58 24Z', H, { sombra: 5 }).v(el(20, 84, 13), H, { sombra: 4 }).f(el(20, 84, 5), TINTA).l('M36 68L50 53', c, 9); },
  mechero: (k, c) => k.v(rec(28, 46, 44, 46, 6), O, { sombra: 7 }).v(rec(32, 34, 36, 13, 2), H, { sombra: 3 }).t('M28 60H72', TINTA, 3).f(el(50, 76, 8), c).v(poli(72, 46, 92, 26, 97, 34, 80, 56), O, { sombra: 3 }).llama(50, 36, 34, c),
  navaja: (k, c) => k.v('M40 50L86 6Q96 22 82 38L52 64Z', H, { sombra: 5 }).l('M46 58L14 86', c, 15).f(el(46, 58, 4), O).f(el(18, 82, 3), O),
  campanilla: (k, c) => { mango(k, 'M50 40V10', 9); k.v('M50 34Q70 36 72 62Q74 74 84 80H16Q26 74 28 62Q30 36 50 34Z', c, { sombra: 7 }).v(el(50, 88, 7), H, { sombra: 2 }); lineas(k, 'M8 50Q2 60 6 70M92 50Q98 60 94 70', c, 3); },
  hacha: (k, c) => { mango(k, 'M26 94L62 16', 8); k.v('M50 18Q76 -4 92 20Q96 44 80 60Q76 42 46 44Z', H, { sombra: 6 }).t('M90 20Q94 42 81 57', '#ffffff', 3).l('M42 60L48 47', c, 10); },
  espada: (k, c) => { k.v('M32 62Q74 44 84 4Q98 40 46 76Z', H, { sombra: 5 }); mango(k, 'M34 70L14 90', 10); k.l('M22 56L48 82', O, 7).l('M26 60Q8 66 14 88', c, 5); },
  pistola: (k, c) => k.v('M6 28H84L94 36V46H54Q48 56 40 56L32 90H10L20 52L6 46Z', M, { sombra: 6 }).l('M38 32H92', H, 10).l('M28 26L20 14', H, 6).t('M46 56Q54 70 40 68', TINTA, 5).f(el(26, 42, 5), c),
  remo: (k, c) => { mango(k, 'M92 8L48 52', 7); k.v('M52 40Q60 48 60 52Q46 84 20 94Q6 92 6 80Q18 54 52 40Z', M, { sombra: 6 }).t('M20 66L36 82', TINTA, 9).t('M20 66L36 82', c, 5); },
  martillo: (k, c) => { mango(k, 'M22 94L54 40', 8); k.v('M28 20L74 44L66 60L20 36Z', H, { sombra: 5 }).v('M74 38L92 40L96 54L66 60Z', H, { sombra: 4 }).l('M40 28L34 42', c, 6); },
  latigo: (k, c) => { lineas(k, 'M30 78C70 90 96 60 74 44C54 32 40 60 62 62C94 60 88 10 40 12', c, 6); mango(k, 'M30 78L8 92', 11); },
  tridente: (k, c) => { mango(k, 'M12 94L56 42', 7); lineas(k, 'M40 26Q36 52 60 50Q82 56 80 30M54 44L78 14', H, 7); k.v(poli(34, 30, 40, 8, 50, 28), H, { sombra: 2 }).v(poli(70, 14, 92, 2, 86, 26), H, { sombra: 2 }).v(poli(72, 36, 94, 36, 88, 18), c, { sombra: 2 }); },
  estoque: (k, c) => { k.v(poli(34, 62, 94, 4, 40, 68), H, { sombra: 2 }); mango(k, 'M30 72L12 90', 8); k.v(el(34, 66, 13, 7, 45), c, { sombra: 4 }); },
  mazo: (k, c) => { k.t('M40 60L16 92', TINTA, 12).t('M40 60L16 92', M, 7); k.v(puntas(62, 36, 38, 24, 9), H, { sombra: 5 }).v(el(62, 36, 22), c, { sombra: 6 }); },
  ballesta: (k, c) => { mango(k, 'M14 88L74 28', 9); lineas(k, 'M40 14Q76 10 88 26Q92 60 84 64', c, 7); k.t('M40 14L50 52L84 64', P, 3).v(poli(74, 14, 97, 4, 86, 28), H, { sombra: 2 }); },
  guantes: (k, c) => { k.v('M22 90V52Q12 24 26 22Q34 6 46 14Q58 4 66 16Q82 16 78 40Q92 40 86 54L72 68V90Z', c, { sombra: 7 }).t('M34 26V42M46 20V40M58 22V40', oscuro(c, 0.6), 3).v(rec(18, 78, 58, 14, 3), H, { sombra: 4 }); },
  cadena: (k, c) => { for (const [i, x] of [16, 32, 48, 64, 80].entries()) k.con((g) => { g.translate(x, 100 - x); g.rotate(-0.78); k.t(el(0, 0, 13, i % 2 ? 4 : 8), TINTA, 10).t(el(0, 0, 13, i % 2 ? 4 : 8), i === 2 ? c : H, 5); }); },
  baston: (k, c) => { mango(k, 'M22 94L62 36', 7); k.brillo(70, 24, 28, c, 0.7).v(puntas(70, 24, 23, 14, 7), c, { sombra: 5 }).f(el(70, 24, 6), '#fffbe0'); },

  // ───────── Abrigos ─────────
  chubasquero: (k, c) => k.v('M32 14Q50 2 68 14L94 40L82 56L74 48L80 92H20L26 48L18 56L6 40Z', c, { sombra: 8 }).v('M32 14Q50 26 68 14L62 30Q50 38 38 30Z', oscuro(c, 0.25), { sombra: 0 }).t('M50 34V90', TINTA, 3).f(el(57, 46, 3), P).f(el(57, 60, 3), P).f(el(57, 74, 3), P),
  chaleco: (k, c) => k.v('M26 10L40 14L50 34L60 14L74 10L82 40V90H18V40Z', c, { sombra: 8 }).t('M50 34V88', TINTA, 4).t('M18 54H46M54 54H82M18 72H46M54 72H82', oscuro(c, 0.6), 4).f(rec(43, 58, 14, 8, 2), O),
  capa: (k, c) => k.v('M36 12Q50 4 64 12Q84 44 94 88Q76 80 64 92Q50 82 36 92Q24 80 6 88Q16 44 36 12Z', c, { sombra: 9 }).t('M44 26Q36 60 38 84M56 26Q64 60 62 84', oscuro(c, 0.6), 3).v(el(50, 18, 8), O, { sombra: 3 }),
  coraza: (k, c) => k.v('M20 14L38 20Q50 28 62 20L80 14L90 34Q82 44 82 58Q82 84 50 94Q18 84 18 58Q18 44 10 34Z', H, { sombra: 8 }).t('M50 28V90M24 58Q50 68 76 58', oscuro(H, 0.6), 3.4).f(puntas(50, 46, 12, 5, 6), c),
  jersey: (k, c) => k.v('M34 14Q50 24 66 14L94 34L88 66L74 62V88H26V62L12 66L6 34Z', c, { sombra: 8 }).t('M26 40H74M26 54H74M26 68H74', P, 5).t('M36 14Q50 28 64 14', TINTA, 4),
  piel: (k, c) => k.v('M50 6L62 20L88 14L78 40L94 62L74 64L70 94L50 80L30 94L26 64L6 62L22 40L12 14L38 20Z', c, { sombra: 8 }).t('M50 26V70M36 40L44 44M64 40L56 44M36 56L44 58M64 56L56 58', oscuro(c, 0.5), 3.4),
  botas: (k, c) => k.v('M44 8H76V58L94 72V88H44Z', c, { sombra: 7 }).v('M14 16H42V62L56 74V92H14Z', c, { sombra: 7 }).t('M14 28H42M44 20H76', P, 5),

  // ───────── Faroles ─────────
  farol: (k, c) => farolillo(k, O, c),
  linterna: (k, c) => { k.f(poli(60, 30, 99, 0, 99, 90, 60, 62), 'rgba(255,226,140,.35)').f(poli(60, 36, 99, 22, 99, 68, 60, 56), 'rgba(255,240,190,.55)'); lineas(k, 'M18 32Q30 8 46 30', H, 5); k.v(rec(6, 32, 44, 30, 6), c, { sombra: 7 }).v(poli(46, 34, 62, 20, 62, 74, 46, 60), O, { sombra: 5 }).f(el(63, 47, 5, 24), '#fffbe0').v(rec(14, 62, 16, 26, 4), M, { sombra: 4 }).f(el(24, 46, 4), TINTA); },
  candil: (k, c) => k.v('M8 54Q30 50 60 54L92 42Q92 66 70 76Q60 86 38 84Q12 80 8 54Z', O, { sombra: 7 }).l('M12 56Q-6 34 18 34Q28 38 22 52', O, 5).llama(88, 46, 36, c),
  lente: (k, c) => k.v(el(50, 46, 40), O, { sombra: 6 }).v(el(50, 46, 31), c, { sombra: 0 }).t(el(50, 46, 21), '#ffffff', 2.4).t(el(50, 46, 11), '#ffffff', 2.4).f(poli(28, 58, 54, 18, 64, 24, 36, 66), 'rgba(255,255,255,.7)').v(rec(30, 84, 40, 11, 3), O, { sombra: 3 }),
  // El armazón lleva el color de rareza; la llama, lo que distingue a cada uno.
  farolrojo: (k, c) => farolillo(k, c, '#ff6a4a'),
  farolnegro: (k, c) => farolillo(k, c, '#a27cf0'),
  farolazul: (k, c) => farolillo(k, c, '#6ad2f2'),
  farolverde: (k, c) => farolillo(k, c, '#9be86a'),

  // ───────── Reliquias ─────────
  concha: (k, c) => k.v('M50 90L36 80Q2 66 6 38Q14 10 50 8Q86 10 94 38Q98 66 64 80Z', c, { sombra: 8 }).t('M50 84V14M46 80L28 16M54 80L72 16M42 78L11 34M58 78L89 34', oscuro(c, 0.55), 3.4),
  caracola: (k, c) => k.v('M92 8Q60 6 34 26Q4 48 12 74Q24 96 54 86Q84 70 78 40Q78 24 92 8Z', c, { sombra: 8 }).f('M30 70Q34 50 62 50Q64 70 46 80Q34 82 30 70Z', mezcla(c, '#7a2f40', 0.6)).t('M36 26Q56 34 76 32M20 44Q44 40 76 48M60 12Q70 20 84 20', oscuro(c, 0.5), 3.4),
  diente: (k, c) => { lineas(k, 'M6 14Q50 50 94 14', M, 4); k.v('M30 32Q50 24 70 32Q74 66 50 96Q26 66 30 32Z', P, { sombra: 8 }).v(rec(28, 26, 44, 13, 4), c, { sombra: 4 }); },
  anillo: (k, c) => k.t(el(50, 62, 27), TINTA, 17).t(el(50, 62, 27), oscuro(O, 0.3), 11).t(el(49, 61, 27), O, 8).v(poli(34, 20, 44, 6, 56, 6, 66, 20, 50, 38), c, { sombra: 4 }).t('M34 20H66', '#ffffff', 2),
  muneca: (k, c) => { k.v('M36 50H64L78 90H22Z', c, { sombra: 6 }).l('M38 54L16 64', P, 8).l('M62 54L84 64', P, 8).v(el(50, 30, 23), P, { sombra: 6 }).v('M27 28Q28 6 50 6Q72 6 73 28Q50 16 27 28Z', M, { sombra: 3 }).f(el(41, 32, 4), TINTA); k.t('M55 28L63 36M63 28L55 36', TINTA, 3).t('M42 42L58 42M45 39V45M50 39V45M55 39V45', TINTA, 2); },
  hueso: (k, c) => k.l('M28 72L72 28', P, 13).v(el(18, 70, 11), P, { sombra: 3 }).v(el(30, 83, 11), P, { sombra: 3 }).v(el(70, 17, 11), P, { sombra: 3 }).v(el(82, 30, 11), P, { sombra: 3 }).l('M30 70L70 30', P, 9).l('M44 56L56 44', c, 14),
  perla: (k, c) => { k.v('M6 60Q50 40 94 60Q88 92 50 94Q12 92 6 60Z', '#8a7a94', { sombra: 7 }); k.brillo(50, 44, 40, c, 0.6); esfera(k, 50, 44, 26, c); },
  llavevieja: (k, c) => { lineas(k, 'M42 50L84 90M70 77L80 67M80 86L90 76', c, 8); k.t(el(30, 34, 20), TINTA, 15).t(el(30, 34, 20), c, 9); },
  relojbolsillo: (k, c) => { lineas(k, 'M50 10Q74 -2 94 14', O, 3); k.v(rec(43, 6, 14, 12, 3), O, { sombra: 2 }).v(el(50, 56, 38), O, { sombra: 7 }).f(el(50, 56, 29), TINTA).f(el(50, 56, 27), P).t('M50 56V36M50 56L65 64', TINTA, 5).f(el(50, 56, 4), c).t('M50 32V35M74 56H71M26 56H29M50 80V77', c, 4); },
  botella: (k, c) => k.v('M40 6H60V32Q76 42 76 58V84Q76 94 66 94H34Q24 94 24 84V58Q24 42 40 32Z', mezcla(c, '#2f6a50', 0.35), { sombra: 8 }).v(rec(38, 2, 24, 11, 3), M, { sombra: 2 }).v(rec(28, 58, 44, 22, 2), P, { sombra: 0 }).t('M36 66H64M36 73H56', TINTA, 2.6),
  mensaje: (k, c) => k.v('M8 40H20L36 30H80Q94 30 94 50Q94 70 80 70H36L20 60H8Z', V, { sombra: 5 }).v(rec(42, 40, 40, 20, 8), P, { sombra: 3 }).l('M62 39V61', c, 4).v(rec(2, 38, 12, 24, 2), M, { sombra: 3 }),
  pluma: (k, c) => k.v('M92 6Q42 6 24 62L36 74Q86 62 92 6Z', c, { sombra: 7 }).t('M10 92L76 22', TINTA, 6).t('M10 92L76 22', P, 2.6).t('M44 34L46 50M60 22L62 36M54 62L46 50', TINTA, 2.4),
  vela: (k, c) => k.v('M32 44Q50 36 68 44V82H32Z', P, { sombra: 6 }).v('M32 44Q40 60 44 44Z', P, { sombra: 0 }).v(el(50, 84, 38, 9), O, { sombra: 4 }).t('M50 42V34', TINTA, 3).llama(50, 38, 36, c),
  amuleto: (k, c) => { lineas(k, 'M14 4Q22 40 50 46Q78 40 86 4', O, 4); k.v(poli(50, 40, 78, 62, 50, 96, 22, 62), O, { sombra: 5 }).v(poli(50, 50, 68, 63, 50, 85, 32, 63), c, { sombra: 5 }).f(poli(50, 50, 40, 63, 50, 66), '#ffffff'); },
  dado: (k, c) => { k.v(poli(50, 6, 90, 26, 50, 48, 10, 26), claro(P, 0.3), { sombra: 0 }).v(poli(10, 26, 50, 48, 50, 94, 10, 70), P, { sombra: 0 }).v(poli(90, 26, 50, 48, 50, 94, 90, 70), oscuro(P, 0.25), { sombra: 0, luz: 0 }); for (const [x, y] of [[50, 27], [22, 44], [38, 74], [30, 59], [64, 58], [77, 72], [76, 50], [64, 78]] as const) k.f(el(x, y, 4.6), y < 30 ? c : TINTA); },
  mascara: (k, c) => k.v('M12 16Q50 30 88 16Q94 60 50 94Q6 60 12 16Z', c, { sombra: 8 }).f('M22 40Q34 30 44 44Q32 52 22 40Z', TINTA).f('M78 40Q66 30 56 44Q68 52 78 40Z', TINTA).t('M36 68Q50 78 64 68', TINTA, 5).t('M50 44V58', oscuro(c, 0.5), 4),
  cuerno: (k, c) => k.v('M8 24Q12 74 60 88Q90 92 96 78Q50 74 38 14Z', P, { sombra: 8 }).v(el(23, 19, 16, 8, -18), c, { sombra: 3 }).f(el(23, 19, 10, 4, -18), TINTA).t('M22 50L48 40M44 76L58 62', M, 5),
  nudo: (k, c) => { const d = 'M4 50H28C52 50 60 20 44 18C26 16 30 60 52 66C78 74 80 40 60 44C48 48 56 56 96 54'; k.t(d, TINTA, 15).t(d, oscuro(P, 0.35), 10).t(d, P, 6).l('M4 50H14', c, 9).l('M86 54H96', c, 9); },
  engranaje: (k, c) => k.v(puntas(50, 50, 46, 34, 9), H, { sombra: 4 }).v(el(50, 50, 33), c, { sombra: 7 }).v(el(50, 50, 13), P, { sombra: 0 }).f(el(50, 50, 6), TINTA),
  silbato: (k, c) => k.v('M6 24H60Q92 26 92 56Q92 88 60 88Q32 88 30 60L6 48Z', c, { sombra: 8 }).f(rec(38, 24, 16, 12), TINTA).v(el(60, 58, 14), oscuro(c, 0.35), { sombra: 3 }).t(el(92, 26, 6), TINTA, 6).t(el(92, 26, 6), O, 3),
  cruz: (k, c) => { lineas(k, 'M20 4Q50 26 80 4', O, 3); k.v('M40 16H60V38H84V56H60V96H40V56H16V38H40Z', c, { sombra: 6 }).f(el(50, 47, 6), P); },
  piedra: (k, c) => k.v(poli(16, 76, 8, 48, 28, 18, 62, 10, 92, 38, 86, 78, 50, 92), '#6e7c8c', { sombra: 9 }).t('M34 36L50 28L62 42L48 56L60 72M34 36L28 54L48 56', c, 5),
  pez: (k, c) => k.v('M70 50L96 26Q88 50 96 76Z', c, { sombra: 4 }).v('M4 52Q34 14 78 50Q34 92 4 52Z', c, { sombra: 7 }).f(el(24, 46, 5), TINTA).t('M38 34Q48 52 38 70M52 42q5 8 0 16', oscuro(c, 0.5), 3.4),
  corona: (k, c) => k.v(poli(10, 80, 4, 24, 28, 48, 50, 10, 72, 48, 96, 24, 90, 80), O, { sombra: 8 }).v(rec(10, 74, 80, 14, 3), O, { sombra: 4 }).f(el(50, 60, 7), c).f(el(26, 64, 4.4), c).f(el(74, 64, 4.4), c),
  coral: (k, c) => { for (const d of ['M50 92V44L44 12', 'M50 66Q24 60 22 28', 'M50 56Q78 50 80 20', 'M24 44L8 34', 'M78 38L94 38']) k.l(d, c, 9); k.v(el(50, 90, 26, 7), '#6e7c8c', { sombra: 3 }); },
  tentaculo: (k, c) => { k.l('M22 92C20 56 74 70 72 40C70 14 40 14 40 32C40 42 54 42 54 34', c, 15); for (const [x, y] of [[33, 72], [50, 64], [66, 52], [68, 34], [56, 24]] as const) k.f(el(x, y, 3), P); },

  // ───────── Consumibles ─────────
  frasco,
  pan: (k, c) => k.v('M6 62Q4 28 50 26Q96 28 94 62Q92 82 50 82Q8 82 6 62Z', '#cf9450', { sombra: 9 }).t('M28 36L36 58M48 32L54 56M68 36L74 56', '#f6dca4', 6).f(el(20, 90, 4, 2), c).f(el(82, 90, 4, 2), c),
  tinta: (k, c) => k.v(rec(18, 42, 64, 48, 10), V, { sombra: 0 }).f(rec(23, 54, 54, 32, 7), '#231d3c').v(rec(34, 26, 32, 18, 3), H, { sombra: 4 }).v('M54 30Q60 6 92 2Q84 28 62 34Z', c, { sombra: 4 }),
  carta: (k, c) => k.v(rec(6, 22, 88, 60, 4), P, { sombra: 6 }).t('M8 26L50 58L92 26', TINTA, 4).v(el(50, 58, 12), c, { sombra: 4 }),
  mapa: (k, c) => k.v('M6 22L34 12L66 24L94 12V78L66 90L34 78L6 88Z', P, { sombra: 0 }).f(poli(34, 12, 66, 24, 66, 90, 34, 78), oscuro(P, 0.18)).t('M16 70Q30 40 48 56T76 36', c, 4).t('M70 28L82 42M82 28L70 42', R, 5),
  pergamino: (k, c) => k.v(rec(20, 16, 60, 68), P, { sombra: 0 }).v(rec(12, 8, 76, 14, 7), P, { sombra: 4 }).v(rec(12, 78, 76, 14, 7), P, { sombra: 4 }).t('M30 34H70M30 44H64M30 54H70', '#7a6848', 3.4).f(el(62, 68, 7), c),
  seta: (k, c) => k.v('M38 50Q40 74 32 90H68Q60 74 62 50Z', P, { sombra: 6 }).v('M6 54Q8 10 50 10Q92 10 94 54Q50 66 6 54Z', c, { sombra: 8 }).f(el(34, 32, 7), P).f(el(62, 26, 5), P).f(el(74, 44, 6), P),
  hierba: (k, c) => { k.l('M50 94Q48 60 56 24', '#4f8a4a', 5); for (const [x, y, g] of [[34, 64, 35], [68, 58, -35], [36, 38, 35], [72, 32, -35], [56, 14, -80]] as const) k.v(el(x, y, 19, 9, g), mezcla(c, '#5fa050', 0.6), { sombra: 4 }); },
  ron: (k, c) => k.v('M38 6H62V28H70V88Q70 94 64 94H36Q30 94 30 88V28H38Z', '#8a4a24', { sombra: 7 }).v(rec(30, 46, 40, 28, 2), P, { sombra: 0 }).f(el(50, 60, 9), c).f(rec(38, 6, 24, 9, 2), M),
  jeringa: (k, c) => k.l('M10 90L30 70', H, 3).con((x) => { x.translate(50, 50); x.rotate(0.785); k.v(rec(-12, -26, 24, 48, 3), V, { sombra: 0 }).f(rec(-9, -4, 18, 23), c).v(rec(-16, -31, 32, 7, 2), H, { sombra: 2 }).l('M0 -32V-44', H, 6).l('M-10 -46H10', H, 6); }),
  polvora: (k, c) => k.v('M30 34Q8 56 16 82Q50 98 84 82Q92 56 70 34Z', M, { sombra: 8 }).v('M28 16Q50 26 72 16L68 36H32Z', M, { sombra: 3 }).t('M30 35H70', c, 7).f(el(50, 62, 13), TINTA).f(puntas(50, 62, 11, 5, 8), '#ffb03a'),
  ascua: (k, c) => k.brillo(50, 54, 48, c, 0.8).v(poli(24, 72, 18, 44, 42, 22, 76, 32, 84, 62, 60, 84), mezcla(c, '#7a2a1a', 0.5), { sombra: 7 }).t('M34 60L46 44L60 56L72 44M46 44L48 30M60 56L56 74', '#ffe07a', 5),
  ...DIBUJOS_OBJETO,
  ...DIBUJOS_HABILIDAD,
  generico: (k, c) => k.v('M30 32Q12 52 14 72Q18 92 50 92Q82 92 86 72Q88 52 70 32Z', M, { sombra: 8 }).v('M28 14Q40 22 50 14Q60 22 72 14L68 32H32Z', M, { sombra: 3 }).t('M30 33H70', c, 7).v(puntas(50, 64, 16, 7, 4), c, { sombra: 3 }),
};

/** Sinónimos frecuentes: distinto nombre, mismo dibujo. */
const ALIAS: Record<string, string> = {
  arma: 'espada', abrigo: 'chubasquero', reliquia: 'amuleto', consumible: 'frasco',
  punialto: 'punal', cuchillo: 'navaja', daga: 'punal', sable: 'espada', florete: 'estoque', garrote: 'maza', porra: 'maza', gancho: 'garfio', bichero: 'garfio', pico: 'martillo', trabuco: 'pistola', guante: 'guantes', punos: 'guantes', cetro: 'baston', guadania: 'hoz', guadana: 'hoz',
  peto: 'coraza', armadura: 'coraza', casaca: 'chubasquero', gabardina: 'chubasquero', impermeable: 'chubasquero', abrigolargo: 'chubasquero', manto: 'capa', camisa: 'jersey', cota: 'chaleco', traje: 'escafandra', casco: 'escafandra', escamas: 'piel', caparazon: 'coraza', bata: 'delantal',
  lampara: 'farol', quinque: 'candil', antorcha: 'mecha', lupa: 'lente', prisma: 'lente', faro: 'haz',
  muneco: 'muneca', 'muñeca': 'muneca', sirena: 'pez', ancora: 'ancla', medalla: 'moneda', medallon: 'amuleto', colgante: 'amuleto', cuerda: 'nudo', soga: 'nudo', tornillo: 'tuerca', colmillo: 'diente', craneo: 'calavera', relojarena: 'reloj', fosil: 'caracola', escama: 'concha', timon: 'engranaje', gema: 'amuleto', lagrima: 'gota', sello: 'moneda', cruzsal: 'cruz', idolo: 'mascara', trompa: 'cuerno', libro: 'pergamino', diario: 'pergamino', cerilla: 'mecha', cerillas: 'mecha',
  pocion: 'frasco', elixir: 'vial', veneno: 'vial', unguento: 'frasco', galleta: 'pan', granada: 'bomba', petardo: 'traca', cohete: 'bengala', alga: 'hierba', hongo: 'seta', licor: 'ron', nota: 'carta', bolsa: 'generico', saco: 'polvora', antidoto: 'vial', aguardiente: 'ron', vendas: 'venda', hielo: 'cristal', cristal: 'amuleto',
};

export const ICONOS: ReadonlySet<string> = new Set([...Object.keys(DIBUJOS), ...Object.keys(ALIAS)]);

export function dibujoDe(clave: string): Icono {
  let k = clave;
  for (let i = 0; i < 3 && !(k in DIBUJOS); i++) k = ALIAS[k] ?? '';
  if (k in DIBUJOS) return DIBUJOS[k]!;
  // «farol_rojo» o «llave-oxidada» usan el dibujo de su primera palabra.
  for (const p of clave.split(/[_-]/)) if (p !== clave && ICONOS.has(p)) return dibujoDe(p);
  return DIBUJOS.generico!;
}

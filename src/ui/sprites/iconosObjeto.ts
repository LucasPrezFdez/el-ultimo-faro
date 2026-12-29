// Dibujos propios de objetos que antes compartían icono o caían en el genérico.
import { claro, el, mezcla, oscuro, poli, puntas, rec, TINTA, type Kit } from './kit.ts';

type Icono = (k: Kit, c: string) => void;
const H = '#c3ced6';
const M = '#94623a';
const O = '#dba53f';
const P = '#efe0bb';
const R = '#d1483c';
const V = '#a9dce4';
const doble = (k: Kit, d: string, c: string, w: number) => k.t(d, TINTA, w + 5).t(d, c, w);

export const DIBUJOS_OBJETO: Record<string, Icono> = {
  // Armas
  bichero: (k, c) => { k.l('M12 92L66 36', M, 7); k.v('M58 40L72 26L94 6L80 34L68 48Z', H, { sombra: 4 }); doble(k, 'M66 44Q88 60 90 38', H, 7); k.l('M30 73L38 65', c, 10); },
  cuchillo: (k, c) => { k.v('M34 62Q30 30 84 6Q92 40 50 74Z', H, { sombra: 7 }).t('M46 56L54 60M52 44L62 50M62 32L72 38', '#6e7c8c', 3); k.l('M12 92L36 68', c, 13).f(el(20, 84, 2.6), TINTA).f(el(29, 75, 2.6), TINTA); },
  anzuelo: (k, c) => { k.t(el(66, 14, 8), TINTA, 11).t(el(66, 14, 8), c, 5); doble(k, 'M66 22V62Q66 90 42 90Q20 90 20 62', c, 9); k.v(poli(6, 68, 20, 36, 40, 66, 24, 62), c, { sombra: 3 }).f(el(78, 78, 6, 9), R); },
  dientes: (k, c) => { k.v('M6 40Q50 -8 94 40L82 52Q50 26 18 52Z', c, { sombra: 6 }).v('M10 62Q50 108 90 62L80 54Q50 80 20 54Z', c, { sombra: 6 }); k.dientes(20, 46, 80, 46, 5, 17, P).dientes(24, 62, 76, 62, 4, -15, P); },
  // Abrigos
  gabardina: (k, c) => k.v('M32 12L50 22L68 12L90 30L84 58L74 54L82 94H18L26 54L16 58L10 30Z', c, { sombra: 9 }).f(poli(36, 14, 50, 44, 28, 34), oscuro(c, 0.4)).f(poli(64, 14, 50, 44, 72, 34), oscuro(c, 0.4)).t('M50 44V94', TINTA, 3).v(rec(24, 56, 52, 9, 2), M, { sombra: 2 }).v(rec(44, 54, 12, 13, 2), O, { sombra: 0 }),
  casaca: (k, c) => { k.v('M32 12Q50 22 68 12L92 32L86 66L74 64V90H26V64L14 66L8 32Z', '#33507e', { sombra: 8 }).f(poli(40, 16, 60, 16, 56, 88, 44, 88), P); for (const y of [32, 46, 60, 74]) k.f(el(36, y, 4), O).f(el(64, y, 4), O); k.v(rec(8, 20, 24, 9, 4), c, { sombra: 2 }).v(rec(68, 20, 24, 9, 4), c, { sombra: 2 }); },
  levita: (k, c) => k.v('M34 8L50 18L66 8L86 26L80 60L70 56L88 94L62 86L50 66L38 86L12 94L30 56L20 60L14 26Z', mezcla(c, '#1d5a56', 0.75), { sombra: 8 }).f(poli(38, 10, 50, 50, 28, 32), c).f(poli(62, 10, 50, 50, 72, 32), c).l('M66 40Q80 54 72 72', '#4f8a4a', 5),
  camisa: (k, c) => { k.v('M34 12Q50 24 66 12L94 32L84 54L72 48V90H28V48L16 54L6 32Z', P, { sombra: 7 }).v(poli(34, 10, 50, 24, 40, 36), P, { sombra: 0 }).v(poli(66, 10, 50, 24, 60, 36), P, { sombra: 0 }).v(poli(44, 26, 56, 26, 53, 34, 59, 68, 50, 78, 41, 68, 47, 34), c, { sombra: 4 }); },
  manto: (k, c) => { k.brillo(50, 50, 50, c, 0.45); k.v('M32 14Q50 28 68 14Q78 46 98 82Q82 78 74 92Q62 80 50 94Q38 80 26 92Q18 78 2 82Q22 46 32 14Z', '#3b4f8f', { sombra: 7 }); for (const [y, q] of [[52, c], [64, '#7be0c0'], [76, '#c79bf0']] as const) k.t(`M${50 - (y - 26) * 0.72} ${y}Q34 ${y - 11} 50 ${y}T${50 + (y - 26) * 0.72} ${y}`, q, 5); k.v(el(50, 20, 8), O, { sombra: 2 }); },
  sudario: (k, c) => k.v('M50 4Q80 6 82 40L92 92L74 82L62 95L50 83L38 95L26 82L8 92L18 40Q20 6 50 4Z', '#3a3354', { sombra: 9 }).f('M50 16Q68 18 68 42Q66 60 50 62Q34 60 32 42Q32 18 50 16Z', '#090b14').f(el(42, 40, 4.5), c).f(el(58, 40, 4.5), c).t('M24 62L32 78M76 62L68 78', c, 3),
  // Faroles
  lampara: (k, c) => { k.brillo(62, 40, 40, '#ffd35a', 0.6); k.v('M8 72Q10 24 48 22Q86 24 92 72Z', c, { sombra: 8 }).v(rec(4, 70, 92, 12, 5), c, { sombra: 3 }).v(el(50, 46, 19), H, { sombra: 3 }).f(el(50, 46, 13), '#fff3bf').f(puntas(50, 46, 11, 5, 8), '#ffc13a'); },
  alambique: (k, c) => { k.v(el(32, 60, 26), O, { sombra: 7 }).v('M22 38Q32 8 44 36Z', O, { sombra: 3 }); doble(k, 'M36 22Q64 10 74 34V56', O, 7); k.v('M62 58H86L92 88H56Z', V, { sombra: 0 }).f(poli(61, 72, 87, 72, 90, 86, 58, 86), c).llama(32, 99, 18).f(el(24, 54, 6, 4, -30), '#fff8e0'); },
  rape: (k, c) => { k.v('M16 66Q24 38 62 42L94 28Q86 52 96 78L70 72Q56 94 32 88Z', '#4a4f78', { sombra: 7 }); doble(k, 'M46 42Q42 8 18 20', '#4a4f78', 4); k.brillo(16, 24, 26, c, 1).v(el(16, 24, 8), claro(c, 0.6), { sombra: 0 }).f('M14 68L46 66L30 86Z', '#160f1e').dientes(16, 67, 46, 66, 4, 9).ojo(46, 56, 5); },
  farolapagado: (k, c) => { doble(k, 'M36 24Q50 -2 64 24', H, 4); k.v(rec(28, 36, 44, 42, 4), '#28303f', { sombra: 5 }).t('M36 42L52 56L42 74M52 56L66 48', V, 3).v('M20 38Q30 18 50 18Q70 18 80 38Z', '#6e7c8c', { sombra: 4 }).v(rec(22, 76, 56, 14, 4), '#6e7c8c', { sombra: 4 }).f(rec(22, 80, 56, 4), c); },
  // Reliquias
  petaca: (k, c) => k.v(rec(38, 6, 24, 16, 3), H, { sombra: 3 }).v('M24 24Q50 16 76 24Q86 58 76 92Q50 98 24 92Q14 58 24 24Z', M, { sombra: 8 }).f(rec(19, 48, 62, 18), oscuro(M, 0.4)).v(el(50, 57, 12), c, { sombra: 3 }),
  plomada: (k, c) => { doble(k, 'M50 4Q40 12 50 24V36', P, 4); k.v(rec(38, 32, 24, 10, 3), O, { sombra: 2 }).v('M30 42H70L66 66L50 96L34 66Z', '#6e7c8c', { sombra: 8 }).f(rec(31, 48, 38, 7), c); },
  yesquero: (k, c) => { k.v(poli(8, 78, 16, 52, 40, 46, 60, 62, 52, 88, 24, 92), '#6e7c8c', { sombra: 7 }); doble(k, 'M54 14Q94 12 88 50Q84 64 70 54', H, 9); k.v(puntas(56, 44, 20, 7, 7), '#ffd35a', { sombra: 0 }).f(el(56, 44, 5), '#fff').t('M20 62L38 58', c, 5); },
  erizo: (k, c) => { k.v(puntas(50, 54, 48, 27, 15), mezcla(c, '#4a2f5a', 0.55), { sombra: 5 }).v(el(50, 54, 25), c, { sombra: 6 }); for (const a of [0, 1, 2, 3, 4]) k.f(el(50 + Math.sin(a * 1.257) * 14, 54 - Math.cos(a * 1.257) * 14, 3), P); },
  percebe: (k, c) => { for (const [x, y, h] of [[24, 34, 52], [74, 40, 48], [49, 16, 70]] as const) k.v(`M${x - 13} ${y + 16}Q${x - 8} ${y + h * 0.7} ${x - 9} ${y + h}H${x + 9}Q${x + 8} ${y + h * 0.7} ${x + 13} ${y + 16}Z`, '#5a4a42', { sombra: 5 }).v(poli(x - 14, y + 20, x - 10, y + 4, x, y - 8, x + 11, y + 4, x + 14, y + 20, x, y + 26), c, { sombra: 4 }).t(`M${x} ${y - 4}V${y + 22}`, TINTA, 3); k.v(el(50, 90, 40, 7), '#6e7c8c', { sombra: 3 }); },
  tormenta: (k, c) => { k.v(el(50, 50, 44, 28), P, { sombra: 6 }).v(el(50, 50, 21), '#3d5a8a', { sombra: 4 }).f(el(50, 50, 11), TINTA); k.v('M54 32L40 54H50L44 72L64 46H53L60 32Z', '#ffe45e', { sombra: 0, luz: 0 }); for (const x of [20, 50, 80]) doble(k, `M${x} 18L${x - 6} 8`, c, 4); },
  estrella: (k, c) => k.brillo(50, 52, 50, c, 0.6).v(puntas(50, 54, 46, 19, 5), c, { sombra: 7 }).f(puntas(50, 54, 18, 8, 5), '#fff6d8'),
  mascaron: (k, c) => k.v('M30 94Q18 66 40 54L36 40Q26 6 56 8Q80 14 72 40L64 52Q84 62 70 94Z', M, { sombra: 8 }).f('M42 20Q58 12 64 26L62 42Q54 52 46 42Z', '#d9a06a').v('M36 48Q18 34 30 14Q44 -2 66 8Q44 14 46 30Q46 46 36 48Z', c, { sombra: 4 }).f(el(51, 30, 2.6), TINTA).f(el(61, 30, 2.6), TINTA).t('M34 78Q50 88 68 76', c, 5),
  botiquin: (k, c) => { doble(k, 'M36 28V16H64V28', H, 6); k.v(rec(8, 28, 84, 60, 7), P, { sombra: 8 }).f(rec(8, 50, 84, 5), c).f(rec(42, 36, 16, 44), R).f(rec(28, 50, 44, 16), R); },
  lengua: (k, c) => { k.v('M8 34Q24 10 50 24Q76 10 92 34Q76 50 50 46Q24 50 8 34Z', '#4d6a7a', { sombra: 5 }).v('M32 36Q50 42 68 36Q76 92 50 95Q24 92 32 36Z', c, { sombra: 8 }).t('M50 44V78', oscuro(c, 0.5), 4); k.dientes(28, 36, 72, 36, 5, 8); },
  salvavidas: (k, c) => { k.t(el(50, 50, 31), TINTA, 29).t(el(50, 50, 31), P, 23); for (const g of [0, 1, 2, 3]) k.con((x) => { x.translate(50, 50); x.rotate(g * Math.PI / 2 + 0.785); k.f(rec(19, -10, 24, 20), R); }); k.t(el(50, 50, 46), c, 3.4); },
  astillas: (k, c) => k.v(poli(10, 60, 30, 10, 46, 52), V, { sombra: 5 }).v(poli(52, 44, 66, 6, 92, 38, 70, 56), V, { sombra: 5 }).v(poli(24, 90, 48, 60, 82, 68, 58, 94), V, { sombra: 5 }).t('M26 30L22 52M70 18L66 40M46 72L64 74', '#ffffff', 4).f(el(88, 76, 4), c).f(el(12, 78, 3.4), c),
  libro: (k, c) => k.v('M16 12H76Q86 12 86 22V88H26Q14 88 14 76Z', c, { sombra: 7 }).f(rec(24, 76, 60, 9), P).t('M26 80H82', '#8a7650', 2).v(poli(54, 12, 68, 12, 68, 44, 61, 36, 54, 44), R, { sombra: 0 }).v(el(42, 46, 10), O, { sombra: 3 }),
  salero: (k, c) => { k.v('M28 34H72L80 88Q50 98 20 88Z', V, { sombra: 0 }).f(poli(27, 56, 73, 56, 77, 86, 23, 86), '#ffffff').v('M28 34Q30 10 50 10Q70 10 72 34Z', H, { sombra: 5 }); for (const [x, y] of [[40, 24], [50, 18], [60, 24]] as const) k.f(el(x, y, 3), TINTA); k.t('M50 60V84M42 68H58', c, 5); },
  ojoabismo: (k, c) => { for (const d of ['M26 66Q10 78 20 94', 'M42 74Q36 90 46 96', 'M60 74Q66 88 56 97', 'M76 66Q92 76 82 94']) k.l(d, '#4b3f78', 7); k.v('M4 44Q50 -4 96 44Q50 92 4 44Z', '#1c1830', { sombra: 0 }).v(el(50, 44, 22), c, { sombra: 5 }).f(el(50, 44, 5, 19), TINTA).f(el(42, 34, 4), '#ffffff'); },
  // Consumibles
  cuerda: (k, c) => { for (const y of [74, 58, 42]) k.t(el(48, y, 36, 14), TINTA, 14).t(el(48, y, 36, 14), '#c9a36a', 9); doble(k, 'M82 42Q96 20 72 8', '#c9a36a', 8); k.l('M76 11L70 7', c, 9); },
  dinamita: (k, c) => { for (const x of [16, 40, 64]) k.v(rec(x, 32, 22, 60, 4), R, { sombra: 5 }); k.v(rec(12, 54, 78, 13, 2), c, { sombra: 3 }); doble(k, 'M50 32Q48 14 66 14', P, 4); k.v(puntas(74, 14, 13, 5, 7), '#ffd35a', { sombra: 0 }); },
  cronometro: (k, c) => { k.v(rec(42, 2, 16, 14, 3), H, { sombra: 2 }).l('M80 20L87 13', H, 7).v(el(50, 56, 39), H, { sombra: 7 }).f(el(50, 56, 30), TINTA).f(el(50, 56, 28), '#f6f3e6').f('M50 56V28A28 28 0 0 1 76 66Z', c).t('M50 56V32', TINTA, 5).f(el(50, 56, 5), R); },
  pila: (k, c) => { for (const [i, q] of [O, H, O, H].entries()) k.v(rec(22, 70 - i * 15, 56, 16, 3), q, { sombra: 4 }); k.v(rec(14, 84, 72, 10, 3), M, { sombra: 2 }); doble(k, 'M50 25Q50 8 68 12', c, 4); k.v('M82 2L70 20H80L74 34L94 14H84L92 2Z', '#ffe45e', { sombra: 0 }); },
  ballena: (k, c) => { doble(k, 'M40 30Q40 14 28 12M40 30Q40 14 54 12', V, 5); k.v('M4 62Q6 34 40 34Q70 34 78 58L82 40L68 26Q86 24 90 34Q98 24 100 34L92 50Q92 90 44 90Q6 90 4 62Z', c, { sombra: 8 }).f('M6 66Q36 76 62 70Q50 88 34 86Q10 84 6 66Z', P).f(el(24, 56, 4), TINTA); },
  lata: (k, c) => { k.v('M20 24V84Q50 100 80 84V24Z', H, { sombra: 7 }).f('M20 40V72Q50 86 80 72V40Q50 54 20 40Z', c).v(el(50, 24, 30, 11), H, { sombra: 0 }).f(el(50, 24, 22, 7), TINTA); k.v('M56 44L38 64H50L44 80L64 58H52Z', '#fff3bf', { sombra: 0 }); },
  huevo: (k, c) => k.brillo(50, 56, 48, c, 0.5).v('M50 6Q80 34 80 62Q78 94 50 94Q22 94 20 62Q20 34 50 6Z', '#2a2740', { sombra: 9 }).t('M34 40L48 50L42 64L58 72M48 50L62 42', c, 4.5),
};

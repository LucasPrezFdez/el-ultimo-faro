// Las 40 plantillas de criatura, en una caja de 100×100 con el suelo en y = 90.
// Miran a la derecha. Cada una declara sus anclas para colgarle detalles.
import type { CuerpoSprite } from '../../nucleo/tipos.ts';
import { claro, el, mezcla, oscuro, poli, puntas, rec, TINTA, type Kit } from './kit.ts';

export interface Anclas {
  /** Coronilla y ancho de cabeza. */
  cab: [number, number, number];
  /** Punto entre los ojos. */
  cara: [number, number];
  boca: [number, number];
  /** Mano o extremo donde sujetar algo. */
  mano: [number, number];
  /** Espalda: alas, aletas y caldera. */
  lomo: [number, number];
  /** Centro y radios del torso. */
  torso: [number, number, number, number];
  flota?: boolean;
}
export interface Cuerpo {
  a: Anclas;
  pinta: (k: Kit, a: string, b: string) => void;
}

const NEGRO = '#131c2c';

export const CUERPOS: Record<CuerpoSprite, Cuerpo> = {
  cangrejo: {
    a: { cab: [50, 20, 30], cara: [50, 40], boca: [50, 66], mano: [86, 26], lomo: [50, 48], torso: [50, 62, 30, 18] },
    pinta(k, a, b) {
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.l(`M${50 + s * 22} ${64 + i * 4}L${50 + s * (36 + i * 2)} ${58 + i * 9}L${50 + s * (42 - i * 2)} ${80 + i * 5}`, a, 5);
      k.l('M30 56Q14 54 14 40', a, 8).l('M70 56Q86 54 86 40', a, 8);
      k.v('M14 42C0 34 2 12 18 10C14 18 16 22 20 25C22 20 26 17 30 18C34 30 26 42 14 42Z', b);
      k.v('M86 42C100 34 98 12 82 10C86 18 84 22 80 25C78 20 74 17 70 18C66 30 74 42 86 42Z', b);
      k.v('M50 44C74 42 86 58 80 68C74 82 26 82 20 68C14 58 26 42 50 44Z', a);
      k.t('M34 56Q50 50 66 56M40 64Q50 60 60 64', oscuro(a), 2.4);
      k.l('M41 48L39 36', a, 4).l('M59 48L61 36', a, 4).ojo(39, 34, 5.5).ojo(61, 34, 5.5);
      k.dientes(42, 72, 58, 72, 4, 5);
    },
  },
  pez: {
    a: { cab: [58, 32, 26], cara: [70, 46], boca: [86, 58], mano: [50, 74], lomo: [46, 34], torso: [54, 52, 32, 20], flota: true },
    pinta(k, a, b) {
      k.v('M28 52L4 28Q12 52 4 78L28 56Z', b);
      k.v('M36 38Q46 12 66 22Q60 30 64 36Z', b).v('M46 66Q42 86 60 84Q58 74 62 68Z', b);
      k.v('M20 52C34 28 72 24 94 50C90 58 86 62 80 64C62 82 34 76 20 52Z', a);
      k.t('M62 38Q54 52 62 68', oscuro(a), 2.6);
      for (const [x, y] of [[34, 48], [42, 42], [42, 56], [50, 50], [50, 63]] as const) k.t(`M${x} ${y}q4 4 0 8`, oscuro(a), 2);
      k.f('M94 50L74 58Q80 64 84 63Z', NEGRO).dientes(92, 51, 76, 57, 4, 4).ojo(74, 44, 6);
    },
  },
  medusa: {
    a: { cab: [50, 12, 40], cara: [50, 38], boca: [50, 50], mano: [78, 72], lomo: [50, 30], torso: [50, 34, 32, 22], flota: true },
    pinta(k, a, b) {
      k.brillo(50, 36, 46, a, 0.4);
      for (const [x, c, w] of [[26, -6, 4], [38, 5, 5], [50, -5, 6], [62, 5, 5], [74, 6, 4]] as const) k.l(`M${x} 50C${x + c * 2} 62 ${x - c * 2} 74 ${x + c} ${w > 5 ? 92 : 84}`, b, w);
      k.v('M14 50C10 6 90 6 86 50C80 58 76 48 70 52C64 60 58 50 50 53C42 60 36 50 30 53C24 58 20 50 14 50Z', a, { sombra: 8 });
      k.f(el(36, 24, 9, 5, -30), claro(a, 0.7));
      k.t('M30 46Q30 30 40 22M70 46Q70 30 60 22', oscuro(a, 0.3), 2);
      k.ojo(41, 39, 5, claro(b, 0.6)).ojo(59, 39, 5, claro(b, 0.6));
    },
  },
  fantasma: {
    a: { cab: [50, 8, 30], cara: [50, 32], boca: [50, 46], mano: [84, 50], lomo: [50, 40], torso: [50, 52, 24, 26], flota: true },
    pinta(k, a, b) {
      k.brillo(50, 48, 48, a, 0.35);
      k.v('M30 48Q14 46 12 62Q22 62 34 62Z', a).v('M70 48Q88 42 92 54Q80 60 66 62Z', a);
      k.v('M26 88C28 60 20 10 50 8C80 10 72 60 76 84C70 92 66 80 60 86C55 96 50 82 44 90C38 96 34 82 26 88Z', a, { sombra: 8 });
      k.t('M40 62Q38 74 42 80M58 60Q62 72 58 78', oscuro(a, 0.35), 2.4);
      k.f(el(41, 32, 6, 8, 8), NEGRO).f(el(59, 32, 6, 8, -8), NEGRO).f(el(42, 33, 2.4), b).f(el(60, 33, 2.4), b);
      k.f(el(50, 48, 5, 7), NEGRO);
    },
  },
  marinero: {
    a: { cab: [52, 12, 24], cara: [54, 28], boca: [55, 37], mano: [86, 46], lomo: [44, 46], torso: [50, 56, 17, 17] },
    pinta(k, a, b) {
      k.l('M43 72L40 88', '#3a4a63', 9).l('M57 72L60 88', '#3a4a63', 9);
      k.l('M38 48Q22 54 24 68', b, 8).f(el(24, 71, 5), a);
      k.v('M34 46Q50 38 66 46L68 74H32Z', b);
      for (const y of [51, 58, 65]) k.t(`M35 ${y}Q50 ${y - 4} 65 ${y}`, a, 3.2);
      k.l('M62 49Q76 54 84 46', b, 8).v('M80 40Q92 36 94 44L88 46L94 50Q86 56 80 50Z', a, { sombra: 3, luz: 2 });
      k.v('M38 22Q38 14 52 14Q68 14 68 28Q66 42 54 43Q38 42 38 22Z', a);
      k.v('M34 20Q34 6 52 6Q70 6 71 17Q52 22 34 20Z', oscuro(b, 0.2)).t('M34 20Q52 23 72 17', '#f3ead2', 3);
      k.ojo(48, 28, 4).ojo(61, 28, 4).f(el(56, 38, 5, 2.6), NEGRO);
    },
  },
  polilla: {
    a: { cab: [50, 22, 14], cara: [50, 30], boca: [50, 36], mano: [80, 70], lomo: [50, 44], torso: [50, 54, 8, 24], flota: true },
    pinta(k, a, b) {
      for (const s of [1, -1]) {
        const x = (v: number) => 50 + s * v;
        k.v(`M${x(4)} 54Q${x(30)} 54 ${x(34)} 76Q${x(26)} 78 ${x(24)} 88Q${x(8)} 80 ${x(4)} 62Z`, b);
        k.v(`M${x(4)} 40Q${x(20)} 8 ${x(46)} 14Q${x(42)} 26 ${x(48)} 38Q${x(38)} 60 ${x(4)} 56Z`, a, { sombra: 7 });
        k.f(el(x(29), 34, 9), oscuro(a, 0.6)).f(el(x(29), 34, 6), b).f(el(x(29), 34, 2.8), NEGRO);
        k.t(`M${x(3)} 26Q${x(10)} 14 ${x(16)} 8`, TINTA, 4).t(`M${x(3)} 26Q${x(10)} 14 ${x(16)} 8`, claro(b), 1.8);
      }
      k.v('M50 26Q60 34 57 54Q56 74 50 84Q44 74 43 54Q40 34 50 26Z', mezcla(a, b, 0.5));
      k.t('M44 56H56M45 64H55M46 72H54', oscuro(a), 2.4).ojo(45, 31, 4).ojo(55, 31, 4);
    },
  },
  arana: {
    a: { cab: [68, 44, 18], cara: [74, 58], boca: [82, 68], mano: [92, 60], lomo: [34, 34], torso: [36, 52, 24, 20] },
    pinta(k, a, b) {
      for (const [x, tx, ty] of [[46, 10, 24], [50, 24, 14], [58, 78, 12], [64, 96, 26]] as const) k.l(`M${x} 58L${(x + tx) / 2 + (tx < 50 ? -4 : 4)} ${ty}L${tx < 50 ? tx - 5 : tx + 1} 88`, a, 4.5);
      k.v(el(34, 52, 25, 21), a, { sombra: 8 });
      k.v('M34 38L42 50L34 66L26 50Z', b, { sombra: 0, luz: 3 });
      k.v(el(68, 60, 16, 13), a);
      for (const [x, y, r] of [[66, 54, 3], [74, 52, 4], [80, 58, 4.5], [70, 62, 2.6]] as const) k.ojo(x, y, r, '#ff9a6a', false);
      k.l('M78 68L82 80', b, 4).l('M70 70L72 82', b, 4);
    },
  },
  gusano: {
    a: { cab: [66, 8, 26], cara: [66, 26], boca: [70, 30], mano: [40, 60], lomo: [38, 50], torso: [46, 62, 18, 22] },
    pinta(k, a) {
      const s: [number, number, number][] = [[8, 84, 6], [18, 82, 9], [30, 78, 12], [41, 70, 14], [48, 58, 15], [53, 45, 16]];
      for (const [x, y, r] of s) k.v(el(x, y, r), a, { sombra: 5 });
      k.v(el(64, 30, 25, 23), a, { sombra: 8 });
      k.f(el(69, 32, 17, 17), TINTA).f(el(69, 32, 15, 15), '#7c1f33').f(el(70, 33, 7, 8), '#25060f');
      for (let i = 0; i < 9; i++) {
        const g = (i * 40 * Math.PI) / 180;
        const [cx, cy] = [69 + Math.cos(g) * 15, 32 + Math.sin(g) * 15];
        k.f(poli(cx - Math.sin(g) * 4, cy + Math.cos(g) * 4, cx + Math.sin(g) * 4, cy - Math.cos(g) * 4, 69 + Math.cos(g) * 7, 32 + Math.sin(g) * 7), '#f6efd9');
      }
    },
  },
  anguila: {
    a: { cab: [68, 12, 20], cara: [74, 24], boca: [88, 32], mano: [60, 60], lomo: [40, 48], torso: [48, 58, 22, 14], flota: true },
    pinta(k, a, b) {
      k.t('M10 80C30 98 42 78 34 64C24 44 42 20 62 24', b, 26).t('M10 80C30 98 42 78 34 64C24 44 42 20 62 24', oscuro(b), 2);
      k.l('M8 78C30 96 80 90 70 68C62 54 34 62 34 44C34 30 50 24 66 27', a, 15);
      k.v('M56 16Q74 8 86 18L96 28L78 30L94 36Q84 44 68 40Q54 38 56 16Z', a);
      k.dientes(94, 28, 80, 30, 4, 4).ojo(74, 21, 4.6, '#d8ff8a');
      k.t('M44 40L50 48L46 50L52 58M56 82L62 76L64 82L71 77', '#fff6a8', 2.6);
    },
  },
  erizo: {
    a: { cab: [50, 26, 30], cara: [54, 56], boca: [54, 70], mano: [82, 56], lomo: [36, 44], torso: [50, 58, 25, 25] },
    pinta(k, a, b) {
      k.v(puntas(50, 58, 47, 24, 15, -96), a, { sombra: 5, luz: 2 });
      k.v(puntas(50, 58, 36, 22, 13, -80), mezcla(a, b, 0.35), { sombra: 4, raya: false });
      k.v(el(51, 58, 23), a, { sombra: 7 });
      k.ojo(45, 55, 6, b).ojo(61, 55, 6, b).t('M37 45L50 50M69 45L56 50', TINTA, 4);
      k.f('M42 67Q53 78 64 67Q53 71 42 67Z', NEGRO).dientes(45, 68, 61, 68, 4, 4);
    },
  },
  pulpo: {
    a: { cab: [50, 6, 34], cara: [50, 42], boca: [50, 54], mano: [92, 50], lomo: [50, 30], torso: [50, 32, 26, 26] },
    pinta(k, a, b) {
      for (const d of ['M34 54Q12 50 8 66Q8 76 18 72', 'M66 54Q90 58 92 44Q90 36 83 42', 'M38 58Q22 72 18 86Q26 94 32 84', 'M62 58Q78 72 82 86Q74 94 68 84', 'M45 60Q40 78 46 90', 'M55 60Q62 78 55 90']) k.l(d, a, 9);
      for (const [x, y] of [[14, 62], [25, 73], [89, 53], [76, 74], [43, 78], [58, 78]] as const) k.f(el(x, y, 2.2), b);
      k.v('M50 6C82 6 82 38 70 50Q66 62 50 62Q34 62 30 50C18 38 18 6 50 6Z', a, { sombra: 9 });
      k.f(el(38, 18, 5, 3.4, -30), b).f(el(64, 20, 3.4), b).f(el(58, 13, 2.4), b);
      k.ojo(40, 43, 6.5).ojo(60, 43, 6.5).t('M33 35L45 38M67 35L55 38', TINTA, 3);
    },
  },
  estrella: {
    a: { cab: [50, 8, 12], cara: [50, 52], boca: [50, 66], mano: [92, 40], lomo: [50, 50], torso: [50, 54, 20, 20] },
    pinta(k, a, b) {
      k.v('M50 6Q58 8 61 36Q90 34 94 42Q92 50 69 60Q80 84 74 90Q64 92 50 74Q36 92 26 90Q20 84 31 60Q8 50 6 42Q10 34 39 36Q42 8 50 6Z', a, { sombra: 6 });
      for (const [x, y] of [[50, 16], [50, 26], [84, 43], [73, 47], [71, 82], [64, 73], [29, 82], [36, 73], [16, 43], [27, 47]] as const) k.f(el(x, y, 2.7), b);
      k.ojo(50, 52, 9, b);
      k.dientes(42, 66, 58, 66, 4, 4);
    },
  },
  caracol: {
    a: { cab: [82, 34, 16], cara: [84, 44], boca: [90, 72], mano: [88, 66], lomo: [40, 24], torso: [42, 48, 28, 26] },
    pinta(k, a, b) {
      k.v('M6 88Q24 72 60 76Q70 74 74 58Q86 48 95 60Q98 78 86 88Z', b);
      k.l('M80 58L76 40', b, 4.5).l('M88 58L92 40', b, 4.5).ojo(76, 38, 5).ojo(92, 38, 5);
      k.v('M14 72C2 40 26 14 50 18C80 22 78 66 58 76C44 82 20 82 14 72Z', a, { sombra: 8 });
      k.t('M60 72C76 50 58 26 42 30C24 34 22 60 38 64C52 66 56 48 46 44C38 42 36 52 41 54', TINTA, 3.4);
      k.t('M22 44L30 46M30 26L36 32M52 20L50 28M68 34L61 38', oscuro(a, 0.4), 2.4).t('M84 74Q90 76 93 72', TINTA, 2.4);
    },
  },
  gota: {
    a: { cab: [50, 18, 30], cara: [54, 46], boca: [54, 64], mano: [88, 56], lomo: [32, 38], torso: [50, 58, 30, 26] },
    pinta(k, a, b) {
      k.v('M6 88Q4 78 16 76Q24 74 20 58C14 32 28 14 52 14C80 14 88 38 80 60Q78 74 88 76Q98 80 94 88Q84 94 76 88Q68 82 62 90Q54 97 46 90Q38 82 30 90Q18 95 6 88Z', a, { sombra: 10 });
      // Dentro flota lo que no terminó de digerir.
      k.l('M30 72L46 80', b, 4).f(el(29, 70, 3.4), b).f(el(31, 74.5, 3.4), b).f(el(46, 78, 3.4), b).f(el(45, 82, 3.4), b);
      k.f(el(34, 30, 6, 12, 28), claro(a, 0.75)).f(el(27, 48, 3), claro(a, 0.75));
      k.t(el(70, 74, 5), claro(a, 0.6), 2).t(el(62, 25, 3.4), claro(a, 0.6), 2);
      k.ojo(45, 44, 7, claro(b, 0.3)).ojo(66, 42, 5, claro(b, 0.3));
      k.f('M38 58Q54 52 72 56Q74 72 56 72Q40 72 38 58Z', NEGRO).f('M46 70Q56 64 67 69Q60 72 56 72Z', '#7c2f45').dientes(41, 57, 70, 55.5, 5, 6);
    },
  },
  farol: {
    a: { cab: [50, 14, 24], cara: [50, 46], boca: [50, 58], mano: [84, 58], lomo: [50, 36], torso: [50, 48, 22, 22] },
    pinta(k, a, b) {
      k.l('M40 72L30 80L32 90', a, 5).l('M60 72L70 80L68 90', a, 5).l('M30 48L16 58L18 68', a, 5).l('M70 48L84 54L84 64', a, 5);
      k.brillo(50, 46, 44, b, 0.6);
      k.v('M30 28H70L74 68H26Z', mezcla(b, '#2a2416', 0.55), { sombra: 0, luz: 0 });
      k.llama(50, 66, 38, b);
      k.ojo(43, 53, 3.6, '#2a0d05', false).ojo(57, 53, 3.6, '#2a0d05', false).f(el(50, 61, 4, 2.6), '#2a0d05');
      k.l('M30 28L26 68', a, 4).l('M70 28L74 68', a, 4);
      k.v(rec(22, 66, 56, 9, 3), a).v('M24 30Q32 14 50 14Q68 14 76 30Z', a);
      k.t('M42 13Q50 0 58 13', TINTA, 7).t('M42 13Q50 0 58 13', a, 3.4);
    },
  },
  espejo: {
    a: { cab: [50, 6, 26], cara: [50, 42], boca: [50, 58], mano: [80, 60], lomo: [50, 40], torso: [50, 42, 26, 34], flota: true },
    pinta(k, a, b) {
      k.v('M44 78L38 90H62L56 78Z', a);
      k.v(el(50, 43, 30, 38), a, { sombra: 7 });
      for (const [x, y] of [[50, 6], [20, 43], [80, 43], [30, 15], [70, 15], [28, 70], [72, 70]] as const) k.v(el(x, y, 4.5), a, { sombra: 2, luz: 2, raya: false });
      k.v(el(50, 43, 21, 29), b, { sombra: 0, luz: 0 }).f('M36 62L62 18L70 30L46 70Z', claro(b, 0.6));
      k.f('M32 43Q50 26 68 43Q50 60 32 43Z', TINTA).f('M36 43Q50 31 64 43Q50 55 36 43Z', '#f4f0dc').f(el(50, 43, 7), oscuro(a, 0.2)).f(el(50, 43, 3.4), TINTA).f(el(48, 41, 1.6), '#fff');
      k.t('M58 60L62 66L59 71M58 60L66 58', TINTA, 1.8);
    },
  },
  cristal: {
    a: { cab: [52, 6, 18], cara: [50, 58], boca: [50, 70], mano: [86, 44], lomo: [36, 40], torso: [50, 60, 26, 26] },
    pinta(k, a, b) {
      k.brillo(50, 50, 46, a, 0.35);
      k.v(poli(20, 88, 6, 56, 14, 38, 34, 84), b, { sombra: 4 }).v(poli(80, 88, 94, 52, 84, 32, 64, 84), b, { sombra: 4 });
      k.v(poli(28, 88, 24, 34, 34, 18, 46, 40, 44, 88), a, { sombra: 5 });
      k.v(poli(40, 90, 38, 30, 52, 4, 66, 26, 70, 90), a, { sombra: 0, luz: 0 });
      k.f(poli(52, 4, 66, 26, 70, 90, 55, 90, 54, 34), oscuro(a, 0.42)).f(poli(52, 4, 38, 30, 54, 34), claro(a, 0.7));
      k.t('M54 34L55 88', claro(a, 0.6), 1.6).ojo(48, 58, 5, '#fff3c0').ojo(62, 58, 5, '#fff3c0').t('M42 49L52 53M69 49L59 53', TINTA, 3);
      k.f(poli(48, 70, 62, 70, 55, 78), NEGRO);
    },
  },
  ave: {
    a: { cab: [62, 8, 18], cara: [66, 20], boca: [84, 26], mano: [90, 28], lomo: [34, 44], torso: [44, 54, 24, 18] },
    pinta(k, a, b) {
      k.l('M44 70L42 88L52 88', '#d98a3a', 4).l('M54 70L56 88L66 88', '#d98a3a', 4);
      k.v('M30 62L2 78L10 60L4 52L26 48Z', b);
      k.v('M52 22Q56 8 68 10Q80 12 78 26Q72 34 72 48Q70 74 44 74Q20 72 20 52Q34 42 48 44Q54 36 52 22Z', a, { sombra: 7 });
      k.v('M24 50Q40 40 58 52Q54 68 34 66L16 68Q18 58 24 50Z', b, { sombra: 5 }).t('M28 58L46 58M26 63L42 62', oscuro(b), 2);
      k.v('M76 16Q92 18 98 28Q96 34 92 33Q88 26 76 27Z', '#e8a04a', { sombra: 3 }).ojo(68, 19, 4.4);
    },
  },
  rata: {
    a: { cab: [74, 40, 20], cara: [80, 56], boca: [94, 66], mano: [80, 86], lomo: [40, 42], torso: [44, 64, 28, 18] },
    pinta(k, a, b) {
      k.t('M20 74C-2 74 2 44 18 46C28 48 20 60 14 56', TINTA, 7).t('M20 74C-2 74 2 44 18 46C28 48 20 60 14 56', b, 3.6);
      k.l('M34 78L30 88L38 88', b, 4).l('M66 78L70 88L78 88', b, 4);
      k.v(el(68, 44, 9, 10), b).f(el(69, 45, 5, 6), oscuro(b, 0.3));
      k.v('M14 74C12 48 36 40 56 46Q74 42 84 54L98 66Q92 76 74 76Q60 86 34 84Q18 84 14 74Z', a, { sombra: 8 });
      k.v(el(78, 45, 8, 9), b).f(el(79, 46, 4.4, 5.4), oscuro(b, 0.3));
      k.f(el(97, 66, 3.6), '#2a1118').ojo(84, 59, 4.4, '#ff8a5a').t('M88 70L98 76M86 72L94 80', claro(a), 1.4);
      k.f(rec(86, 72, 5, 6), '#f6efd9').t('M26 58l5 5M38 52l5 5M36 66l5 5M50 60l5 5', oscuro(a), 2.2);
    },
  },
  escafandra: {
    a: { cab: [50, 4, 34], cara: [52, 28], boca: [52, 40], mano: [84, 66], lomo: [32, 54], torso: [50, 64, 22, 16] },
    pinta(k, a, b) {
      k.l('M41 78V88', b, 12).l('M60 78V88', b, 12).v(rec(30, 84, 20, 8, 3), oscuro(a, 0.35), { sombra: 2 }).v(rec(52, 84, 20, 8, 3), oscuro(a, 0.35), { sombra: 2 });
      k.l('M32 58Q18 62 18 74', b, 11).l('M68 58Q82 60 84 70', b, 11).v(el(18, 77, 6), a, { sombra: 2 }).v(el(85, 74, 6), a, { sombra: 2 });
      k.v('M30 54H70L73 82H27Z', b);
      k.v('M24 58Q26 46 50 46Q74 46 76 58Q50 68 24 58Z', a, { sombra: 4 });
      k.v(el(50, 28, 25, 24), a, { sombra: 8 });
      k.v(el(25, 29, 6, 8), a, { sombra: 3 });
      k.f(el(55, 29, 16), TINTA).v(el(55, 29, 13.5), '#0f2836', { sombra: 0, luz: 0 }).f(el(51, 25, 4, 6, 30), 'rgba(180,230,245,.55)');
      k.f(el(52, 31, 2.6), '#9affe0').f(el(61, 31, 2.6), '#9affe0').t('M55 13V20M55 38V45M39 29H44M66 29H71', oscuro(a, 0.2), 2.6);
      for (const x of [34, 44, 56, 66]) k.f(el(x, 56, 1.8), claro(a, 0.6));
    },
  },
  engranaje: {
    a: { cab: [50, 6, 26], cara: [50, 46], boca: [50, 62], mano: [88, 60], lomo: [50, 40], torso: [50, 48, 26, 26] },
    pinta(k, a, b) {
      k.l('M40 76L36 89H28', b, 6).l('M60 76L64 89H72', b, 6);
      let d = '';
      for (let i = 0; i < 10; i++) {
        for (const [g, r] of [[-11, 31], [-7, 42], [7, 42], [11, 31]] as const) {
          const t = ((i * 36 + g) * Math.PI) / 180;
          d += `${d ? 'L' : 'M'}${50 + Math.cos(t) * r} ${47 + Math.sin(t) * r}`;
        }
      }
      k.v(d + 'Z', a, { sombra: 6 });
      k.v(el(50, 47, 23), oscuro(a, 0.25), { sombra: 0, luz: 0 }).v(el(50, 47, 17), b, { sombra: 4 });
      k.ojo(50, 45, 9).t('M37 35L62 38', TINTA, 4.5);
      for (const g of [30, 102, 174, 246, 318]) k.f(el(50 + Math.cos(g / 57.3) * 27, 47 + Math.sin(g / 57.3) * 27, 2), claro(a, 0.7));
    },
  },
  caldera: {
    a: { cab: [50, 16, 34], cara: [50, 38], boca: [50, 62], mano: [90, 62], lomo: [30, 34], torso: [50, 52, 30, 28] },
    pinta(k, a, b) {
      k.l('M34 78V88H26', b, 7).l('M66 78V88H74', b, 7).l('M20 50Q6 54 10 70', b, 7).l('M80 50Q96 54 90 68', b, 7);
      k.v(rec(62, 2, 13, 22, 2), b).v(rec(59, 0, 19, 7, 2), b, { sombra: 2 });
      k.v('M18 52Q18 16 50 16Q82 16 82 52Q82 82 50 82Q18 82 18 52Z', a, { sombra: 9 });
      k.t('M20 44Q50 52 80 44', oscuro(a, 0.6), 3);
      for (const x of [27, 38, 50, 62, 73]) k.f(el(x, 45.5 + (x === 50 ? 2 : 0), 2), claro(a, 0.7));
      k.ojo(39, 34, 5.5, '#ffb04a').ojo(61, 34, 5.5, '#ffb04a').t('M31 25L44 29M69 25L56 29', TINTA, 3.4);
      k.f(rec(30, 54, 40, 20, 8), TINTA).f(rec(33, 57, 34, 14, 6), '#ff7a22').f(rec(38, 62, 24, 9, 4), '#ffd35a');
      k.t('M40 56V73M50 56V73M60 56V73', TINTA, 4);
    },
  },
  automata: {
    a: { cab: [52, 10, 24], cara: [54, 25], boca: [54, 36], mano: [86, 50], lomo: [28, 54], torso: [50, 58, 18, 17] },
    pinta(k, a, b) {
      k.t('M34 56H18', TINTA, 8).t('M34 56H18', b, 4).v('M18 56C4 40 4 56 10 56C4 56 4 72 18 56Z', b, { sombra: 2 });
      k.l('M42 74V88', b, 7).l('M60 74V88', b, 7).v(rec(34, 84, 16, 7, 2), a, { sombra: 2 }).v(rec(54, 84, 16, 7, 2), a, { sombra: 2 });
      k.l('M34 48L26 62L30 72', b, 6).l('M68 48L80 56L86 46', b, 6);
      k.v(rec(33, 42, 36, 34, 6), a, { sombra: 7 });
      k.v(el(51, 59, 10), '#f1e4c0', { sombra: 0, luz: 0 }).t('M51 59V52M51 59L57 62', TINTA, 2.4);
      k.l('M51 42V38', b, 8).v('M36 38V20Q36 10 52 10Q68 10 68 20V38Z', a, { sombra: 5 });
      k.ojo(46, 24, 5, '#8af0ff', false).ojo(61, 24, 5, '#8af0ff', false).f(rec(42, 32, 22, 5), NEGRO).t('M47 32V37M53 32V37M59 32V37', claro(a), 1.6);
      k.f(el(86, 46, 5.5), TINTA).f(el(86, 46, 3.4), b);
    },
  },
  torreta: {
    a: { cab: [48, 24, 24], cara: [52, 40], boca: [84, 38], mano: [84, 38], lomo: [28, 40], torso: [46, 42, 20, 14] },
    pinta(k, a, b) {
      k.l('M46 56L20 89', b, 6).l('M50 56L80 89', b, 6).l('M48 56V89', b, 6);
      k.v(el(48, 58, 13, 7), b);
      k.t('M60 40H92', TINTA, 9).t('M60 40H92', '#cfd6da', 4.5).v(poli(84, 28, 99, 40, 84, 52, 88, 40), '#cfd6da', { sombra: 3 });
      k.v('M20 30Q22 24 32 24H58L68 32V48L58 56H30Q20 54 20 46Z', a, { sombra: 7 });
      k.t('M66 18Q78 40 66 62', TINTA, 8).t('M66 18Q78 40 66 62', b, 4).t('M66 18L30 40L66 62', claro(b), 1.6);
      k.ojo(42, 40, 7.5, '#ff7a5a');
      for (const [x, y] of [[27, 31], [27, 49], [56, 49], [56, 31]] as const) k.f(el(x, y, 2), claro(a, 0.7));
    },
  },
  coral: {
    a: { cab: [50, 10, 16], cara: [50, 62], boca: [50, 74], mano: [88, 32], lomo: [44, 40], torso: [50, 68, 16, 18] },
    pinta(k, a, b) {
      for (const d of ['M50 86V44Q50 30 44 14', 'M48 58Q30 54 24 36Q22 26 26 18', 'M26 42Q14 42 10 32', 'M52 56Q72 54 76 36Q78 24 72 16', 'M76 40Q88 42 92 28', 'M50 44Q60 36 58 24']) k.l(d, a, 10);
      for (const [x, y] of [[44, 12], [26, 16], [9, 30], [72, 14], [92, 26], [58, 22]] as const) k.v(el(x, y, 5.5), b, { sombra: 2, luz: 2, raya: false });
      k.v('M30 90Q32 60 50 56Q68 60 70 90Z', a, { sombra: 6 });
      k.ojo(43, 68, 5).ojo(57, 68, 5).f('M41 78Q50 86 59 78Q50 81 41 78Z', NEGRO);
    },
  },
  anemona: {
    a: { cab: [50, 16, 40], cara: [50, 64], boca: [50, 74], mano: [92, 34], lomo: [50, 40], torso: [50, 70, 22, 20] },
    pinta(k, a, b) {
      for (const [x0, x1, y1] of [[30, 4, 36], [35, 16, 18], [42, 33, 8], [50, 52, 4], [58, 69, 10], [65, 86, 20], [70, 97, 38]] as const) {
        k.l(`M${x0} 52Q${x0 + (x1 - x0) * 0.2} ${y1 + 12} ${x1} ${y1}`, b, 7).v(el(x1, y1, 4.6), claro(b, 0.5), { sombra: 1, luz: 1, raya: false });
      }
      k.v('M26 50Q50 40 74 50L70 74Q74 86 82 90H18Q26 86 30 74Z', a, { sombra: 8 });
      k.v(el(50, 50, 24, 7), oscuro(a, 0.35), { sombra: 0, luz: 0 });
      k.ojo(42, 65, 5).ojo(58, 65, 5).f(el(50, 76, 6, 4), NEGRO).dientes(45, 73, 55, 73, 3, 3);
    },
  },
  hongo: {
    a: { cab: [50, 8, 44], cara: [50, 62], boca: [50, 74], mano: [78, 72], lomo: [50, 30], torso: [50, 70, 15, 18] },
    pinta(k, a, b) {
      k.v('M36 50Q38 72 30 88Q50 94 70 88Q62 72 64 50Z', b, { sombra: 6 });
      k.v('M6 48C6 -6 94 -6 94 48Q82 58 50 56Q18 58 6 48Z', a, { sombra: 9 });
      k.t('M16 52Q50 60 84 52', oscuro(a, 0.6), 2.4);
      for (const [x, y, r] of [[30, 28, 7], [54, 18, 6], [74, 34, 7], [50, 40, 4.5], [18, 42, 3.4]] as const) k.f(el(x, y, r + 1.4, r * 0.8 + 1.4), oscuro(a, 0.4)).f(el(x, y, r, r * 0.8), claro(b, 0.5));
      k.ojo(43, 66, 4.6).ojo(57, 66, 4.6).f(el(50, 76, 4.4, 3), NEGRO);
    },
  },
  sirena: {
    a: { cab: [54, 6, 24], cara: [57, 21], boca: [58, 29], mano: [88, 34], lomo: [40, 44], torso: [54, 48, 13, 14] },
    pinta(k, a, b) {
      k.v('M42 12Q20 26 30 58Q38 66 44 52Z', b);
      k.v('M44 54Q28 74 48 82Q66 88 78 78L74 70Q62 74 58 68Q66 62 66 52Z', b, { sombra: 6 });
      k.v('M74 74Q80 54 96 58Q90 66 92 72Q98 80 94 90Q80 90 74 74Z', b);
      for (const [x, y] of [[48, 62], [56, 62], [46, 70], [54, 73], [64, 79]] as const) k.t(`M${x - 3} ${y}q3 4 6 0`, oscuro(b), 2);
      k.l('M46 42Q34 48 38 60', a, 6).l('M64 42Q78 46 86 34', a, 6).f(poli(84, 30, 96, 22, 90, 34, 96, 34, 88, 40), a);
      k.v('M44 40Q54 34 66 40L64 58Q54 64 45 56Z', a).f(el(50, 46, 4.4, 4), b).f(el(60, 46, 4.4, 4), b);
      k.v(el(55, 22, 13, 14), a, { sombra: 4 });
      k.v('M42 26Q38 4 56 4Q72 6 70 20Q60 18 54 12Q50 22 42 26Z', b, { sombra: 4 });
      k.ojo(52, 23, 3.4).ojo(63, 23, 3.4).f(el(58, 31, 4, 3), NEGRO).dientes(55, 29, 61, 29, 3, 2.4);
    },
  },
  rape: {
    a: { cab: [48, 22, 30], cara: [58, 40], boca: [78, 62], mano: [46, 82], lomo: [34, 30], torso: [46, 54, 34, 28], flota: true },
    pinta(k, a, b) {
      k.brillo(88, 14, 22, '#ffe98a', 0.85);
      k.t('M44 28Q58 2 86 12', TINTA, 6).t('M44 28Q58 2 86 12', a, 3).f(el(88, 14, 6), '#fff6c0').t(el(88, 14, 6), TINTA, 2);
      k.v('M18 54L2 34L6 56L2 78L20 64Z', b).v('M40 76Q34 92 50 90L56 78Z', b);
      k.v('M12 58C14 28 46 18 70 32Q84 38 88 48L64 56L90 74Q70 90 42 84Q14 80 12 58Z', a, { sombra: 8 });
      k.f('M88 48Q68 50 60 58Q72 72 90 74Q84 62 88 48Z', '#3a0d18').t('M88 48Q68 50 60 58Q72 72 90 74', TINTA, 2.6);
      k.dientes(86, 48, 62, 57, 5, 9).dientes(66, 63, 89, 74, 5, -9).ojo(58, 40, 5.5);
      k.f(el(28, 46, 3), oscuro(a)).f(el(36, 66, 4), oscuro(a)).f(el(24, 62, 2.4), oscuro(a));
    },
  },
  calamar: {
    a: { cab: [50, 2, 20], cara: [50, 54], boca: [50, 64], mano: [90, 82], lomo: [50, 26], torso: [50, 32, 16, 26], flota: true },
    pinta(k, a, b) {
      k.l('M40 62Q18 66 14 86', b, 4.5).v(el(13, 87, 5, 7, 20), b, { sombra: 2 }).l('M60 62Q82 66 88 84', b, 4.5).v(el(89, 85, 5, 7, -20), b, { sombra: 2 });
      for (const [x, c] of [[40, -8], [46, 4], [54, -4], [60, 8]] as const) k.l(`M${x} 60Q${x + c} 74 ${x + c * 0.4} 91`, a, 6);
      k.v('M50 2L78 28Q66 34 50 30Q34 34 22 28Z', b);
      k.v('M50 4Q68 26 64 52Q50 60 36 52Q32 26 50 4Z', a, { sombra: 7 });
      k.v('M36 50Q50 44 64 50Q66 66 50 68Q34 66 36 50Z', a, { sombra: 4 });
      k.ojo(41, 56, 5.5).ojo(59, 56, 5.5).f(el(46, 26, 2.4), b).f(el(54, 34, 2.8), b).f(el(45, 40, 2), b);
    },
  },
  ojo: {
    a: { cab: [50, 10, 36], cara: [54, 42], boca: [50, 66], mano: [84, 74], lomo: [30, 40], torso: [50, 42, 32, 32], flota: true },
    pinta(k, a, b) {
      for (const d of ['M34 68Q24 82 32 92', 'M46 72Q42 84 50 95', 'M58 72Q66 82 60 93', 'M68 66Q80 76 76 88']) k.l(d, b, 4.5);
      k.v(el(50, 42, 34), '#ece3cf', { sombra: 9 });
      k.t('M18 40Q28 38 32 44M22 54Q32 52 34 58M26 24Q34 28 36 24M50 74Q50 66 44 64M80 56Q72 58 70 64', '#b8403f', 2);
      k.v(el(57, 42, 19), a, { sombra: 5, luz: 4 }).t('M57 26V32M57 52V58M41 42H47M67 42H73M46 31L50 35M68 53L64 49M46 53L50 49M68 31L64 35', claro(a, 0.6), 2);
      k.f(el(58, 42, 9.5), TINTA).f(el(53, 36, 4), '#fff');
      k.v('M16 38Q22 6 52 7Q80 8 85 36Q66 20 50 22Q30 22 16 38Z', b, { sombra: 4 });
    },
  },
  raya: {
    a: { cab: [50, 16, 22], cara: [50, 30], boca: [50, 40], mano: [90, 50], lomo: [50, 44], torso: [50, 44, 24, 20], flota: true },
    pinta(k, a, b) {
      k.t('M50 64Q42 80 56 96', TINTA, 7).t('M50 64Q42 80 56 96', b, 3.4);
      k.v('M42 20Q50 12 58 20Q80 24 98 54Q78 50 66 62Q58 74 50 74Q42 74 34 62Q22 50 2 54Q20 24 42 20Z', a, { sombra: 7 });
      k.v('M40 22L34 8Q44 10 45 20Z', a, { sombra: 2 }).v('M60 22L66 8Q56 10 55 20Z', a, { sombra: 2 });
      for (const [x, y, r] of [[28, 42, 4], [72, 42, 4], [38, 52, 3], [62, 52, 3], [50, 60, 3.4], [18, 47, 2.4], [82, 47, 2.4]] as const) k.f(el(x, y, r), b);
      k.t('M50 36V54', oscuro(a), 2.6).ojo(41, 28, 4.5).ojo(59, 28, 4.5);
    },
  },
  tiburon: {
    a: { cab: [62, 26, 24], cara: [74, 42], boca: [84, 58], mano: [54, 82], lomo: [42, 28], torso: [50, 52, 34, 18], flota: true },
    pinta(k, a, b) {
      k.v('M22 52L2 22Q0 44 8 54Q4 64 6 78Q18 70 24 58Z', a);
      k.v('M38 36Q44 8 60 10Q54 24 62 36Z', a).v('M50 66Q46 88 32 88Q40 78 40 66Z', a);
      k.v('M14 54Q36 26 70 30Q92 34 99 46Q92 50 90 56Q80 70 58 72Q30 72 14 54Z', a, { sombra: 0 });
      k.f('M18 56Q48 60 88 52Q84 70 58 70.5Q34 70 18 56Z', b).t('M62 42Q58 50 62 58M56 43Q52 50 56 58M50 44Q46 50 50 57', TINTA, 2.4);
      k.f('M92 53Q80 54 72 61Q80 68 87 61Z', '#4a0f1a').dientes(91, 53, 74, 60, 4, 5).ojo(78, 42, 4, '#ffd36a');
    },
  },
  esqueleto: {
    a: { cab: [52, 4, 26], cara: [54, 22], boca: [55, 34], mano: [88, 46], lomo: [46, 50], torso: [50, 56, 15, 13] },
    pinta(k, a, b) {
      k.l('M43 76L40 89H34', a, 4).l('M57 76L62 89H69', a, 4);
      k.l('M34 46L20 57L24 70', a, 4).l('M66 46L79 57L88 46', a, 4);
      k.t('M24 70L19 76M24 70L25 78M24 70L30 75M88 46L86 38M88 46L92 39M88 46L96 43', TINTA, 5).t('M24 70L19 76M24 70L25 78M24 70L30 75M88 46L86 38M88 46L92 39M88 46L96 43', a, 2.2);
      k.f('M35 46Q50 40 65 46L62 68Q50 74 38 68Z', NEGRO).l('M50 42V74', a, 4);
      for (const [y, w] of [[49, 16], [57, 15], [65, 12]] as const) k.t(`M${50 - w} ${y + 3}Q${50 - w} ${y - 3} 50 ${y - 1}Q${50 + w} ${y - 3} ${50 + w} ${y + 3}`, TINTA, 6.4).t(`M${50 - w} ${y + 3}Q${50 - w} ${y - 3} 50 ${y - 1}Q${50 + w} ${y - 3} ${50 + w} ${y + 3}`, a, 3);
      k.v('M37 72Q50 67 63 72L58 80H54L50 76L46 80H42Z', a, { sombra: 3 }).v('M32 42Q50 36 68 42L70 48Q50 42 30 48Z', b, { sombra: 2 });
      k.v('M34 20Q34 3 53 3Q73 4 72 22Q72 30 65 32V41H44V32Q34 30 34 20Z', a, { sombra: 6 });
      k.f(el(47, 21, 6, 7), NEGRO).f(el(63, 21, 5.6, 7), NEGRO).f(el(48, 22, 2.4), b).f(el(64, 22, 2.4), b).f(poli(55, 26, 59, 26, 57, 31), NEGRO);
      k.t('M45 34.5H64M49 33V39M54 33V39M59 33V39', NEGRO, 1.8);
    },
  },
  sombra: {
    a: { cab: [50, 8, 30], cara: [52, 32], boca: [52, 46], mano: [92, 40], lomo: [44, 44], torso: [50, 56, 24, 24], flota: true },
    pinta(k, a0, b) {
      const a = oscuro(a0, 0.45);
      k.brillo(50, 50, 54, a0, 0.5);
      for (const s of [-1, 1]) {
        const x = (v: number) => 50 + s * v;
        k.l(`M${x(16)} 50Q${x(38)} 56 ${x(38)} 34`, a, 7);
        for (const [d, h] of [[-9, 18], [-2, 13], [6, 16]] as const) k.t(`M${x(38)} 34Q${x(38 + d)} 28 ${x(38 + d * 1.1)} ${h}`, TINTA, 7.4).t(`M${x(38)} 34Q${x(38 + d)} 28 ${x(38 + d * 1.1)} ${h}`, a, 3.6).f(poli(x(36 + d * 1.1), h + 3, x(38 + d * 1.1), h - 5, x(40 + d * 1.1), h + 3), claro(b, 0.3));
      }
      k.v('M34 6Q40 16 50 14Q62 16 70 4Q78 22 73 36Q80 60 74 72Q78 88 90 92Q74 96 64 84Q62 94 54 97Q50 90 46 84Q40 94 28 95Q32 86 28 80Q22 90 8 88Q24 76 26 54Q22 22 34 6Z', a, { sombra: 6, luz: 3 });
      k.brillo(52, 33, 20, b, 0.5).f('M34 26L49 34Q44 42 37 37Z', b).f('M70 26L55 34Q60 42 67 37Z', b);
      k.f('M36 47Q52 68 68 47Q52 55 36 47Z', b).t('M42 51V55M48 53V59M54 53V59M60 52V57', a, 2);
    },
  },
  isopodo: {
    a: { cab: [78, 34, 22], cara: [84, 54], boca: [90, 68], mano: [92, 74], lomo: [42, 28], torso: [42, 54, 32, 22] },
    pinta(k, a, b) {
      for (let i = 0; i < 7; i++) k.l(`M${18 + i * 9} 70L${12 + i * 9.6} 89`, b, 4);
      k.v('M14 72L1 62L3 80Z', b);
      for (let i = 0; i < 6; i++) {
        const h = 24 + Math.sin(((i + 1.2) / 7) * Math.PI) * 20;
        const x = 8 + i * 10.5;
        k.v(`M${x} 76Q${x - 2} ${76 - h * 0.9} ${x + 11} ${72 - h}Q${x + 21} ${76 - h * 0.8} ${x + 18} 78Q${x + 9} 82 ${x} 76Z`, i % 2 ? a : mezcla(a, b, 0.35), { sombra: 4, luz: 4 });
      }
      k.l('M84 46Q86 28 76 18', b, 3).l('M92 48Q100 36 98 22', b, 3);
      k.v('M66 58Q68 42 84 42Q99 46 98 62Q96 78 80 78Q66 76 66 58Z', a, { sombra: 6 });
      k.ojo(78, 57, 5.5, '#c8ff9a', false).ojo(91, 57, 4.6, '#c8ff9a', false).t('M80 68L84 74M87 69L87 75M94 67L91 73', TINTA, 3.2);
    },
  },
  almeja: {
    a: { cab: [50, 8, 40], cara: [50, 54], boca: [50, 66], mano: [88, 56], lomo: [50, 26], torso: [50, 50, 34, 28] },
    pinta(k, a, b) {
      k.v('M10 58Q4 16 26 12Q32 4 42 9Q50 2 58 9Q68 4 74 12Q96 16 90 58Z', a, { sombra: 7 });
      k.t('M50 12V52M34 14L40 52M66 14L60 52M20 26L28 54M80 26L72 54', oscuro(a), 2.6);
      k.f('M12 56Q50 30 88 56Q50 84 12 56Z', TINTA).f('M16 57Q50 36 84 57Q50 78 16 57Z', '#6d2340');
      k.brillo(50, 56, 22, b, 0.8).v(el(50, 55, 10), claro(b, 0.3), { sombra: 4 }).f(el(52, 56, 4), TINTA);
      k.v('M8 62Q28 76 50 76Q72 76 92 62Q92 84 74 88Q50 94 26 88Q8 84 8 62Z', a, { sombra: 6 });
      k.t('M50 78V90M34 76L36 88M66 76L64 88', oscuro(a), 2.6);
      k.dientes(12, 56, 38, 45, 3, 8).dientes(62, 45, 88, 56, 3, 8).dientes(14, 65, 40, 75, 3, -8).dientes(60, 75, 86, 65, 3, -8);
    },
  },
  mueble: {
    a: { cab: [50, 12, 46], cara: [50, 34], boca: [50, 54], mano: [90, 62], lomo: [50, 30], torso: [50, 60, 34, 24] },
    pinta(k, a, b) {
      k.l('M24 82L18 90', a, 7).l('M76 82L82 90', a, 7);
      k.f(rec(16, 38, 68, 26), '#4a0f1a').t(rec(16, 38, 68, 26), TINTA, 4);
      k.v('M10 44L18 16Q50 4 82 16L90 44Z', a, { sombra: 6 }).t('M30 13L26 43M70 13L74 43', b, 5);
      k.v(rec(12, 58, 76, 28, 3), a, { sombra: 7 }).t('M28 60V85M72 60V85', b, 5);
      k.dientes(14, 45, 86, 45, 7, 10).dientes(16, 58, 84, 58, 6, -9);
      k.v('M44 56Q58 48 62 62Q68 82 58 86Q50 84 52 74Q52 64 44 56Z', '#c4475a', { sombra: 4 });
      k.ojo(38, 28, 6).ojo(62, 28, 6).v(rec(30, 66, 10, 11, 2), b, { sombra: 2 }).f(el(35, 71, 2), TINTA);
    },
  },
  langosta: {
    a: { cab: [50, 19, 18], cara: [50, 34], boca: [50, 42], mano: [84, 14], lomo: [50, 54], torso: [50, 54, 14, 18] },
    pinta(k, a, b) {
      for (const s of [-1, 1]) {
        const x = (v: number) => 50 + s * v;
        for (let i = 0; i < 3; i++) k.l(`M${x(10)} ${50 + i * 7}L${x(26)} ${50 + i * 9}L${x(30)} ${60 + i * 10}`, a, 4);
        k.l(`M${x(10)} 42Q${x(28)} 44 ${x(30)} 32`, a, 7);
        k.v(`M${x(28)} 36Q${x(14)} 20 ${x(24)} 2Q${x(28)} 10 ${x(30)} 16Q${x(34)} 6 ${x(42)} 4Q${x(50)} 28 ${x(28)} 36Z`, b, { sombra: 5 });
        k.t(`M${x(4)} 26Q${x(8)} 8 ${x(6)} 0`, TINTA, 4).t(`M${x(4)} 26Q${x(8)} 8 ${x(6)} 0`, claro(a), 1.6);
      }
      k.v('M50 78L28 84Q30 96 42 94L50 88L58 94Q70 96 72 84Z', b);
      for (const [y, w] of [[80, 9], [72, 11], [64, 13]] as const) k.v(el(50, y, w, 6), a, { sombra: 3 });
      k.v('M50 22Q66 28 65 50Q62 64 50 64Q38 64 35 50Q34 28 50 22Z', a, { sombra: 6 });
      k.t('M50 44V60', oscuro(a), 2.4).ojo(43, 33, 4).ojo(57, 33, 4);
    },
  },
  manos: {
    a: { cab: [50, 2, 20], cara: [50, 38], boca: [50, 60], mano: [84, 30], lomo: [50, 50], torso: [50, 66, 26, 20] },
    pinta(k, a, b) {
      k.v(el(50, 84, 45, 10), b, { sombra: 4 }).t(el(50, 84, 33, 6), oscuro(b, 0.4), 2);
      const mano = (x: number, y: number, e: number, g: number, s: number, ojo: boolean) =>
        k.con((c) => {
          c.translate(x, y);
          c.rotate(g);
          c.scale(e * s, e);
          k.v('M-8 14L-10 50H10L8 14Z', a, { sombra: 4 });
          // Dedos separados y torcidos, con uña: que no parezcan un cactus.
          for (const [bx, mx, my, px, py] of [[-10, -17, -16, -13, -28], [-3.5, -7, -22, -4, -38], [4, 4, -22, 8, -38], [11, 15, -16, 20, -27]] as const) {
            k.l(`M${bx} -2Q${mx} ${my} ${px} ${py}`, a, 5).f(el(px, py - 0.8, 2, 2.8), '#f1e6cf');
          }
          k.l('M10 8Q22 6 25 -6', a, 5.4).f(el(25, -7, 2, 2.8), '#f1e6cf');
          k.v('M-14 -4Q0 -10 15 -4Q17 12 8 19H-8Q-17 10 -14 -4Z', a, { sombra: 5 });
          if (ojo) k.ojo(0, 5, 6.5, b);
          else k.t('M-7 4Q0 8 8 2M-6 9Q0 12 6 9', oscuro(a, 0.6), 2);
        });
      mano(19, 52, 0.72, -0.3, -1, false);
      mano(81, 52, 0.72, 0.3, 1, false);
      mano(50, 42, 1, 0.04, 1, true);
      k.t('M22 88Q50 97 78 88', claro(b), 2.4);
    },
  },
};

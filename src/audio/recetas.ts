// Recetas de los efectos: datos puros que `grafo.ts` convierte en nodos.

export type Par = readonly [inicio: number, fin: number];
export interface Capa {
  /** Onda del oscilador, o ruido filtrado. */
  o: 'sine' | 'square' | 'sawtooth' | 'triangle' | 'ruido';
  /** Barrido de frecuencia; en el ruido, del filtro. */
  f: Par;
  dur: number;
  g: number;
  /** Segundos de espera y de ataque. */
  en?: number;
  atq?: number;
  filtro?: { tipo: BiquadFilterType; f: Par; q?: number };
  /** Modulación de frecuencia: razón respecto a la portadora e índice. */
  fm?: { razon: number; indice: number };
  q?: number;
}
export interface Receta {
  capas: readonly Capa[];
  /** Envío a la reverberación, 0..1. */
  rev: number;
  /** Cuanto mayor, más difícil de descartar si faltan voces. */
  prioridad: 0 | 1 | 2 | 3;
}

const R = (prioridad: Receta['prioridad'], rev: number, ...capas: Capa[]): Receta => ({ prioridad, rev, capas });
const ruido = (f0: number, f1: number, dur: number, g: number, x: Partial<Capa> = {}): Capa => ({ o: 'ruido', f: [f0, f1], dur, g, ...x });
const tono = (o: Exclude<Capa['o'], 'ruido'>, f0: number, f1: number, dur: number, g: number, x: Partial<Capa> = {}): Capa => ({ o, f: [f0, f1], dur, g, ...x });
const campana = (f: number, dur: number, g: number, en = 0, razon = 2.76): Capa => tono('sine', f, f, dur, g, { en, fm: { razon, indice: 1.6 } });

export const RECETAS = {
  // Pasos
  paso_piedra: R(0, 0.1, ruido(900, 420, 0.07, 0.35, { q: 1.4 }), tono('sine', 120, 70, 0.06, 0.25)),
  paso_madera: R(0, 0.08, tono('triangle', 210, 120, 0.09, 0.32), ruido(600, 300, 0.05, 0.2)),
  paso_metal: R(0, 0.25, campana(330, 0.16, 0.14, 0, 1.41), ruido(2200, 1200, 0.05, 0.16)),
  paso_agua: R(0, 0.2, ruido(500, 1500, 0.16, 0.38, { q: 2.5, atq: 0.03 }), tono('sine', 320, 620, 0.09, 0.14, { en: 0.05 })),
  paso_arena: R(0, 0.05, ruido(2600, 1500, 0.13, 0.2, { atq: 0.03, q: 0.8 })),
  salto: R(1, 0.15, ruido(400, 2400, 0.2, 0.32, { q: 1.5, atq: 0.06 }), tono('sine', 180, 420, 0.16, 0.2)),
  empujon: R(1, 0.1, tono('sine', 150, 50, 0.18, 0.55), ruido(500, 180, 0.15, 0.4)),

  // Golpes por tipo de daño
  golpe_fisico: R(2, 0.1, ruido(1700, 350, 0.11, 0.6), tono('triangle', 190, 65, 0.14, 0.55)),
  golpe_fuego: R(2, 0.15, ruido(500, 2600, 0.3, 0.5, { q: 0.7, atq: 0.02 }), tono('sawtooth', 130, 60, 0.22, 0.22, { filtro: { tipo: 'lowpass', f: [900, 200] } })),
  golpe_rayo: R(2, 0.2, tono('square', 1900, 90, 0.13, 0.2, { fm: { razon: 7.3, indice: 4 } }), ruido(5200, 2400, 0.16, 0.42), ruido(6000, 3000, 0.05, 0.3, { en: 0.09 })),
  golpe_frio: R(2, 0.35, campana(1480, 0.35, 0.2, 0, 3.51), campana(2210, 0.22, 0.12, 0.04, 2.1), ruido(4200, 6800, 0.12, 0.22)),
  golpe_veneno: R(2, 0.1, tono('sine', 260, 90, 0.12, 0.38, { fm: { razon: 0.5, indice: 3 } }), tono('sine', 190, 340, 0.1, 0.28, { en: 0.1, fm: { razon: 0.5, indice: 3 } })),
  golpe_sombra: R(2, 0.55, tono('sawtooth', 92, 58, 0.4, 0.34, { atq: 0.03, filtro: { tipo: 'lowpass', f: [240, 1100], q: 5 } }), ruido(300, 900, 0.32, 0.3, { atq: 0.14, q: 3 })),
  golpe_luz: R(2, 0.45, tono('sine', 880, 1320, 0.26, 0.28), tono('triangle', 1760, 2640, 0.2, 0.13, { en: 0.03 }), ruido(3500, 7000, 0.14, 0.16)),
  critico: R(3, 0.25, ruido(3400, 300, 0.2, 0.62), tono('square', 420, 70, 0.2, 0.24), campana(1180, 0.32, 0.24, 0.03)),
  recibir: R(3, 0.1, tono('sawtooth', 210, 62, 0.24, 0.62, { filtro: { tipo: 'lowpass', f: [1200, 180] } }), ruido(700, 160, 0.16, 0.9)),
  absorber: R(2, 0.2, campana(520, 0.22, 0.28, 0, 1.73), ruido(1500, 900, 0.07, 0.3)),
  esquivar: R(2, 0.1, ruido(900, 4200, 0.17, 0.42, { q: 2.2, atq: 0.06 })),
  fallar: R(1, 0.1, ruido(2400, 600, 0.2, 0.26, { q: 2.6, atq: 0.07 })),
  amenaza: R(1, 0.2, tono('sawtooth', 84, 112, 0.18, 0.32, { atq: 0.05, filtro: { tipo: 'lowpass', f: [300, 800] } }), ruido(700, 1500, 0.14, 0.2, { atq: 0.05 })),

  // Cuerpo y luz
  cura: R(2, 0.4, tono('sine', 392, 392, 0.3, 0.18, { atq: 0.03 }), tono('sine', 523, 523, 0.3, 0.17, { en: 0.09, atq: 0.03 }), tono('sine', 659, 659, 0.4, 0.15, { en: 0.18, atq: 0.03 })),
  cauterizar: R(3, 0.15, ruido(5200, 1700, 0.5, 0.42, { atq: 0.02, q: 0.8 }), tono('sine', 220, 440, 0.4, 0.22, { en: 0.12, atq: 0.08 })),
  escudo: R(1, 0.25, tono('triangle', 260, 390, 0.24, 0.32, { atq: 0.02 }), campana(780, 0.3, 0.14, 0.06, 1.5)),
  estado_malo: R(1, 0.2, tono('triangle', 330, 220, 0.2, 0.24, { fm: { razon: 1.03, indice: 1 } }), tono('triangle', 247, 165, 0.22, 0.2, { en: 0.08 })),
  estado_bueno: R(1, 0.25, tono('triangle', 330, 494, 0.18, 0.24), tono('triangle', 494, 660, 0.2, 0.18, { en: 0.07 })),
  farol_sube: R(2, 0.2, ruido(700, 3000, 0.28, 0.34, { atq: 0.03, q: 0.8 }), tono('sine', 330, 660, 0.3, 0.22, { atq: 0.04 })),
  farol_baja: R(2, 0.15, ruido(1900, 260, 0.3, 0.4, { q: 0.8 }), tono('sine', 420, 150, 0.32, 0.24)),
  luz_gana: R(0, 0.3, tono('sine', 988, 1175, 0.16, 0.16), tono('sine', 1480, 1568, 0.2, 0.1, { en: 0.05 })),
  luz_pierde: R(1, 0.3, tono('sine', 700, 230, 0.3, 0.24, { fm: { razon: 0.51, indice: 1.4 } })),
  fanal: R(3, 0.5, ruido(500, 3600, 0.5, 0.4, { atq: 0.05, q: 0.6 }), campana(440, 1, 0.24, 0.1, 2), campana(660, 1.1, 0.2, 0.24, 2), campana(880, 1.2, 0.16, 0.38, 2)),

  // Hallazgos
  cofre: R(3, 0.3, tono('sawtooth', 95, 150, 0.3, 0.2, { atq: 0.04, filtro: { tipo: 'bandpass', f: [500, 1100], q: 5 } }), ruido(800, 300, 0.12, 0.42, { en: 0.27 }), campana(784, 0.6, 0.2, 0.36)),
  objeto_comun: R(2, 0.2, campana(587, 0.35, 0.28, 0, 2)),
  objeto_raro: R(2, 0.35, campana(587, 0.4, 0.26, 0, 2), campana(880, 0.5, 0.24, 0.1, 2)),
  objeto_epico: R(3, 0.5, campana(587, 0.5, 0.24, 0, 2), campana(740, 0.5, 0.22, 0.09, 2), campana(880, 0.6, 0.22, 0.18, 2), campana(1175, 1, 0.22, 0.27, 2)),
  objeto_abisal: R(3, 0.65, tono('sawtooth', 73, 69, 1.1, 0.26, { atq: 0.12, filtro: { tipo: 'lowpass', f: [180, 950], q: 6 } }), campana(554, 0.9, 0.17, 0.15, 1.41), campana(784, 0.9, 0.14, 0.35, 1.41)),
  perlas: R(1, 0.3, campana(1568, 0.14, 0.16, 0, 1.5), campana(1976, 0.18, 0.15, 0.06, 1.5), campana(1760, 0.2, 0.12, 0.13, 1.5)),
  // Una sala grande que responde: el golpe de la puerta y tres ecos graves cada vez más lejos.
  camara: R(3, 0.85, ruido(420, 130, 0.22, 0.4), campana(147, 1.1, 0.3, 0.06, 1.41), campana(147, 1, 0.17, 0.42, 1.41), campana(147, 0.9, 0.09, 0.78, 1.41), ruido(180, 300, 1.1, 0.16, { en: 0.15, atq: 0.5, q: 4 })),
  // Papel que se despega del suelo y se desdobla.
  pagina: R(3, 0.12, ruido(5200, 2600, 0.09, 0.3, { atq: 0.01, q: 0.7 }), ruido(3300, 6400, 0.16, 0.26, { en: 0.13, atq: 0.05, q: 0.9 }), ruido(1500, 700, 0.06, 0.24, { en: 0.33 }), tono('triangle', 494, 440, 0.3, 0.1, { en: 0.3, atq: 0.04 })),
  reliquia: R(0, 0.4, tono('triangle', 1319, 1319, 0.12, 0.15), tono('triangle', 1976, 1976, 0.2, 0.12, { en: 0.05 })),

  // Habilidades por familia
  hab_golpe: R(2, 0.15, ruido(600, 3200, 0.14, 0.42, { q: 1.6, atq: 0.04 }), tono('triangle', 150, 90, 0.18, 0.4, { en: 0.05 })),
  hab_luz: R(2, 0.5, tono('sine', 523, 1047, 0.36, 0.24, { atq: 0.05 }), tono('triangle', 784, 1568, 0.32, 0.14, { en: 0.05, atq: 0.05 })),
  hab_fuego: R(2, 0.2, ruido(280, 3000, 0.42, 0.55, { atq: 0.05, q: 0.6 }), tono('sine', 95, 45, 0.35, 0.46, { en: 0.08 })),
  hab_agua: R(2, 0.35, ruido(350, 1500, 0.5, 0.5, { atq: 0.16, q: 1.2 }), tono('sine', 180, 380, 0.3, 0.2, { en: 0.1, fm: { razon: 0.13, indice: 2 } })),
  hab_rayo: R(2, 0.3, ruido(7000, 2600, 0.3, 0.42), tono('square', 120, 1500, 0.2, 0.15, { fm: { razon: 5.1, indice: 5 } })),
  hab_sombra: R(2, 0.65, ruido(1100, 260, 0.6, 0.45, { atq: 0.2, q: 5 }), tono('sine', 233, 116, 0.6, 0.3, { atq: 0.12, fm: { razon: 1.01, indice: 1.5 } })),
  hab_movimiento: R(2, 0.2, ruido(500, 5200, 0.24, 0.4, { atq: 0.1, q: 1.8 }), tono('sine', 260, 780, 0.2, 0.16)),
  hab_defensa: R(2, 0.3, tono('triangle', 196, 196, 0.35, 0.34, { atq: 0.02 }), campana(392, 0.5, 0.26, 0.04, 1.5)),
  hab_cura: R(2, 0.5, tono('sine', 330, 494, 0.5, 0.28, { atq: 0.09 }), tono('sine', 494, 740, 0.5, 0.18, { en: 0.12, atq: 0.09 })),
  hab_control: R(2, 0.35, tono('square', 620, 310, 0.26, 0.13, { fm: { razon: 0.03, indice: 9 } }), ruido(1800, 700, 0.22, 0.3, { q: 4 })),
  hab_invoca: R(2, 0.7, campana(196, 1, 0.32, 0, 1.41), campana(294, 1, 0.24, 0.18, 1.41), ruido(300, 1300, 0.7, 0.2, { atq: 0.35, q: 4 })),
  consumible: R(2, 0.15, tono('sine', 900, 380, 0.07, 0.36), ruido(900, 1900, 0.2, 0.3, { en: 0.07, q: 2.5 }), tono('sine', 300, 520, 0.12, 0.2, { en: 0.12 })),

  // Seres
  muerte: R(2, 0.3, ruido(1300, 170, 0.36, 0.48), tono('sawtooth', 220, 46, 0.36, 0.27, { filtro: { tipo: 'lowpass', f: [1000, 150] } })),
  muerte_elite: R(3, 0.45, ruido(1700, 130, 0.6, 0.5), tono('sawtooth', 294, 40, 0.6, 0.3, { filtro: { tipo: 'lowpass', f: [1300, 150] } }), campana(392, 0.7, 0.18, 0.14, 1.41)),
  muerte_jefe: R(3, 0.7, ruido(900, 60, 1.7, 0.6), tono('sawtooth', 130, 27, 1.7, 0.4, { filtro: { tipo: 'lowpass', f: [900, 90] } }), campana(147, 2, 0.28, 0.35, 1.41), campana(440, 1.7, 0.16, 0.9, 2)),
  muerte_aliado: R(2, 0.6, tono('sine', 494, 247, 0.6, 0.27, { atq: 0.03 }), tono('sine', 370, 185, 0.7, 0.18, { en: 0.1, atq: 0.03 })),
  aparece: R(2, 0.5, ruido(260, 1900, 0.4, 0.38, { atq: 0.24, q: 3 }), tono('sine', 110, 220, 0.4, 0.27, { atq: 0.2 })),
  alerta: R(3, 0.2, tono('square', 392, 392, 0.09, 0.17), tono('square', 587, 587, 0.18, 0.18, { en: 0.1 })),
  ruido_vago: R(1, 0.8, ruido(210, 340, 0.55, 0.42, { atq: 0.2, q: 4 }), tono('sine', 74, 58, 0.5, 0.27, { atq: 0.12 })),
  fase_jefe: R(3, 0.6, tono('sawtooth', 58, 116, 1, 0.4, { atq: 0.2, filtro: { tipo: 'lowpass', f: [160, 1800], q: 5 } }), ruido(200, 2800, 0.9, 0.36, { atq: 0.5, q: 1.4 }), campana(208, 1.1, 0.26, 0.55, 1.41)),

  // El faro
  vapor: R(2, 0.2, ruido(3100, 4800, 0.7, 0.42, { atq: 0.03, q: 0.7 }), ruido(900, 500, 0.4, 0.22, { atq: 0.04 })),
  marea: R(1, 0.5, ruido(210, 720, 1, 0.5, { atq: 0.42, q: 1.1 })),
  marea_inicio: R(3, 0.7, ruido(130, 950, 2, 0.6, { atq: 0.8, q: 0.9 }), tono('sine', 65, 49, 1.8, 0.42, { atq: 0.3 }), campana(233, 1.7, 0.3, 0.1, 1.41), campana(233, 1.4, 0.24, 0.8, 1.41)),
  sup_fuego: R(1, 0.15, ruido(700, 2400, 0.36, 0.36, { atq: 0.05, q: 0.6 }), ruido(5000, 3000, 0.04, 0.3, { en: 0.17 }), ruido(4200, 3000, 0.04, 0.26, { en: 0.29 })),
  sup_liquido: R(1, 0.15, tono('sine', 220, 130, 0.14, 0.32, { fm: { razon: 0.3, indice: 3 } }), ruido(420, 260, 0.26, 0.36, { q: 3, atq: 0.05 })),
  sup_polvo: R(1, 0.1, ruido(6200, 3600, 0.25, 0.23, { atq: 0.05 }), ruido(3000, 4400, 0.12, 0.15, { en: 0.12 })),
  sup_luz: R(1, 0.5, tono('triangle', 1047, 1319, 0.4, 0.17, { atq: 0.09 }), tono('sine', 1568, 1568, 0.45, 0.1, { en: 0.09, atq: 0.09 })),
  bajar: R(3, 0.55, ruido(300, 130, 0.14, 0.5), ruido(270, 120, 0.14, 0.44, { en: 0.2 }), ruido(240, 110, 0.14, 0.38, { en: 0.4 }), tono('sine', 196, 65, 1, 0.33, { en: 0.1, atq: 0.12 })),
  victoria: R(3, 0.65, campana(392, 1.4, 0.24, 0, 2), campana(494, 1.4, 0.22, 0.2, 2), campana(587, 1.4, 0.22, 0.4, 2), campana(784, 2.2, 0.26, 0.65, 2), tono('triangle', 196, 196, 2.6, 0.26, { atq: 0.35 })),
  derrota: R(3, 0.75, tono('triangle', 220, 208, 0.9, 0.3, { atq: 0.05 }), tono('triangle', 175, 165, 1, 0.3, { en: 0.5, atq: 0.05 }), tono('sine', 82, 41, 1.95, 0.42, { en: 0.95, atq: 0.12 }), ruido(500, 90, 2.1, 0.3, { en: 0.8, atq: 0.4 })),

  // Interfaz
  ui_mover: R(0, 0, tono('triangle', 740, 740, 0.04, 0.2)),
  ui_elegir: R(1, 0.1, tono('triangle', 587, 587, 0.06, 0.2), tono('triangle', 880, 880, 0.1, 0.18, { en: 0.05 })),
  ui_cancelar: R(1, 0.1, tono('triangle', 587, 587, 0.06, 0.18), tono('triangle', 392, 392, 0.1, 0.18, { en: 0.05 })),
  ui_error: R(1, 0, tono('square', 155, 147, 0.13, 0.15)),
} satisfies Record<string, Receta>;

export type IdSonido = keyof typeof RECETAS;
export const receta = (id: IdSonido): Receta => RECETAS[id];
export const duracion = (r: Receta): number => Math.max(...r.capas.map((c) => (c.en ?? 0) + c.dur));

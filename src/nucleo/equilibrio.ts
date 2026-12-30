// Constantes de equilibrio en un único sitio: el simulador las ajusta.
import type { Clase } from './tipos.ts';

export const EQ = {
  farolRadio: [0, 3, 6],
  farolGasto: [0, 0.25, 0.8],
  deteccion: [2, 5, 8],
  /** Probabilidad por turno de que un dormido despierte si te acercas a oscuras. */
  despertar: 0.25,
  /** Cuadrado del radio pisable en plantas sin jefe: compactas para no pasear en balde. */
  radioPlanta2: 50,
  /** Probabilidad de que una planta sin jefe tenga una cámara. */
  camaras: 0.5,
  gastoFosa: 1.5,
  costeGolpe: 1,
  /** Cauterizar: luz que gasta y vida que da (más % de la máxima). */
  cauterizaLuz: 14,
  cauterizaVida: 6,
  cauterizaPct: 0.14,
  /** Escalado enemigo por planta. */
  vidaPorPiso: 0.17,
  danoPorPiso: 0.083,
  vidaJefe: 0.73,
  vidaJefePorPiso: 0.12,
  danoJefePorPiso: 0.06,
  danoOscuro: 1.45,
  /** Turnos seguidos a oscuras para que la vista se acostumbre y el botín mejore. */
  turnosVista: 1,
  /** Aceite del buhonero: luz por medida, precio y lo que sube cada una. */
  aceiteLuz: 25,
  aceitePrecio: 14,
  aceiteSube: 8,
  /** Medidas de aceite que lleva cada buhonero. */
  aceiteMax: 2,
  golpeDesprevenido: 2,
  /** Veneno o sangrado acumulados que puede llevar el jugador, por turno. */
  venenoTope: 6,
  /** A oscuras las rondas llegan antes. */
  rondaOscura: 14,
  /** Santuario: parte de la vida máxima, o luz. */
  santuarioVida: 0.5,
  santuarioLuz: 32,
  /** Presupuesto de enemigos: base + porPiso × planta. */
  presupuesto: 6.5,
  presupuestoPorPiso: 1.1,
  /** Enemigos de más en la última etapa. */
  presupuestoFosa: 1,
  luzAlBajar: 22,
  vidaAlBajar: 0.1,
  luzFanal: 25,
  ascuas: [2, 3, 5],
  /** Cada cuántos turnos la patrulla más cercana va hacia el jugador. */
  ronda: 22,
  /** Luz que no cabe en el depósito y se cobra como una perla. */
  luzPorPerla: 4,
  marea: 150,
  mareaJefe: 180,
  mareaRitmo: 3,
  /** Turnos antes de la marea en que se revela la escalera. */
  avisoMarea: 40,
  renunciaLuz: 25,
  fundir: { comun: 12, raro: 20, epico: 32, abisal: 40 },
  precio: { comun: 14, raro: 26, epico: 44, abisal: 40 },
  escalaNivel: 0.35,
};

/** Ajuste fino por clase obtenido con el simulador: % de vida y de daño hecho. */
export const AJUSTE: Record<Clase, { vida: number; dano: number }> = {
  farero: { vida: 0.93, dano: 0.94 },
  arponera: { vida: 1.08, dano: 1.08 },
  buzo: { vida: 0.99, dano: 0.97 },
  pirotecnica: { vida: 0.92, dano: 0.91 },
  contrabandista: { vida: 1.04, dano: 1.02 },
  medium: { vida: 1.03, dano: 1.0 },
};

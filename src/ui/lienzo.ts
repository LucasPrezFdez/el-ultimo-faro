// Pintor del tablero (provisional). Solo lee el estado; nunca lo cambia.
import type { Juego } from '../nucleo/motor.ts';
import type { Suceso } from '../nucleo/tipos.ts';
import type { Ajustes } from './ajustes.ts';

export interface CapaPunteria {
  /** Casillas a las que se puede apuntar. */
  validas: number[];
  /** Casillas afectadas si se confirma. */
  zona: number[];
  /** Casilla del cursor; −1 = ninguna. */
  cursor: number;
  /** Daño previsto por casilla. */
  dano?: Map<number, number>;
  /** Camino previsto al moverse con clic. */
  camino?: number[];
}
export class Lienzo {
  canvas: HTMLCanvasElement;
  ajustes: Ajustes;
  constructor(canvas: HTMLCanvasElement, ajustes: Ajustes) {
    this.canvas = canvas;
    this.ajustes = ajustes;
  }
  /** Ajusta el tamaño al contenedor y a la densidad de píxeles. */
  redimensiona(): void {}
  /** Casilla bajo unas coordenadas de cliente, o −1. */
  casillaEn(_x: number, _y: number): number {
    return -1;
  }
  /** Fija el estado que se dibuja (sin animar). */
  muestra(_j: Juego, _capa?: CapaPunteria): void {}
  /**
   * Anima los sucesos ya aplicados a `j` y acaba mostrando el estado final.
   * Una llamada nueva acelera y cierra la anterior: la entrada nunca espera.
   */
  anima(_sucesos: readonly Suceso[], _j: Juego): Promise<void> {
    return Promise.resolve();
  }
  destruye(): void {}
}

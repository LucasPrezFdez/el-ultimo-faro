// Interfaz del arte (provisional). Todo se pinta en un cuadrado [0, tam]².
import type { Aspecto, Clase } from '../../nucleo/tipos.ts';

export interface OpcionesSprite {
  /** Segundos, para respiración y brillos; 0 = quieto. */
  t?: number;
  jefe?: boolean;
  elite?: boolean;
  /** Mira a la izquierda. */
  volteado?: boolean;
  /** Pinta solo la silueta en este color (bultos a oscuras). */
  silueta?: string;
}
export function pintaSer(ctx: CanvasRenderingContext2D, a: Aspecto, tam: number, _o: OpcionesSprite = {}): void {
  ctx.fillStyle = a.tono;
  ctx.fillRect(tam * 0.2, tam * 0.2, tam * 0.6, tam * 0.6);
}
export function pintaClase(ctx: CanvasRenderingContext2D, _c: Clase, tam: number, _o: OpcionesSprite & { farol?: 0 | 1 | 2 } = {}): void {
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(tam * 0.25, tam * 0.15, tam * 0.5, tam * 0.7);
}
/** Icono de habilidad (`Habilidad.icono`) u objeto (`Objeto.icono`). */
export function pintaIcono(ctx: CanvasRenderingContext2D, _icono: string, tam: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(tam * 0.3, tam * 0.3, tam * 0.4, tam * 0.4);
}

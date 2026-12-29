// Sonido sintetizado (provisional).
import type { Juego } from '../nucleo/motor.ts';
import type { Bioma, Suceso } from '../nucleo/tipos.ts';

export class Sonido {
  /** Se llama en el primer gesto de la persona. */
  desbloquea(): void {}
  volumen(_efectos: number, _musica: number): void {}
  /** Reproduce lo ocurrido y devuelve subtítulos de los sonidos relevantes. */
  sucesos(_lista: readonly Suceso[], _j: Juego): string[] {
    return [];
  }
  interfaz(_que: 'mover' | 'elegir' | 'cancelar' | 'error'): void {}
  /** Música del bioma; null = menú. `luz` 0..1 abre o cierra el filtro. */
  ambiente(_b: Bioma | null, _jefe: boolean, _luz: number): void {}
  silencio(): void {}
}

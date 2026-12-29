// Guardias: grados de dificultad acumulativos que se desbloquean al ganar.
export interface Guardia {
  nombre: string;
  texto: string;
}
/** El grado n aplica las n primeras. */
export const GUARDIAS: readonly Guardia[] = [
  { nombre: 'Mar de fondo', texto: 'La marea llega 20 turnos antes.' },
  { nombre: 'Aceite aguado', texto: 'Al bajar recuperas 8 menos de luz.' },
  { nombre: 'Gente curtida', texto: 'Hay más enemigos de élite.' },
  { nombre: 'Paredes finas', texto: 'Hay más enemigos en cada planta.' },
  { nombre: 'Jefes en vela', texto: 'Los jefes tienen un 15 % más de vida.' },
  { nombre: 'Mano pesada', texto: 'Los enemigos pegan un 10 % más.' },
  { nombre: 'Sin botiquín', texto: 'Empiezas sin consumibles y bajar no cura.' },
  { nombre: 'La última guardia', texto: 'Los jefes pegan un 15 % más y hay todavía más enemigos.' },
];
export const MAX_GUARDIA = GUARDIAS.length;

export interface ReglasGuardia {
  marea: number;
  luzAlBajar: number;
  elite: number;
  presupuesto: number;
  vidaJefe: number;
  dano: number;
  danoJefe: number;
  sinBotiquin: boolean;
}
export function reglasGuardia(n: number): ReglasGuardia {
  return {
    marea: n >= 1 ? -20 : 0,
    luzAlBajar: n >= 2 ? -8 : 0,
    elite: n >= 3 ? 0.08 : 0,
    presupuesto: (n >= 4 ? 1.5 : 0) + (n >= 8 ? 1.5 : 0),
    vidaJefe: n >= 5 ? 1.15 : 1,
    dano: n >= 6 ? 1.1 : 1,
    danoJefe: n >= 8 ? 1.15 : 1,
    sinBotiquin: n >= 7,
  };
}

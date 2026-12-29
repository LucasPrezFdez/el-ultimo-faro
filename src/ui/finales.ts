// Los dos finales: dependen de cuánta luz queda para la lámpara del fondo.
import type { Juego } from '../nucleo/motor.ts';

export interface Final {
  id: 'plena' | 'tenue';
  titulo: string;
  texto: string;
  /** Última línea de la bitácora. */
  linea: string;
}
/** Parte del depósito a partir de la cual la lámpara prende del todo. */
export const LUZ_PLENA = 0.5;
const PLENA: Final = {
  id: 'plena',
  titulo: 'Se hizo la luz',
  texto: 'Vuelcas el farol y la segunda lámpara prende a la primera. El agua se aclara hacia abajo, hasta donde no había mirado nadie, y tú no miras. El otro faro, el de más hondo, deja de llamar. Arriba, un barco ve un resplandor bajo el agua y cambia el rumbo.',
  linea: 'La segunda lámpara prende y alumbra hasta el fondo.',
};
const TENUE: Final = {
  id: 'tenue',
  titulo: 'Queda una llama',
  texto: 'El aceite que traes da para una llama pequeña. No llega a la superficie: alumbra solo el primer peldaño de la escalera que sube desde debajo. Quien escuchaba al fondo te pide que acabes la frase, y la acabas. Mucho más abajo, otra luz responde.',
  linea: 'La segunda lámpara prende con una llama pequeña. Algo responde desde más abajo.',
};
export const finalDe = (j: Juego): Final => (j.jug.luz >= j.luzMax() * LUZ_PLENA ? PLENA : TENUE);

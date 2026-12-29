// Consejos contextuales: cada uno sale una sola vez.
import { objeto } from '../datos/catalogo.ts';
import { EQ } from '../nucleo/equilibrio.ts';
import type { Juego } from '../nucleo/motor.ts';
import { zonaAmenazada } from './narrador.ts';

export interface Consejo {
  id: string;
  texto: string;
  cuando: (j: Juego) => boolean;
}
const ve = (j: Juego) => j.enemigos().filter((s) => j.ve(s) === 2);

/** Por urgencia: solo se enseña el primero que toque. */
export const CONSEJOS: Consejo[] = [
  { id: 'zona', texto: 'Estás en una zona marcada. Ese golpe no te sigue: sal de las casillas marcadas.', cuando: (j) => zonaAmenazada(j).has(j.jug.p) },
  { id: 'vida', texto: `Te queda poca vida. Cauterizar cuesta ${EQ.cauterizaLuz} de luz y cura al momento.`, cuando: (j) => j.cumple('vidaBaja') && j.jug.luz >= EQ.cauterizaLuz },
  { id: 'luz', texto: 'Te queda poca luz. Baja el farol a tenue, enciende fanales o funde objetos. Sin luz tus golpes hacen la mitad.', cuando: (j) => j.cumple('luzBaja') },
  { id: 'marea', texto: 'La marea está al llegar. El agua avanza hacia la escalera y hiere a quien alcanza.', cuando: (j) => j.nivel.marea - j.nivel.turnosAqui <= 20 },
  { id: 'jefe', texto: 'Planta de jefe: la escalera sigue sellada hasta vencerlo. Al perder parte de su vida cambia de forma de luchar.', cuando: (j) => j.nivel.esJefe },
  { id: 'oscuras', texto: `A oscuras los enemigos pegan un ${Math.round((EQ.danoOscuro - 1) * 100)} % más y no ves qué harán, pero tras un turno a oscuras tu golpe a un solo desprevenido hace el doble y los cofres son mejores, aunque el ruido atrae a alguien.`, cuando: (j) => j.oscuro() && j.g.turno > 5 },
  { id: 'dormido', texto: 'Ese enemigo aún no te ha visto. Con el farol apagado podrás acercarte más antes de que te note.', cuando: (j) => ve(j).some((s) => s.alerta < 2) },
  { id: 'elite', texto: 'Un enemigo de élite: más vida, más daño, un rasgo de más y mejor botín. Su ficha dice cuál.', cuando: (j) => ve(j).some((s) => s.elite) },
  { id: 'grupo', texto: 'Contra varios, retrocede a una puerta o un pasillo para que solo te alcance uno.', cuando: (j) => j.cumple('rodeado') },
  { id: 'consumibles', texto: 'Llevas varios consumibles. No esperes al último momento: también valen para salir de un apuro.', cuando: (j) => j.jug.consumibles.length >= 4 },
  { id: 'sima', texto: 'Las simas tragan a quien empujes dentro. Tú también puedes saltar: caes a la planta siguiente, herido y sin talento.', cuando: (j) => j.nivel.bioma === 'fosa' && !j.nivel.esJefe },
  { id: 'vapor', texto: 'Las rejillas sueltan vapor cada seis turnos. Examínalas para saber cuándo.', cuando: (j) => j.nivel.bioma === 'maquinas' },
  { id: 'reliquias', texto: 'Tienes los cuatro huecos de reliquia llenos: a partir de ahora cada una nueva sustituye a otra.', cuando: (j) => j.jug.reliquias.length >= 4 && j.jug.reliquias.every((r) => !!objeto(r)) },
];
export const consejoPara = (j: Juego, vistos: readonly string[]): Consejo | null => (j.eleccion || j.g.estado !== 'jugando' ? null : (CONSEJOS.find((c) => !vistos.includes(c.id) && c.cuando(j)) ?? null));

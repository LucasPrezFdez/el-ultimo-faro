import { Juego } from '../src/nucleo/motor.ts';
import { enP } from '../src/nucleo/rejilla.ts';
import { CASILLAS, T, type Clase, type Ser } from '../src/nucleo/tipos.ts';

export const C = enP(10, 10);

/** Sala vacía de 15×15 con la persona en el centro, farol pleno y sin azar molesto. */
export function sala(clase: Clase = 'farero', semilla = 1): Juego {
  const j = Juego.nueva(semilla, clase);
  j.g.seres = [];
  const n = j.nivel;
  for (let p = 0; p < CASILLAS; p++) {
    const x = p % 21;
    const y = (p / 21) | 0;
    n.terreno[p] = x >= 3 && x <= 17 && y >= 3 && y <= 17 ? T.suelo : T.muro;
    n.superficie[p] = 0;
  }
  n.salida = enP(17, 17);
  n.terreno[n.salida] = T.escalera;
  n.rasgos = [];
  n.suelo = [];
  j.jug.p = C;
  j.jug.arma = null;
  j.refresca();
  return j;
}

/** Coloca un ser con valores fijos; `quieto` lo deja aturdido para medir daños. */
export function pon(j: Juego, def: string, p: number, o: Partial<Ser> & { quieto?: boolean } = {}): Ser {
  const s = j.invoca(def, p, o.bando ?? 'enemigo', o.turnos ?? -1)!;
  const { quieto, ...resto } = o;
  Object.assign(s, { armadura: 0, ...resto });
  if (o.vida && !o.vidaMax) s.vidaMax = o.vida;
  if (quieto) s.estados.push({ e: 'aturdido', turnos: 99, pot: 0 });
  return s;
}

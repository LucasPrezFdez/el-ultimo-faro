import { EQ } from './equilibrio.ts';
import { hayLinea, LADOS_VISTA, rombo, xDe, yDe } from './rejilla.ts';
import { CASILLAS, S, type Partida } from './tipos.ts';

/** Casillas dentro de un círculo de radio r (algo generoso para que quede redondo). */
const discos = new Map<number, readonly number[]>();
export function disco(p: number, r: number): readonly number[] {
  const clave = p * 32 + r;
  let d = discos.get(clave);
  if (!d) {
    d = rombo(p, r * 2).filter((q) => (xDe(q) - xDe(p)) ** 2 + (yDe(q) - yDe(p)) ** 2 <= r * (r + 1));
    discos.set(clave, d);
  }
  return d;
}

export interface Vision {
  /** 1 si la casilla recibe luz de cualquier fuente. */
  luz: Uint8Array;
  /** 1 si la persona la ve (línea de visión y luz, o está pegada). */
  ve: Uint8Array;
}

/** Radio efectivo del farol con objetos y negrura. */
export function radioFarol(modo: 0 | 1 | 2, extra: number): number {
  return modo === 0 ? 0 : Math.max(1, EQ.farolRadio[modo]! + extra);
}

export function calculaVision(g: Partida, radio: number, cegado: boolean): Vision {
  const luz = new Uint8Array(CASILLAS);
  const n = g.nivel;
  const j = g.jugador;
  const foco = (p: number, r: number) => {
    for (const q of disco(p, r)) if (!luz[q] && hayLinea(n, p, q)) luz[q] = 1;
  };
  if (radio > 0) foco(j.p, radio);
  for (const r of n.rasgos) if (r.tipo === 'fanal' && r.usado) foco(r.p, 4);
  const sup = n.superficie;
  for (let p = 0; p < CASILLAS; p++) {
    if (sup[p] === S.fuego) foco(p, 2);
    else if (sup[p] === S.resplandor) foco(p, 1);
  }
  for (const s of g.seres) if (s.estados.some((e) => e.e === 'quemado')) foco(s.p, 1);
  const ve = new Uint8Array(CASILLAS);
  for (const q of disco(j.p, cegado ? 1 : LADOS_VISTA)) if (luz[q] && hayLinea(n, j.p, q)) ve[q] = 1;
  for (const q of disco(j.p, 1)) ve[q] = 1;
  return { luz, ve };
}

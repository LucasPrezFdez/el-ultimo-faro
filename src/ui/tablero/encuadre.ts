// Cuánto se acerca el tablero para que la planta llene el marco. Sin dibujo.
import { EQ } from '../../nucleo/equilibrio.ts';
import { esSolido, xDe, yDe } from '../../nucleo/rejilla.ts';
import { CASILLAS, LADO, type Nivel } from '../../nucleo/tipos.ts';

const C = (LADO - 1) / 2;
/** Radio interior de la sillería, en casillas del marco. */
export const RADIO_MARCO = 10.16;
/** Tira de muro que siempre se deja ver más allá del suelo, en casillas. */
const MURO = 0.45;

/** Distancia del centro a la esquina más lejana de la casilla. */
const esquina = (p: number) => Math.hypot(Math.abs(xDe(p) - C) + 0.5, Math.abs(yDe(p) - C) + 0.5);
const todas = Array.from({ length: CASILLAS }, (_, p) => p);

/**
 * Aumento del contenido, 1 = a escala del marco. Las plantas compactas comparten
 * escala; si una partida guardada trae suelo más allá, se abre hasta enseñarlo.
 */
export function aumento(n: Pick<Nivel, 'terreno' | 'esJefe'>): number {
  if (n.esJefe) return 1;
  let r = 0;
  for (const p of todas) {
    const compacta = (xDe(p) - C) ** 2 + (yDe(p) - C) ** 2 <= EQ.radioPlanta2;
    if (compacta || !esSolido(n.terreno[p]!)) r = Math.max(r, esquina(p));
  }
  return Math.min(1.35, Math.max(1, RADIO_MARCO / (r + MURO)));
}

export interface Encuadre {
  /** Lado de casilla del marco y del contenido, en píxeles de lienzo enteros. */
  marco: number;
  c: number;
  margenMarco: number;
  margen: number;
}
export function encuadra(tam: number, k: number): Encuadre {
  const marco = Math.max(8, Math.floor(tam / 21.7));
  const c = Math.floor(marco * k);
  const m = (l: number) => Math.floor((tam - l * LADO) / 2);
  return { marco, c, margenMarco: m(marco), margen: m(c) };
}
/** Casilla bajo un punto del lienzo, o −1 si cae fuera del tablero o bajo el marco. */
export function casillaDe(e: Encuadre, x: number, y: number): number {
  const m = e.margenMarco + (e.marco * LADO) / 2;
  if (Math.hypot(x - m, y - m) > (RADIO_MARCO + 0.46) * e.marco) return -1;
  const cx = Math.floor((x - e.margen) / e.c);
  const cy = Math.floor((y - e.margen) / e.c);
  return cx < 0 || cy < 0 || cx >= LADO || cy >= LADO ? -1 : cy * LADO + cx;
}

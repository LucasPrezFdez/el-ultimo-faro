import type { Juego } from '../nucleo/motor.ts';
import { objeto } from '../datos/catalogo.ts';
import { defSer } from '../datos/catalogo.ts';
import type { Efecto, Forma, TipoDano } from '../nucleo/tipos.ts';

export interface Apuntable {
  forma?: Forma;
  alcance?: number;
  radio?: number;
  efectos?: Efecto[];
}
/** Daño previsto por casilla si se lanza `h` sobre `zona`. Sin crítico. */
export function previsionDano(j: Juego, h: Apuntable, zona: readonly number[], fuente: 'habilidad' | 'consumible'): Map<number, number> {
  const m = new Map<number, number>();
  const atq = j.ataque();
  for (const s of j.enemigos()) {
    if (!zona.includes(s.p) || j.ve(s) === 0) continue;
    let n = 0;
    for (const e of h.efectos ?? []) {
      if (e.t !== 'dano' || (e.a && e.a !== 'objetivo') || (e.si && !j.cumple(e.si, s))) continue;
      n += j.danoPrevisto(s, (e.base ?? 0) + (e.esc ?? 0) * atq, e.tipo ?? 'fisico', fuente, e.perfora ?? false);
    }
    if (n) m.set(s.p, n);
  }
  return m;
}
/** Daño del golpe básico sobre la casilla p, o 0. */
export function previsionGolpe(j: Juego, p: number): number {
  const s = j.golpeables().find((x) => x.p === p);
  if (!s) return 0;
  const arma = j.jug.arma ? objeto(j.jug.arma) : null;
  const tipos: Record<string, TipoDano> = { pirotecnica: 'fuego', medium: 'sombra' };
  let n = j.danoPrevisto(s, j.ataque(), arma?.tipoGolpe ?? tipos[j.jug.clase] ?? 'fisico', 'golpe');
  for (const e of arma?.alGolpe ?? []) if (e.t === 'dano' && !e.a && (!e.si || j.cumple(e.si, s))) n += j.danoPrevisto(s, (e.base ?? 0) + (e.esc ?? 0) * j.ataque(), e.tipo ?? 'fisico', 'golpe', e.perfora ?? false);
  return n;
}
/** ¿Se puede ver qué hará? Solo si está iluminado. */
export const legible = (j: Juego, id: number): boolean => {
  const s = j.ser(id);
  return !!s && j.ve(s) === 2;
};
export const nombreSer = (def: string): string => defSer(def).nombre;

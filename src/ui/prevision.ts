import type { CifraDano } from '../datos/textos.ts';
import { AJUSTE } from '../nucleo/equilibrio.ts';
import { alcanza } from '../nucleo/ia.ts';
import { Juego } from '../nucleo/motor.ts';
import { objeto } from '../datos/catalogo.ts';
import { defSer } from '../datos/catalogo.ts';
import { distancia, hayLinea, VECINOS } from '../nucleo/rejilla.ts';
import type { Destino, Efecto, Forma, Habilidad, Ser, TipoDano } from '../nucleo/tipos.ts';

export interface Apuntable {
  forma?: Forma;
  alcance?: number;
  radio?: number;
  efectos?: Efecto[];
}
type Elige = (a: Destino | undefined) => readonly Ser[];
/** A quién llega cada efecto, como lo reparte el motor. Los efectos se recorren en orden. */
function reparto(j: Juego, efectos: readonly Efecto[], zona: readonly number[]): Map<Efecto, readonly Ser[]> {
  const m = new Map<Efecto, readonly Ser[]>();
  const origen = j.jug.p;
  let yo = origen;
  let luz = j.jug.luz;
  let mira = j; // con qué luz se ve al llegar a cada efecto
  const elige: Elige = (a) => {
    if (!a || a === 'objetivo') return zona.flatMap((p) => j.serEn(p) ?? []).filter((s) => s.bando === 'enemigo' && j.ve(s) > 0);
    if (a === 'adyacentes') return j.enemigos().filter((s) => j.ve(s) > 0 && distancia(s.p, yo) === 1);
    if (a === 'visibles') return j.enemigos().filter((s) => j.ve(s) > 0 && mira.ve(s) > 0 && distancia(s.p, origen) <= 7 && hayLinea(j.nivel, s.p, origen));
    return []; // al azar no se puede prever
  };
  for (const e of efectos) {
    if (e.t === 'teleporta') yo = zona[0] ?? yo;
    else if (e.t === 'luz' && (!e.si || j.cumple(e.si, elige('objetivo')[0]))) {
      luz = Math.min(j.luzMax(), luz + e.n);
      if (luz <= 0 && mira === j && j.jug.farol > 0) {
        // Gastar la última luz apaga el farol antes de herir: deja de verse a parte.
        mira = new Juego(structuredClone(j.g));
        mira.jug.luz = 0;
        mira.jug.farol = 0;
        mira.refresca();
      }
    } else if ('a' in e || e.t === 'dano' || e.t === 'estado') m.set(e, elige((e as { a?: Destino }).a));
  }
  return m;
}
/** ¿Hiere o afecta a enemigos sin que haya que apuntar? Entonces también se enseña antes de gastarlo. */
export const afectaSinApuntar = (h: Apuntable): boolean => (h.efectos ?? []).some((e) => 'a' in e && (e.a === 'adyacentes' || e.a === 'visibles'));
/** Casillas a las que llega: las que se apuntan y las de quienes reciben algo por estar cerca o a la vista. */
export function zonaPrevista(j: Juego, h: Apuntable, zona: readonly number[]): number[] {
  const r = new Set(h.forma && h.forma !== 'yo' ? zona : []);
  for (const [e, l] of reparto(j, h.efectos ?? [], zona)) {
    if (!('a' in e) || (e.a !== 'adyacentes' && e.a !== 'visibles')) continue;
    if (e.a === 'adyacentes') for (const p of VECINOS[j.jug.p]!) if (j.libre(p) || j.serEn(p)) r.add(p);
    for (const s of l) r.add(s.p);
  }
  return [...r];
}
/** Daño previsto por casilla si se lanza `h` sobre `zona`. Sin crítico. */
export function previsionDano(j: Juego, h: Apuntable, zona: readonly number[], fuente: 'habilidad' | 'consumible'): Map<number, number> {
  const efectos = h.efectos ?? [];
  const m = reparto(j, efectos, zona);
  return acumula(j, (e) => m.get(e) ?? [], efectos, fuente);
}
/**
 * Suma los daños en el orden del motor. El primero que hiere a un desprevenido
 * lo alerta, y a los que tiene cerca: el doble por sorpresa no se repite.
 */
function acumula(j: Juego, objetivos: (e: Efecto) => readonly Ser[], efectos: readonly Efecto[], fuente: 'golpe' | 'habilidad' | 'consumible'): Map<number, number> {
  const m = new Map<number, number>();
  const atq = j.ataque();
  const alertados = new Set<number>();
  const alerta = (s: Ser) => {
    if (s.alerta === 2 || alertados.has(s.id)) return;
    alertados.add(s.id);
    for (const o of j.enemigos()) if (distancia(o.p, s.p) <= 2) alerta(o);
  };
  for (const e of efectos) {
    if (e.t !== 'dano') continue;
    for (const s of objetivos(e)) {
      if (e.si && !j.cumple(e.si, s)) continue;
      const n = (m.get(s.p) ?? 0) + j.danoPrevisto(alertados.has(s.id) ? { ...s, alerta: 2 } : s, (e.base ?? 0) + (e.esc ?? 0) * atq, e.tipo ?? 'fisico', fuente, e.perfora ?? false);
      m.set(s.p, n);
      if (n < s.vida + s.escudo) alerta(s);
    }
  }
  return m;
}
export interface Cifras {
  luz: number;
  recarga: number;
  dano: CifraDano;
}
/** Daño de un talento o consumible antes de la defensa de quien lo reciba. */
export const danoLimpio = (j: Juego): CifraDano => (e) =>
  Math.max(1, Math.round(((e.base ?? 0) + (e.esc ?? 0) * j.ataque()) * AJUSTE[j.jug.clase].dano * (1 + j.stat('potencia') / 100) * (j.tiene(j.jug, 'debil') ? 0.7 : 1)));
/** Coste y recarga de un talento con todo lo que llevas puesto. */
export const cifrasReales = (j: Juego, h: Habilidad): Cifras => ({ luz: j.costeHab(h), recarga: Math.max(0, (h.recarga ?? 0) + j.stat('recarga')), dano: danoLimpio(j) });
/** Daño del golpe básico sobre la casilla p, o 0. */
export function previsionGolpe(j: Juego, p: number): number {
  const s = j.golpeables().find((x) => x.p === p);
  if (!s) return 0;
  const arma = j.jug.arma ? objeto(j.jug.arma) : null;
  const tipos: Record<string, TipoDano> = { pirotecnica: 'fuego', medium: 'sombra' };
  const tipo = arma?.tipoGolpe ?? tipos[j.jug.clase] ?? 'fisico';
  return acumula(j, (e) => (e.t === 'dano' && e.a && e.a !== 'objetivo' ? [] : [s]), [{ t: 'dano', esc: 1, tipo }, ...(arma?.alGolpe ?? [])], 'golpe').get(s.p) ?? 0;
}
/** ¿Se puede ver qué hará? Solo si está iluminado. */
export const legible = (j: Juego, id: number): boolean => {
  const s = j.ser(id);
  return !!s && j.ve(s) === 2;
};
/**
 * Lo que delata a un bulto a oscuras: si se prepara para golpear en su próximo
 * turno. No dice quién es, qué hará ni cuánto daño hace.
 */
export function presagio(j: Juego, s: Ser): 'golpe' | 'acecho' | 'calma' {
  if (s.alerta < 2) return 'calma';
  const it = s.intencion;
  if (it.tipo !== 'habilidad' || it.en > 1 || j.tiene(s, 'aturdido')) return 'acecho';
  return j.habsDe(s)[it.hab]?.efectos.some((e) => e.t === 'dano') ? 'golpe' : 'acecho';
}
export const PRESAGIO = {
  golpe: 'Coge aire: va a golpear.',
  acecho: 'Sabe que estás aquí.',
  calma: 'No se ha fijado en ti.',
} as const;
export const nombreSer = (def: string): string => defSer(def).nombre;

export interface Amenaza {
  ser: Ser;
  dano: number;
}
/** Quién te golpeará si te quedas donde estás, del golpe más fuerte al más flojo. Solo lo que se ve. */
export function amenazas(j: Juego): Amenaza[] {
  const l: Amenaza[] = [];
  for (const s of j.enemigos()) {
    const it = s.intencion;
    if (j.ve(s) !== 2 || s.alerta < 2 || it.tipo !== 'habilidad' || it.en > 1 || j.tiene(s, 'aturdido')) continue;
    const h = j.habsDe(s)[it.hab];
    if (!h || (h.uso ?? 'atacar') !== 'atacar') continue;
    if (h.modo === 'fijado' ? !it.casillas.includes(j.jug.p) : it.objetivo >= 0 || !alcanza(j, s, h, j.jug)) continue;
    const dano = j.danoIntencion(s);
    if (dano > 0) l.push({ ser: s, dano });
  }
  return l.sort((a, b) => b.dano - a.dano || distancia(a.ser.p, j.jug.p) - distancia(b.ser.p, j.jug.p));
}
/** A quién enseñar cuando no se señala nada: quien va a golpearte, y si no, el más cercano. */
export function protagonista(j: Juego): Ser | undefined {
  return amenazas(j)[0]?.ser ?? j.enemigos().filter((x) => j.ve(x) === 2).sort((a, b) => distancia(a.p, j.jug.p) - distancia(b.p, j.jug.p))[0];
}

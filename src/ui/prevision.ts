import { NOMBRE_DANO, turnosHasta, type CifraDano } from '../datos/textos.ts';
import { AJUSTE } from '../nucleo/equilibrio.ts';
import { alcanza } from '../nucleo/ia.ts';
import { Juego } from '../nucleo/motor.ts';
import { defSer, tieneRasgo } from '../datos/catalogo.ts';
import { distancia, hayLinea, VECINOS } from '../nucleo/rejilla.ts';
import type { Destino, Efecto, Forma, Habilidad, Ser } from '../nucleo/tipos.ts';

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
export interface Prevision {
  /** Vida que pierde, con choques y terreno incluidos. */
  vida: number;
  /** Lo que se queda en su escudo. */
  escudo: number;
  /** Parte de `vida` que viene de chocar al empujarlo, y de lo que pisa después. */
  choque: number;
  terreno: number;
  /** Lo que perderá además al empezar su turno: quemaduras y veneno. */
  luego: number;
  muere: boolean;
  /** Acaba en una sima. */
  cae: boolean;
}
/**
 * Ensaya la acción en una copia de la partida, sin que respondan los enemigos ni
 * salte el azar (críticos, probabilidades y objetivos al azar). Por casilla de partida.
 */
function ensaya(j: Juego, haz: (c: Juego) => void): Map<number, Prevision> {
  const c = j.clona();
  const m = new Map<number, Prevision>();
  const casa = new Map(j.enemigos().filter((s) => j.ve(s) > 0).map((s) => [s.id, s]));
  let parte: 'golpe' | 'choque' | 'terreno' | 'luego' = 'golpe';
  const durante = <X>(p: typeof parte, f: () => X): X => {
    const antes = parte;
    parte = p;
    try {
      return f();
    } finally {
      parte = antes;
    }
  };
  const stat = c.stat.bind(c);
  c.stat = (s) => (s === 'critico' ? 0 : stat(s));
  c.azar.prob = (p) => p >= 1;
  c.dispara = () => undefined;
  const destinos = c['destinos'].bind(c);
  c['destinos'] = (a, ctx) => (a === 'azar' ? [] : destinos(a, ctx));
  const empuja = c['empuja'].bind(c);
  c['empuja'] = (...a) => durante('choque', () => empuja(...a));
  const mueveA = c.mueveA.bind(c);
  c.mueveA = (...a) => durante('terreno', () => mueveA(...a));
  c.emite = (s) => {
    if (s.t !== 'dano' && s.t !== 'muere') return;
    const ser = casa.get(s.id);
    if (!ser) return;
    const r = m.get(ser.p) ?? { vida: 0, escudo: 0, choque: 0, terreno: 0, luego: 0, muere: false, cae: false };
    m.set(ser.p, r);
    if (s.t === 'muere') r.muere = parte !== 'luego' || r.muere;
    else if (parte === 'luego') r.luego += s.n;
    else if (s.n > 9000) {
      r.cae = true;
      r.vida = ser.vida;
    } else {
      r.vida += s.n;
      r.escudo += s.absorbido ?? 0;
      if (parte !== 'golpe') r[parte] += s.n;
    }
  };
  c['conFoto'](() => haz(c));
  const heridos = [...m.keys()];
  parte = 'luego';
  for (const s of c.enemigos()) if (heridos.includes(casa.get(s.id)?.p ?? -1)) c.sufreEstados(s);
  return m;
}
/** Qué le pasa a quien esté en cada casilla si se lanza `h` sobre `zona`. Sin crítico. */
export function preve(j: Juego, h: Apuntable, zona: readonly number[], fuente: 'habilidad' | 'consumible'): Map<number, Prevision> {
  return ensaya(j, (c) => {
    if (fuente === 'habilidad') c['gasta'](c.costeHab(h as Habilidad));
    c.aplica(h.efectos ?? [], { autor: -1, origen: c.jug.p, casillas: [...zona], fuente });
  });
}
const suma = (r: Prevision): number => r.vida + r.escudo;
/** Daño que hará la acción en cada casilla, lo pare o no un escudo. */
export const previsionDano = (j: Juego, h: Apuntable, zona: readonly number[], fuente: 'habilidad' | 'consumible'): Map<number, number> =>
  new Map([...preve(j, h, zona, fuente)].map(([p, r]) => [p, suma(r)]));
/** Lo que hace el golpe básico sobre la casilla p. */
export const preveGolpe = (j: Juego, p: number): Prevision | null => (j.golpeables().some((x) => x.p === p) ? (ensaya(j, (c) => void c['golpeBasico'](p)).get(p) ?? null) : null);
/** Daño del golpe básico sobre la casilla p, o 0. */
export function previsionGolpe(j: Juego, p: number): number {
  const r = preveGolpe(j, p);
  return r ? suma(r) : 0;
}
/** «14 de daño (5 por el choque)» o «14 de vida, 21 al escudo», y lo que venga después. */
export function textoPrevision(r: Prevision): string {
  if (r.cae) return 'cae a la sima';
  const por = [r.choque ? `${r.choque} por el choque` : '', r.terreno ? `${r.terreno} por lo que pisa` : ''].filter(Boolean).join(', ');
  const n = `${r.vida} de ${r.escudo ? 'vida' : 'daño'}${por ? ` (${por})` : ''}${r.escudo ? `, ${r.escudo} al escudo` : ''}`;
  return r.muere ? `${n}, y cae` : r.luego ? `${n}, y ${r.luego} más en su turno por sus estados` : n;
}
/** Por qué a `s` le quita más o menos de lo que dice la ficha. */
export function porQue(j: Juego, s: Ser, efectos: readonly Efecto[], conSorpresa = true): string[] {
  const d = efectos.flatMap((e) => (e.t === 'dano' && (!e.a || e.a !== 'azar') ? [e] : []));
  const tipos = [...new Set(d.map((e) => e.tipo ?? 'fisico'))];
  if (!tipos.length) return [];
  const l: string[] = [];
  if (j.tiene(s, 'mojado')) {
    if (tipos.includes('fuego')) l.push('está empapado: el fuego le hace la mitad');
    if (tipos.includes('rayo')) l.push('está empapado: el rayo le hace un 50 % más');
  }
  for (const t of tipos) {
    const r = defSer(s.def).resiste?.[t] ?? 0;
    if (r) l.push(`${NOMBRE_DANO[t]}: recibe un ${Math.abs(r)} % ${r > 0 ? 'menos' : 'más'}`);
  }
  if (tieneRasgo(s, 'acorazado') && !s.movido) l.push('no se movió en su último turno: recibe un 40 % menos');
  if (j.tiene(s, 'marcado')) l.push(`tiene una marca: recibe un ${j.pot(s, 'marcado')} % más`);
  const armadura = s.armadura + j.pot(s, 'coraza');
  if (armadura > 0 && !j.tiene(s, 'fragil') && d.some((e) => !e.perfora && e.tipo !== 'veneno' && e.tipo !== 'sombra')) l.push(`su armadura resta ${armadura}`);
  if (conSorpresa && s.alerta < 2 && (j.oscuro() || j.tiene(j.jug, 'oculto'))) l.push('no te ha descubierto: el primer daño es doble');
  return l;
}
/** ¿Solo sirve para herir? Gastarlo sin alcanzar a nadie es tirar luz. */
export const soloHiere = (h: Apuntable): boolean => {
  const l = h.efectos ?? [];
  return l.some((e) => e.t === 'dano') && l.every((e) => e.t === 'dano' || e.t === 'empuja' || e.t === 'atrae' || (e.t === 'estado' && e.a !== 'yo'));
};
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
  if (it.tipo !== 'habilidad' || turnosHasta(j, s) > 1 || j.tiene(s, 'aturdido')) return 'acecho';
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
    if (j.ve(s) !== 2 || s.alerta < 2 || it.tipo !== 'habilidad' || turnosHasta(j, s) > 1 || j.tiene(s, 'aturdido')) continue;
    const h = j.habsDe(s)[it.hab];
    if (!h || (h.uso ?? 'atacar') !== 'atacar') continue;
    if (h.modo === 'fijado' ? !it.casillas.includes(j.jug.p) : it.objetivo >= 0 || !alcanza(j, s, h, j.jug)) continue;
    const dano = j.danoIntencion(s);
    if (dano > 0) l.push({ ser: s, dano });
  }
  return l.sort((a, b) => b.dano - a.dano || distancia(a.ser.p, j.jug.p) - distancia(b.ser.p, j.jug.p));
}
export interface Riesgo {
  /** Vida que perderás si te quedas quieto, descontado el escudo. */
  pierde: number;
  mata: boolean;
}
/** Golpes anunciados y estados que te hieren, contra la vida y el escudo que tienes. */
export function riesgo(j: Juego): Riesgo {
  const g = j.jug;
  const golpes = amenazas(j).reduce((n, a) => n + a.dano, 0);
  let estados = 0;
  for (const e of g.estados) if (e.e === 'quemado' || e.e === 'veneno') estados += j.danoAlJugador(Math.max(1, e.pot), e.e === 'quemado' ? 'fuego' : 'veneno', { perfora: true });
  const pierde = Math.max(0, golpes + estados - g.escudo);
  return { pierde: Math.min(g.vida, pierde), mata: pierde >= g.vida };
}
/** A quién enseñar cuando no se señala nada: quien va a golpearte, y si no, el más cercano. */
export function protagonista(j: Juego): Ser | undefined {
  return amenazas(j)[0]?.ser ?? j.enemigos().filter((x) => j.ve(x) === 2).sort((a, b) => distancia(a.p, j.jug.p) - distancia(b.p, j.jug.p))[0];
}

// Caminos y exploración automática. Solo usan lo que la persona ya conoce.
import type { Juego } from '../nucleo/motor.ts';
import { MAX_CONSUMIBLES } from '../nucleo/motor.ts';
import { objeto } from '../datos/catalogo.ts';
import { distancias, esSolido, VECINOS } from '../nucleo/rejilla.ts';
import { S, T, type EnSuelo, type Suceso } from '../nucleo/tipos.ts';

/** Peligro conocido al pisar p. */
export function peligrosa(j: Juego, p: number): boolean {
  const t = j.nivel.terreno[p]!;
  const s = j.nivel.superficie[p]!;
  if (t === T.coral || t === T.vapor) return true;
  if (t === T.profunda) return !j.tieneInmunidad('agua');
  if (s === S.fuego) return !j.tieneInmunidad('fuego');
  return s === S.esporas;
}
function pisable(j: Juego, p: number, conPeligro: boolean): boolean {
  const t = j.nivel.terreno[p]!;
  if (!j.nivel.explorado[p] || esSolido(t) || t === T.sima || j.rasgoEn(p) >= 0) return false;
  const s = j.serEn(p);
  if (s && s.bando === 'enemigo' && j.ve(s) > 0) return false;
  return conPeligro || !peligrosa(j, p);
}

/**
 * Casillas desde la siguiente a la persona hasta `meta` (incluida). La meta puede
 * ser un rasgo o un enemigo: el último paso es chocar con él. Evita los peligros
 * si hay rodeo; si no lo hay, solo los cruza cuando `arriesga`.
 */
export function caminoHasta(j: Juego, meta: number, arriesga = false): number[] | null {
  const o = j.jug.p;
  if (meta === o) return [];
  if (!j.nivel.explorado[meta] || (esSolido(j.nivel.terreno[meta]!) && j.rasgoEn(meta) < 0) || j.nivel.terreno[meta] === T.sima) return null;
  for (const conPeligro of arriesga ? [false, true] : [false]) {
    const d = distancias(meta, (p) => p === o || pisable(j, p, conPeligro));
    if (d[o]! < 0) continue;
    const r: number[] = [];
    let p = o;
    while (p !== meta) {
      p = VECINOS[p]!.find((q) => d[q] === d[p]! - 1)!;
      r.push(p);
    }
    return r;
  }
  return null;
}

export const enemigosALaVista = (j: Juego): number[] => j.enemigos().filter((s) => j.ve(s) > 0).map((s) => s.id);

/** Lo que se ha recogido entre dos momentos, con nombre; vacío si nada. Las ascuas y perlas no cuentan. */
export function recogido(antes: readonly EnSuelo[], j: Juego, sucesos: readonly Suceso[]): string {
  const objetos = sucesos.flatMap((s) => (s.t === 'objeto' ? [objeto(s.id).nombre] : []));
  const aceite = antes.some((x) => x.tipo === 'aceite' && x.p === j.jug.p) && !j.nivel.suelo.some((x) => x.tipo === 'aceite' && x.p === j.jug.p);
  return [...objetos, ...(aceite ? ['aceite'] : [])].join(' y ');
}

export type Exploracion = { paso: number; meta: number; que: 'recoger' | 'explorar' | 'rasgo' | 'salida' } | { alto: string };

/** Siguiente paso seguro: recoger lo visto, descubrir, revisar rasgos y salir. */
export function exploraPaso(j: Juego): Exploracion {
  if (j.eleccion) return { alto: 'Hay una elección pendiente.' };
  if (enemigosALaVista(j).length) return { alto: 'Hay enemigos a la vista.' };
  const n = j.nivel;
  const o = j.jug.p;
  const d = distancias(o, (p) => pisable(j, p, false));
  const cerca = (l: number[]) => l.filter((p) => d[p]! > 0).sort((a, b) => d[a]! - d[b]! || a - b)[0];
  const va = (meta: number, que: 'recoger' | 'explorar' | 'rasgo' | 'salida'): Exploracion => {
    const c = caminoHasta(j, meta);
    return c?.length ? { paso: c[0]!, meta, que } : { alto: 'No hay un camino seguro.' };
  };
  const recoger = cerca(
    n.suelo.filter((x) => n.explorado[x.p] && !(x.tipo === 'objeto' && objeto(x.id).hueco === 'consumible' && j.jug.consumibles.length >= MAX_CONSUMIBLES)).map((x) => x.p),
  );
  if (recoger !== undefined) return va(recoger, 'recoger');
  const borde: number[] = [];
  for (let p = 0; p < d.length; p++) if (d[p]! > 0 && VECINOS[p]!.some((q) => !n.explorado[q])) borde.push(p);
  const frontera = cerca(borde);
  if (frontera !== undefined) return va(frontera, 'explorar');
  // Rasgos: se acerca, pero abrirlos es decisión de la persona.
  const rasgos = n.rasgos.filter((r) => !r.usado && n.explorado[r.p]);
  const junto = rasgos.find((r) => VECINOS[r.p]!.includes(o));
  if (junto) return { alto: `Has llegado: ${junto.abisal ? 'un cofre abisal' : NOMBRE_RASGO[junto.tipo]}. Avanza hacia él para usarlo.` };
  const lado = cerca(rasgos.flatMap((r) => [...VECINOS[r.p]!]));
  if (lado !== undefined) return va(lado, 'rasgo');
  if (o === n.salida) return { alto: 'Todo explorado. Estás en la escalera.' };
  if (n.explorado[n.salida] && d[n.salida]! > 0) return va(n.salida, 'salida');
  return { alto: 'No queda nada seguro por explorar.' };
}

const NOMBRE_RASGO = { cofre: 'un cofre', fanal: 'un fanal apagado', mercader: 'el buhonero', altar: 'un altar', forja: 'una forja', santuario: 'un santuario' } as const;

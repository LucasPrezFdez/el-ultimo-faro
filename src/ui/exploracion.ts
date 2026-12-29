// Caminos y exploración automática. Solo usan lo que la persona ya conoce.
import type { Juego } from '../nucleo/motor.ts';
import { MAX_CONSUMIBLES } from '../nucleo/motor.ts';
import { defSer, objeto } from '../datos/catalogo.ts';
import { distancia, distancias, esSolido, VECINOS } from '../nucleo/rejilla.ts';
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
export function caminoHasta(j: Juego, meta: number, arriesga = false, vale: (p: number) => boolean = () => true): number[] | null {
  const o = j.jug.p;
  if (meta === o) return [];
  if (!j.nivel.explorado[meta] || (esSolido(j.nivel.terreno[meta]!) && j.rasgoEn(meta) < 0) || j.nivel.terreno[meta] === T.sima) return null;
  for (const conPeligro of arriesga ? [false, true] : [false]) {
    const d = distancias(meta, (p) => p === o || (pisable(j, p, conPeligro) && vale(p)));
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

/** Quién pelea contigo ahora: ni los dormidos ni las patrullas, ni quien no se mueve y no te alcanza. */
export const enCombate = (j: Juego): number[] =>
  j.enemigos().filter((s) => {
    if (s.alerta < 2 || !j.ve(s)) return false;
    // De un bulto no se sabe qué es: se cuenta siempre.
    return j.ve(s) === 1 || defSer(s.def).conducta !== 'estatico' || distancia(s.p, j.jug.p) <= 1 + Math.max(0, ...j.habsDe(s).map((h) => (h.forma === 'nova' ? 0 : h.alcance) + (h.radio ?? 0)));
  }).map((s) => s.id);

const AVISOS_MAREA = [40, 20];
const AVISOS_LUZ = [0.25, 0.1];
/** Lo que conviene saber antes de seguir en automático; vacío si nada ha cambiado desde `antes`. */
export const reservas = (j: Juego): { marea: number; luz: number } => ({ marea: j.nivel.marea - j.nivel.turnosAqui, luz: j.jug.luz / j.luzMax() });
export function avisoReservas(antes: { marea: number; luz: number }, j: Juego): string {
  const r = reservas(j);
  if (AVISOS_MAREA.some((n) => antes.marea > n && r.marea <= n) && r.marea > 0) return `La marea llega en ${r.marea} turnos. Te detienes.`;
  if (AVISOS_LUZ.some((n) => antes.luz >= n && r.luz < n)) return `Te queda poca luz: ${Math.floor(j.jug.luz)}. Te detienes.`;
  return '';
}

/** Lo que se ha recogido entre dos momentos, con nombre; vacío si nada. Las ascuas y perlas no cuentan. */
export function recogido(antes: readonly EnSuelo[], j: Juego, sucesos: readonly Suceso[]): string {
  const objetos = sucesos.flatMap((s) => (s.t === 'objeto' ? [objeto(s.id).nombre] : []));
  const aceite = antes.some((x) => x.tipo === 'aceite' && x.p === j.jug.p) && !j.nivel.suelo.some((x) => x.tipo === 'aceite' && x.p === j.jug.p);
  return [...objetos, ...(aceite ? ['aceite'] : [])].join(' y ');
}

export type Exploracion = { paso: number; meta: number; que: 'recoger' | 'explorar' | 'rasgo' | 'salida' } | { alto: string; /** Rasgo junto al que se para, o `RESTO`. */ rasgo?: number };
/** Marca de que ya se ha dicho lo que queda por usar. */
export const RESTO = -1;

/** ¿Hay todavía algo sin descubrir al otro lado de lo que se puede pisar? */
export function quedaPorDescubrir(j: Juego): boolean {
  const d = distancias(j.jug.p, (p) => pisable(j, p, true));
  return d.some((x, p) => x >= 0 && VECINOS[p]!.some((q) => !j.nivel.explorado[q]));
}
/** Casillas de quienes no te han descubierto: los que se ven y los que se recuerdan. */
const sinDescubrirte = (j: Juego, dormidos: readonly number[]): number[] => [...new Set([...j.enemigos().filter((s) => s.alerta < 2 && j.ve(s) > 0).map((s) => s.p), ...dormidos])];
/**
 * Siguiente paso seguro: recoger lo visto, ir a los cofres, descubrir, revisar los
 * demás rasgos y salir. `dejados`: rasgos junto a los que ya se paró y se siguió.
 * `dormidos`: casillas de quienes no te habían descubierto la última vez que se los vio.
 */
export function exploraPaso(j: Juego, dejados: ReadonlySet<number> = new Set(), dormidos: readonly number[] = []): Exploracion {
  if (j.eleccion) return { alto: 'Hay una elección pendiente.' };
  if (enCombate(j).length) return { alto: 'Hay enemigos a la vista.' };
  const n = j.nivel;
  const o = j.jug.p;
  // Pasar pegado a quien duerme lo despertaría.
  const duermen = sinDescubrirte(j, dormidos);
  const lejos = (p: number) => duermen.every((s) => distancia(s, p) > Math.min(2, distancia(s, o) - 1));
  const sirve = (p: number) => pisable(j, p, false) && lejos(p);
  const d = distancias(o, sirve);
  const cerca = (l: number[]) => l.filter((p) => d[p]! > 0).sort((a, b) => d[a]! - d[b]! || a - b)[0];
  const va = (meta: number, que: 'recoger' | 'explorar' | 'rasgo' | 'salida'): Exploracion => {
    const c = caminoHasta(j, meta, false, lejos);
    return c?.length ? { paso: c[0]!, meta, que } : { alto: 'No hay un camino seguro.' };
  };
  const recoger = cerca(
    n.suelo.filter((x) => n.explorado[x.p] && !(x.tipo === 'aceite' && j.jug.luz + x.n > j.luzMax()) && !(x.tipo === 'objeto' && objeto(x.id).hueco === 'consumible' && j.jug.consumibles.length >= MAX_CONSUMIBLES)).map((x) => x.p),
  );
  if (recoger !== undefined) return va(recoger, 'recoger');
  const rasgos = n.rasgos.filter((r) => !r.usado && n.explorado[r.p] && !dejados.has(r.p));
  // Se acerca, pero abrirlos es decisión de la persona. Los cofres vistos, antes que lo desconocido.
  const visita = (l: typeof rasgos): Exploracion | null => {
    const junto = l.find((r) => VECINOS[r.p]!.includes(o));
    if (junto) return { alto: `Has llegado: ${junto.abisal ? 'un cofre abisal' : NOMBRE_RASGO[junto.tipo]}. Avanza una casilla más para usarlo, o vuelve a explorar para dejarlo.`, rasgo: junto.p };
    const lado = cerca(l.flatMap((r) => [...VECINOS[r.p]!]));
    return lado === undefined ? null : va(lado, 'rasgo');
  };
  const cofre = visita(rasgos.filter((r) => r.tipo === 'cofre'));
  if (cofre) return cofre;
  const borde: number[] = [];
  for (let p = 0; p < d.length; p++) if (d[p]! > 0 && VECINOS[p]!.some((q) => !n.explorado[q])) borde.push(p);
  const frontera = cerca(borde);
  if (frontera !== undefined) return va(frontera, 'explorar');
  const resto = visita(rasgos);
  if (resto) return resto;
  const queda = loQueQueda(j);
  if (duermen.length && quedaPorDescubrir(j)) return { alto: `Lo que falta pasa junto a alguien que no te ha descubierto. ${queda}Sigue a mano.` };
  if (o === n.salida) return { alto: `Todo explorado. ${queda}Estás en la escalera.` };
  // Antes de irse se dice qué se deja atrás.
  if (queda && !dejados.has(RESTO)) return { alto: `Todo explorado. ${queda}Vuelve a explorar para ir a la escalera.`, rasgo: RESTO };
  if (n.explorado[n.salida] && d[n.salida]! > 0) return va(n.salida, 'salida');
  return { alto: `No queda nada seguro por explorar. ${queda}`.trim() };
}

/** «Quedan 2 cofres y el buhonero. »; vacío si no queda nada conocido por usar. */
export function loQueQueda(j: Juego): string {
  const l = j.nivel.rasgos.filter((r) => !r.usado && j.nivel.explorado[r.p]);
  if (!l.length) return '';
  const partes = (Object.keys(NOMBRE_RASGO) as (keyof typeof NOMBRE_RASGO)[]).flatMap((t) => {
    const n = l.filter((r) => r.tipo === t).length;
    return n ? [n === 1 ? NOMBRE_RASGO[t] : `${n} ${VARIOS[t]}`] : [];
  });
  return `Queda${l.length === 1 ? '' : 'n'} ${partes.length > 1 ? `${partes.slice(0, -1).join(', ')} y ${partes.at(-1)}` : partes[0]}. `;
}

/**
 * Una tanda de exploración seguida. No vuelve a pisar una casilla sin haber sabido
 * algo nuevo desde la última vez: así nunca va y viene.
 */
export class Ronda {
  private pisadas = new Map<number, string>();
  siguiente(j: Juego, dejados: ReadonlySet<number>, dormidos: readonly number[] = []): Exploracion {
    const n = j.nivel;
    const sabe = [n.explorado.reduce((a, b) => a + (b ? 1 : 0), 0), n.suelo.length, n.rasgos.filter((r) => r.usado).length, dejados.size, sinDescubrirte(j, dormidos).length].join('|');
    this.pisadas.set(j.jug.p, sabe);
    const e = exploraPaso(j, dejados, dormidos);
    return 'paso' in e && this.pisadas.get(e.paso) === sabe ? { alto: 'No hay un camino seguro que no hayas probado. Sigue a mano.' } : e;
  }
}

const VARIOS = { cofre: 'cofres', fanal: 'fanales apagados', mercader: 'buhoneros', altar: 'altares', forja: 'forjas', santuario: 'santuarios' } as const;
const NOMBRE_RASGO = { cofre: 'un cofre', fanal: 'un fanal apagado', mercader: 'el buhonero', altar: 'un altar', forja: 'una forja', santuario: 'un santuario' } as const;

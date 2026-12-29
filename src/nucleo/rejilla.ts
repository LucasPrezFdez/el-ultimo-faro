import { CASILLAS, LADO, S, T, type Nivel } from './tipos.ts';

export const DIRS = [-LADO, 1, LADO, -1] as const; // norte, este, sur, oeste
/** Alcance máximo de la vista sobre casillas iluminadas. */
export const LADOS_VISTA = 14;
export const xDe = (p: number): number => p % LADO;
export const yDe = (p: number): number => (p / LADO) | 0;
export const enP = (x: number, y: number): number => y * LADO + x;
export const dentro = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < LADO && y < LADO;

export function distancia(a: number, b: number): number {
  return Math.abs((a % LADO) - (b % LADO)) + Math.abs(((a / LADO) | 0) - ((b / LADO) | 0));
}

/** Vecinos ortogonales, precalculados. */
export const VECINOS: readonly (readonly number[])[] = Array.from({ length: CASILLAS }, (_, p) => {
  const x = xDe(p);
  const y = yDe(p);
  const v: number[] = [];
  if (y > 0) v.push(p - LADO);
  if (x < LADO - 1) v.push(p + 1);
  if (y < LADO - 1) v.push(p + LADO);
  if (x > 0) v.push(p - 1);
  return v;
});

/** Dirección unitaria de a hacia b si están en línea ortogonal; 0 si no. */
export function direccion(a: number, b: number): number {
  if (a === b) return 0;
  if (xDe(a) === xDe(b)) return b > a ? LADO : -LADO;
  if (yDe(a) === yDe(b)) return b > a ? 1 : -1;
  return 0;
}

/** Dirección ortogonal dominante de a hacia b. */
export function dirDominante(a: number, b: number): number {
  const dx = xDe(b) - xDe(a);
  const dy = yDe(b) - yDe(a);
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? 1 : -1;
  return dy > 0 ? LADO : -LADO;
}

/** p + dir si no se sale de la rejilla; −1 si se sale. */
export function paso(p: number, dir: number): number {
  const q = p + dir;
  if (q < 0 || q >= CASILLAS) return -1;
  if ((dir === 1 || dir === -1) && yDe(q) !== yDe(p)) return -1;
  return q;
}

/** Rombo de radio r alrededor de p (incluye p). */
export function rombo(p: number, r: number): number[] {
  const res: number[] = [];
  const x0 = xDe(p);
  const y0 = yDe(p);
  for (let dy = -r; dy <= r; dy++) {
    const w = r - Math.abs(dy);
    for (let dx = -w; dx <= w; dx++) if (dentro(x0 + dx, y0 + dy)) res.push(enP(x0 + dx, y0 + dy));
  }
  return res;
}

export const esSolido = (t: number): boolean => t === T.vacio || t === T.muro || t === T.columna || t === T.cristal;
export const tapaVista = (n: Nivel, p: number): boolean => {
  const t = n.terreno[p]!;
  return t === T.vacio || t === T.muro || t === T.columna || t === T.puerta || n.superficie[p] === S.tinta;
};

/**
 * Trazos de Bresenham precalculados entre cada par de casillas a distancia corta.
 * La clave (menor → mayor) garantiza la simetría.
 */
const trazos = new Map<number, readonly number[]>();
export function trazo(a: number, b: number): readonly number[] {
  const i = a < b ? a : b;
  const j = a < b ? b : a;
  const clave = i * CASILLAS + j;
  let r = trazos.get(clave);
  if (r) return r;
  const lista: number[] = [];
  let x = xDe(i);
  let y = yDe(i);
  const x1 = xDe(j);
  const y1 = yDe(j);
  const dx = Math.abs(x1 - x);
  const dy = -Math.abs(y1 - y);
  const sx = x < x1 ? 1 : -1;
  const sy = y < y1 ? 1 : -1;
  let err = dx + dy;
  while (x !== x1 || y !== y1) {
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
    if (x !== x1 || y !== y1) lista.push(enP(x, y));
  }
  r = lista;
  trazos.set(clave, r);
  return r;
}

/** Línea de visión simétrica: ninguna casilla intermedia tapa la vista. */
export function hayLinea(n: Nivel, a: number, b: number): boolean {
  for (const p of trazo(a, b)) if (tapaVista(n, p)) return false;
  return true;
}

/**
 * Distancias por pasos desde `origen`. `coste` devuelve si se puede entrar.
 * −1 = inalcanzable. Los orígenes cuentan aunque no sean transitables.
 */
const cola = new Int32Array(CASILLAS);
export function distancias(origen: number, pasa: (p: number) => boolean, hasta = CASILLAS): Int16Array {
  const d = new Int16Array(CASILLAS).fill(-1);
  d[origen] = 0;
  let ini = 0;
  let fin = 0;
  cola[fin++] = origen;
  while (ini < fin) {
    const p = cola[ini++]!;
    const n = d[p]! + 1;
    if (n > hasta) break;
    for (const q of VECINOS[p]!) {
      if (d[q] !== -1 || !pasa(q)) continue;
      d[q] = n;
      cola[fin++] = q;
    }
  }
  return d;
}

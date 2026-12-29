// Generación procedural de plantas. Cada bioma tiene su propio generador; todos
// comparten la máscara circular, la comprobación de conexión y el reparto.
import { CAMARAS, type DefCamara } from '../datos/camaras.ts';
import type { Azar } from './azar.ts';
import { EQ } from './equilibrio.ts';
import { dentro, distancias, distancia, enP, esSolido, rombo, VECINOS, xDe, yDe } from './rejilla.ts';
import { CASILLAS, LADO, S, T, type Bioma, type Nivel, type Rasgo, type TipoRasgo } from './tipos.ts';

export const BIOMAS: readonly Bioma[] = ['galeria', 'viviendas', 'maquinas', 'coral', 'fosa'];
export const biomaDe = (piso: number): Bioma => BIOMAS[Math.floor(piso / 3)]!;
export const esPisoJefe = (piso: number): boolean => piso % 3 === 2;

const C = 10; // centro
const r2 = (p: number) => (xDe(p) - C) ** 2 + (yDe(p) - C) ** 2;
const INTERIOR: readonly number[] = Array.from({ length: CASILLAS }, (_, p) => p).filter((p) => r2(p) <= 90);
const esInterior = new Uint8Array(CASILLAS);
for (const p of INTERIOR) esInterior[p] = 1;

export const transitable = (t: number): boolean => !esSolido(t);

function lienzo(relleno: number): number[] {
  const t = new Array<number>(CASILLAS).fill(T.vacio);
  for (const p of INTERIOR) t[p] = relleno;
  for (let p = 0; p < CASILLAS; p++) {
    if (t[p] !== T.vacio) continue;
    const x = xDe(p);
    const y = yDe(p);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dentro(x + dx, y + dy) && esInterior[enP(x + dx, y + dy)]) t[p] = T.muro;
  }
  return t;
}

// ── Galería: anillos concéntricos unidos por puertas, con cristales ──
function anillos(a: Azar): number[] {
  const t = lienzo(T.suelo);
  const radios = a.elige([[3.4, 6.6], [2.6, 5.8], [4.2, 7.2], [5]]);
  for (const r of radios) {
    const anillo = INTERIOR.filter((p) => Math.abs(Math.sqrt(r2(p)) - r) < 0.55);
    for (const p of anillo) t[p] = a.prob(0.3) ? T.cristal : T.muro;
    // Huecos repartidos por sectores para que siempre haya varias rutas.
    const huecos = r < 4 ? 3 : 5;
    const giro = a.real() * Math.PI * 2;
    for (let i = 0; i < huecos; i++) {
      const ang = giro + (i * 2 * Math.PI) / huecos + (a.real() - 0.5) * 0.5;
      for (let d = r - 1; d <= r + 1; d += 0.34) {
        const p = enP(Math.round(C + Math.cos(ang) * d), Math.round(C + Math.sin(ang) * d));
        if (t[p] === T.muro || t[p] === T.cristal) t[p] = T.suelo;
        const q = enP(Math.round(C + Math.cos(ang + 0.7 / r) * d), Math.round(C + Math.sin(ang + 0.7 / r) * d));
        if (i % 2 === 0 && (t[q] === T.muro || t[q] === T.cristal)) t[q] = T.suelo;
      }
    }
  }
  // Tabiques radiales sueltos.
  for (let i = 0; i < a.entero(2, 4); i++) {
    const ang = a.real() * Math.PI * 2;
    for (let d = 7.5; d < 9.6; d += 0.5) {
      const p = enP(Math.round(C + Math.cos(ang) * d), Math.round(C + Math.sin(ang) * d));
      if (esInterior[p] && a.prob(0.8)) t[p] = T.muro;
    }
  }
  return t;
}

// ── Viviendas: partición en salas con puertas y charcos ──
function salas(a: Azar): number[] {
  const t = lienzo(T.suelo);
  const divide = (x0: number, y0: number, x1: number, y1: number, prof: number) => {
    const an = x1 - x0;
    const al = y1 - y0;
    if (prof <= 0 || (an < 8 && al < 8)) return;
    const vertical = an > al ? true : al > an ? false : a.prob(0.5);
    if (vertical) {
      if (an < 8) return;
      const c = a.entero(x0 + 3, x1 - 3);
      muroConPuertas(y0, y1, (k) => enP(c, k));
      divide(x0, y0, c - 1, y1, prof - 1);
      divide(c + 1, y0, x1, y1, prof - 1);
    } else {
      if (al < 8) return;
      const c = a.entero(y0 + 3, y1 - 3);
      muroConPuertas(x0, x1, (k) => enP(k, c));
      divide(x0, y0, x1, c - 1, prof - 1);
      divide(x0, c + 1, x1, y1, prof - 1);
    }
  };
  const muroConPuertas = (k0: number, k1: number, pos: (k: number) => number) => {
    const tramo: number[] = [];
    for (let k = k0; k <= k1; k++) if (esInterior[pos(k)]) tramo.push(pos(k));
    for (const p of tramo) t[p] = T.muro;
    const libres = a.baraja(tramo.slice(1, -1));
    for (const p of libres.slice(0, tramo.length > 9 ? 3 : 2)) t[p] = a.prob(0.6) ? T.puerta : T.suelo;
  };
  divide(1, 1, LADO - 2, LADO - 2, 4);
  // Una puerta no puede quedar tapada por el tabique perpendicular.
  for (const p of INTERIOR) {
    if (t[p] !== T.puerta && !(t[p] === T.suelo && VECINOS[p]!.filter((q) => esSolido(t[q]!)).length >= 2)) continue;
    const [n, e, s, o] = [p - LADO, p + 1, p + LADO, p - 1];
    const pasoV = !esSolido(t[n]!) || !esSolido(t[s]!);
    const pasoH = !esSolido(t[e]!) || !esSolido(t[o]!);
    if (pasoV && esSolido(t[n]!) !== esSolido(t[s]!) && !pasoH) for (const q of [n, s]) if (esInterior[q] && esSolido(t[q]!)) t[q] = T.suelo;
    if (pasoH && esSolido(t[e]!) !== esSolido(t[o]!) && !pasoV) for (const q of [e, o]) if (esInterior[q] && esSolido(t[q]!)) t[q] = T.suelo;
  }
  manchas(a, t, T.agua, a.entero(3, 5), 5, 14);
  return t;
}

// ── Máquinas: nave abierta con bloques, columnas y rejillas de vapor ──
function maquinas(a: Azar): number[] {
  const t = lienzo(T.suelo);
  const bloques = a.entero(7, 10);
  for (let i = 0; i < bloques; i++) {
    const w = a.entero(1, 4);
    const h = w > 2 ? a.entero(1, 2) : a.entero(2, 4);
    const x = a.entero(2, LADO - 3 - w);
    const y = a.entero(2, LADO - 3 - h);
    let libre = true;
    for (let dy = -1; dy <= h && libre; dy++) for (let dx = -1; dx <= w; dx++) if (t[enP(x + dx, y + dy)] !== T.suelo) libre = false;
    if (!libre) continue;
    for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) t[enP(x + dx, y + dy)] = T.muro;
  }
  for (let y = 3; y < LADO - 3; y += 4) for (let x = 3; x < LADO - 3; x += 4) if (t[enP(x, y)] === T.suelo && a.prob(0.5)) t[enP(x, y)] = T.columna;
  for (let i = 0; i < a.entero(4, 6); i++) {
    // Conductos rectos: se cruzan de un paso o se rodean.
    let p = a.elige(INTERIOR);
    const d = a.elige([1, LADO]);
    for (let k = 0; k < a.entero(2, 5); k++, p += d) if (t[p] === T.suelo) t[p] = T.vapor;
  }
  return t;
}

// ── Coral: autómata celular ──
function cueva(a: Azar): number[] {
  let t = lienzo(T.suelo);
  for (const p of INTERIOR) if (a.prob(0.4)) t[p] = T.muro;
  for (let k = 0; k < 4; k++) {
    const s = [...t];
    for (const p of INTERIOR) {
      let m = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && esSolido(t[p + dy * LADO + dx]!)) m++;
      s[p] = m >= 5 ? T.muro : m <= 3 ? T.suelo : t[p]!;
    }
    t = s;
  }
  manchas(a, t, T.coral, a.entero(4, 6), 2, 5);
  manchas(a, t, T.agua, a.entero(1, 3), 4, 9);
  return t;
}

// ── Fosa: plataformas rotas por simas ──
function fosa(a: Azar): number[] {
  const t = lienzo(T.suelo);
  manchas(a, t, T.sima, a.entero(5, 7), 5, 13);
  for (let i = 0; i < a.entero(5, 9); i++) {
    const p = a.elige(INTERIOR);
    for (const q of rombo(p, a.prob(0.35) ? 1 : 0)) if (t[q] === T.suelo) t[q] = a.prob(0.8) ? T.columna : T.muro;
  }
  manchas(a, t, T.agua, a.entero(0, 2), 3, 7);
  return t;
}

/** Crece manchas orgánicas de un terreno sobre suelo. */
function manchas(a: Azar, t: number[], tipo: number, cuantas: number, min: number, max: number): void {
  for (let i = 0; i < cuantas; i++) {
    const candidatos = INTERIOR.filter((p) => t[p] === T.suelo);
    if (!candidatos.length) return;
    const borde = [a.elige(candidatos)];
    let quedan = a.entero(min, max);
    while (quedan > 0 && borde.length) {
      const p = borde.splice(Math.floor(a.real() * borde.length), 1)[0]!;
      if (t[p] !== T.suelo) continue;
      t[p] = tipo;
      quedan--;
      for (const q of VECINOS[p]!) if (t[q] === T.suelo) borde.push(q);
    }
  }
}

function arena(a: Azar, bioma: Bioma): number[] {
  const t = lienzo(T.suelo);
  const adorno = bioma === 'galeria' ? T.cristal : T.columna;
  // Coberturas simétricas para poder cortar la línea de visión.
  const giro = a.elige([0, Math.PI / 8, Math.PI / 6]);
  const n = a.elige([4, 6, 8]);
  const r = a.elige([4.5, 5.5]);
  for (let i = 0; i < n; i++) {
    const ang = giro + (i * 2 * Math.PI) / n;
    const p = enP(Math.round(C + Math.cos(ang) * r), Math.round(C + Math.sin(ang) * r));
    t[p] = adorno;
    if (n === 4) t[p + (a.prob(0.5) ? 1 : LADO)] = adorno;
  }
  if (bioma === 'viviendas') manchas(a, t, T.agua, 3, 6, 12);
  if (bioma === 'maquinas') for (const ang of [0, 1, 2, 3]) {
    const x = C + [7, 0, -7, 0][ang]!;
    const y = C + [0, 7, 0, -7][ang]!;
    for (const p of rombo(enP(x, y), 1)) if (t[p] === T.suelo) t[p] = T.vapor;
  }
  if (bioma === 'coral') manchas(a, t, T.coral, 4, 2, 4);
  return t;
}

const GENERADORES: Record<Bioma, (a: Azar) => number[]> = { galeria: anillos, viviendas: salas, maquinas, coral: cueva, fosa };

/** Paso normal: ni sólido, ni sima. */
const pisable = (t: number) => !esSolido(t) && t !== T.sima && t !== T.profunda;

function componenteMayor(t: number[]): Set<number> {
  const visto = new Set<number>();
  let mejor: number[] = [];
  for (const p of INTERIOR) {
    if (visto.has(p) || !pisable(t[p]!)) continue;
    const d = distancias(p, (q) => pisable(t[q]!));
    const comp: number[] = [];
    for (let q = 0; q < CASILLAS; q++) if (d[q]! >= 0) {
      comp.push(q);
      visto.add(q);
    }
    if (comp.length > mejor.length) mejor = comp;
  }
  return new Set(mejor);
}

export interface Planta {
  nivel: Nivel;
  /** Casillas donde pueden aparecer enemigos, barajadas. */
  puestos: number[];
  /** Enemigos que van en un sitio fijo, dormidos. */
  guardas: { p: number; elite: boolean }[];
}

interface Sello {
  def: DefCamara;
  /** Casilla y letra del plano. */
  celdas: [number, string][];
  centro: number;
}
/** Estampa una cámara girada al azar en un hueco del interior; la puerta queda abierta. */
function sellaCamara(a: Azar, t: number[], bioma: Bioma): Sello | null {
  const def = a.elige(CAMARAS.filter((c) => !c.biomas || c.biomas.includes(bioma)));
  const giro = a.entero(0, 3);
  const gira = (x: number, y: number): [number, number] => (giro === 0 ? [x, y] : giro === 1 ? [-y, x] : giro === 2 ? [-x, -y] : [y, -x]);
  const cabeEn = (p: number) => {
    const [px, py] = gira(0, 3);
    const fuera = enP(xDe(p) + px, yDe(p) + py);
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (r2(enP(xDe(p) + dx, yDe(p) + dy)) > EQ.radioPlanta2 + 14) return false;
    return r2(fuera) <= EQ.radioPlanta2;
  };
  const sitios = INTERIOR.filter((p) => r2(p) <= 40 && cabeEn(p));
  if (!sitios.length) return null;
  const centro = a.elige(sitios);
  const en = (x: number, y: number) => {
    const [gx, gy] = gira(x, y);
    return enP(xDe(centro) + gx, yDe(centro) + gy);
  };
  const celdas: [number, string][] = [];
  for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) celdas.push([en(x - 2, y - 2), def.plano[y]![x]!]);
  for (const [p, c] of celdas) t[p] = c === '#' ? T.muro : c === 'w' ? T.agua : c === '~' || c === 'P' ? T.profunda : T.suelo;
  if (esSolido(t[en(0, 3)]!)) t[en(0, 3)] = T.suelo;
  return { def, celdas, centro };
}

export function generaPlanta(a: Azar, piso: number): Planta {
  const bioma = biomaDe(piso);
  const jefe = esPisoJefe(piso);
  for (let intento = 0; ; intento++) {
    const r = intenta(a, piso, bioma, jefe, intento > 60);
    if (r) return r;
  }
}

function intenta(a: Azar, piso: number, bioma: Bioma, jefe: boolean, laxo: boolean): Planta | null {
  const t = jefe ? arena(a, bioma) : GENERADORES[bioma](a);
  const sello = !jefe && a.prob(EQ.camaras) ? sellaCamara(a, t, bioma) : null;
  if (!jefe) for (const p of INTERIOR) if (r2(p) > EQ.radioPlanta2) t[p] = T.muro;
  const deCamara = new Map(sello?.celdas.filter(([p, c]) => c !== '#' && t[p] !== T.muro) ?? []);
  // La cámara tiene que quedar entera dentro de la torre.
  if (sello && deCamara.size !== sello.celdas.filter(([, c]) => c !== '#').length) return null;
  const comp = componenteMayor(t);
  if (comp.size < 90) return null;
  // Lo aislado se rellena para que no haya zonas inalcanzables.
  for (const p of INTERIOR) if (pisable(t[p]!) && !comp.has(p)) t[p] = T.muro;
  const pasa = (p: number) => pisable(t[p]!);
  if (sello && ![...deCamara].every(([p]) => comp.has(p) || t[p] === T.profunda)) return null;
  const suelos = [...comp].filter((p) => t[p] === T.suelo && !deCamara.has(p));

  let entrada: number;
  let salida: number;
  if (jefe) {
    entrada = enP(C, LADO - 3);
    salida = enP(C, 2);
    if (t[entrada] !== T.suelo) for (const q of [entrada, entrada - LADO]) t[q] = T.suelo;
    t[salida] = T.suelo;
    if (t[salida + LADO] !== T.suelo) t[salida + LADO] = T.suelo;
  } else {
    entrada = a.elige(suelos.filter((p) => r2(p) >= EQ.radioPlanta2 * 0.5 && (!sello || distancia(p, sello.centro) >= 7)));
    if (entrada === undefined) return null;
    const d = distancias(entrada, pasa);
    const max = Math.max(...suelos.map((p) => d[p]!));
    if (max < 13 && !laxo) return null;
    const lejos = suelos.filter((p) => d[p]! >= Math.max(max * 0.8, laxo ? 1 : 11));
    if (!lejos.length) return null;
    salida = a.elige(lejos);
  }
  t[salida] = T.escalera;

  // Rasgos: bloquean el paso, así que se comprueba que no corten nada.
  const rasgos: Rasgo[] = [];
  const bloqueado = new Set<number>();
  const cabe = (p: number) => {
    if (t[p] !== T.suelo || p === entrada || bloqueado.has(p)) return false;
    if (distancia(p, entrada) < 3 || distancia(p, salida) < 2) return false;
    bloqueado.add(p);
    const d = distancias(entrada, (q) => pisable(t[q]!) && !bloqueado.has(q));
    let ok = true;
    for (const q of comp) if (!bloqueado.has(q) && d[q]! < 0) ok = false;
    for (const q of bloqueado) if (!VECINOS[q]!.some((v) => d[v]! >= 0)) ok = false;
    if (!ok) bloqueado.delete(p);
    return ok;
  };
  if (sello)
    for (const [p, c] of deCamara) {
      const tipo: TipoRasgo | null = c === 'C' || c === 'X' ? 'cofre' : c === 'V' ? 'santuario' : null;
      if (!tipo) continue;
      if (!cabe(p)) return null;
      rasgos.push(c === 'X' ? { tipo, p, usado: false, abisal: true, guardado: true } : { tipo, p, usado: false, ...(tipo === 'cofre' && sello!.def.id === 'tesoro' ? { guardado: true } : {}) });
    }
  const pon = (tipo: TipoRasgo, preferido?: (p: number) => boolean) => {
    const lista = a.baraja(suelos);
    const p = (preferido && lista.find((q) => preferido(q) && cabe(q))) ?? lista.find(cabe);
    if (p !== undefined) rasgos.push({ tipo, p, usado: false });
  };
  const rincon = (p: number) => VECINOS[p]!.filter((q) => esSolido(t[q]!)).length >= 2;
  if (jefe) {
    pon('fanal', (p) => xDe(p) < C - 5);
    pon('fanal', (p) => xDe(p) > C + 5);
  } else {
    const cofres = a.entero(2, 3) + (a.prob(0.3) ? 1 : 0);
    for (let i = 0; i < cofres; i++) pon('cofre', rincon);
    for (let i = 0; i < a.entero(1, 3); i++) pon('fanal', (p) => rasgos.every((o) => distancia(o.p, p) > 5));
    // Una sala especial garantizada por planta y, a veces, otra.
    const especiales = a.baraja(['mercader', 'altar', 'forja', 'santuario'] as TipoRasgo[]);
    // El buhonero espera siempre en la segunda planta de cada bioma: las perlas tienen dónde gastarse.
    if (piso % 3 === 1) especiales.sort((x, y) => Number(y === 'mercader') - Number(x === 'mercader'));
    pon(especiales[0]!);
    if (a.prob(0.35)) pon(especiales[1]!);
  }

  // Marea: se inunda de lo más lejano a la salida hacia ella.
  const dSal = distancias(salida, (q) => !esSolido(t[q]!));
  const ordenMarea = INTERIOR.filter((p) => dSal[p]! >= 0 && t[p] !== T.sima && p !== salida && !bloqueado.has(p)).sort((x, y) => dSal[y]! - dSal[x]! || x - y);

  const dEnt = distancias(entrada, pasa);
  const puestos = a.baraja([...comp].filter((p) => (t[p] === T.suelo || t[p] === T.agua) && !bloqueado.has(p) && !deCamara.has(p) && dEnt[p]! >= 7 && p !== salida));
  if (!jefe && puestos.length <= 30) return null;
  const nivel: Nivel = {
    piso,
    bioma,
    terreno: t,
    superficie: new Array<number>(CASILLAS).fill(0),
    supTurnos: new Array<number>(CASILLAS).fill(0),
    explorado: new Array<number>(CASILLAS).fill(0),
    entrada,
    salida,
    rasgos,
    suelo: [],
    turnosAqui: 0,
    marea: jefe ? EQ.mareaJefe : EQ.marea,
    ordenMarea,
    inundadas: 0,
    esJefe: jefe,
  };
  // Algo de aceite y perlas por el suelo.
  const sueltos = a.baraja(suelos.filter((p) => p !== entrada && p !== salida && !bloqueado.has(p)));
  for (let i = 0; i < (jefe ? 1 : a.entero(2, 3)); i++) nivel.suelo.push({ p: sueltos[i]!, tipo: 'aceite', n: a.entero(6, 10) });
  if (!jefe) nivel.suelo.push({ p: sueltos[4]!, tipo: 'perlas', n: a.entero(3, 6) + Math.floor(piso / 3) });
  if (!jefe && a.prob(0.4)) nivel.suelo.push({ p: sueltos[5]!, tipo: 'pagina', n: BIOMAS.indexOf(bioma) * 4 + a.entero(0, 3) });
  const guardas: Planta['guardas'] = [];
  if (sello) {
    const SUP: Record<string, number> = { a: S.aceite, t: S.tinta, s: S.sal, r: S.resplandor };
    for (const [p, c] of deCamara) {
      if (SUP[c]) {
        nivel.superficie[p] = SUP[c]!;
        nivel.supTurnos[p] = 9999;
      }
      if (c === 'o') nivel.suelo.push({ p, tipo: 'aceite', n: a.entero(6, 9) });
      if (c === 'p' || c === 'P') nivel.suelo.push({ p, tipo: 'perlas', n: a.entero(3, 5) + Math.floor(piso / 3) });
      if (c === 'g' || c === 'G') guardas.push({ p, elite: c === 'G' });
    }
    // El relicario está oscuro también bajo su guardián, y el polvorín empapado.
    if (sello.def.id === 'relicario' || sello.def.id === 'polvorin') for (const g of guardas) {
      nivel.superficie[g.p] = sello.def.id === 'relicario' ? S.tinta : S.aceite;
      nivel.supTurnos[g.p] = 9999;
    }
    nivel.camara = { tipo: sello.def.id, casillas: [...deCamara.keys()], vista: false };
  }
  return { nivel, puestos, guardas };
}

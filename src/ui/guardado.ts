// Persistencia. Recibe el almacén para poder probarse sin navegador.
import { existe } from '../datos/catalogo.ts';
import { Juego, VERSION } from '../nucleo/motor.ts';
import { CASILLAS, PLANTAS, type Partida } from '../nucleo/tipos.ts';
import { AJUSTES_BASE, type Ajustes } from './ajustes.ts';
import { sanea } from './teclas.ts';

export interface Almacen {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
}
export const CLAVES = { partida: 'faro:partida', copia: 'faro:partida:copia', danada: 'faro:partida:danada', ajustes: 'faro:ajustes', progreso: 'faro:progreso' } as const;

/** Almacén en memoria: si el navegador bloquea localStorage el juego sigue. */
export function almacenMemoria(): Almacen {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) };
}
export function almacenDelNavegador(): Almacen {
  try {
    localStorage.setItem('faro:prueba', '1');
    localStorage.removeItem('faro:prueba');
    return localStorage;
  } catch {
    return almacenMemoria();
  }
}

/** De la versión n a la n+1. Vacío mientras solo exista una. */
export const MIGRACIONES: Record<number, (g: Record<string, unknown>) => Record<string, unknown>> = {};

const esObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const entero = (x: unknown, min: number, max: number) => typeof x === 'number' && Number.isInteger(x) && x >= min && x <= max;
const finito = (x: unknown) => typeof x === 'number' && Number.isFinite(x);

/** Devuelve una partida utilizable o el motivo por el que no lo es. */
export function valida(x: unknown): { partida: Partida } | { error: string } {
  if (!esObj(x)) return { error: 'no es una partida' };
  let g: Record<string, unknown> = x;
  while (typeof g.version === 'number' && g.version < VERSION && MIGRACIONES[g.version]) g = MIGRACIONES[g.version]!(g);
  if (g.version !== VERSION) return { error: 'es de una versión incompatible' };
  const n = g.nivel;
  const j = g.jugador;
  if (!esObj(n) || !esObj(j) || !esObj(g.marcas) || !Array.isArray(g.seres) || !Array.isArray(g.pendientes)) return { error: 'está incompleta' };
  if (!['jugando', 'victoria', 'derrota'].includes(g.estado as string)) return { error: 'tiene un estado desconocido' };
  if (!entero(n.piso, 0, PLANTAS - 1)) return { error: 'tiene una planta imposible' };
  for (const k of ['terreno', 'superficie', 'supTurnos', 'explorado']) {
    const l = n[k];
    if (!Array.isArray(l) || l.length !== CASILLAS || !l.every(finito)) return { error: 'tiene el mapa dañado' };
  }
  if (!Array.isArray(n.rasgos) || !Array.isArray(n.suelo) || !Array.isArray(n.ordenMarea)) return { error: 'tiene el mapa dañado' };
  if (!entero(j.p, 0, CASILLAS - 1) || !finito(j.vida) || !finito(j.luz) || !finito(g.azar) || !entero(j.farol, 0, 2)) return { error: 'tiene datos imposibles' };
  const listas = [j.reliquias, j.consumibles, j.pactos, j.habilidades, j.estados];
  if (!listas.every(Array.isArray)) return { error: 'está incompleta' };
  const ids = [
    ...(j.reliquias as string[]),
    ...(j.consumibles as string[]),
    ...(j.pactos as string[]),
    ...(j.habilidades as { id: string }[]).map((h) => h?.id),
    ...[j.arma, j.abrigo, j.farolObj].filter((i) => i !== null),
    ...(g.seres as { def: string }[]).map((s) => s?.def),
    ...(n.suelo as { tipo: string; id?: string }[]).filter((s) => s?.tipo === 'objeto').map((s) => s.id),
  ];
  if (!ids.every((i) => typeof i === 'string' && existe(i))) return { error: 'usa contenido que ya no existe' };
  const partida = g as unknown as Partida;
  try {
    const c = new Juego(structuredClone(partida));
    if (!Number.isFinite(c.vidaMax()) || !Number.isFinite(c.luzMax())) return { error: 'tiene datos imposibles' };
    c.vision();
    for (const s of c.g.seres) c.danoIntencion(s);
  } catch {
    return { error: 'no se puede abrir' };
  }
  return { partida };
}

function lee(a: Almacen, clave: string): unknown {
  const t = a.getItem(clave);
  if (t === null) return undefined;
  try {
    return JSON.parse(t);
  } catch {
    return null;
  }
}

/** Guarda. La copia de seguridad se renueva al estrenar planta. */
export function guardaPartida(a: Almacen, g: Partida): boolean {
  try {
    const t = JSON.stringify(g);
    a.setItem(CLAVES.partida, t);
    if (g.nivel.turnosAqui === 0) a.setItem(CLAVES.copia, t);
    return true;
  } catch {
    return false;
  }
}
export function cargaPartida(a: Almacen): { partida: Partida | null; aviso?: string } {
  const x = lee(a, CLAVES.partida);
  if (x === undefined) return { partida: null };
  const v = valida(x);
  if ('partida' in v) return { partida: v.partida.estado === 'jugando' ? v.partida : null };
  // Se aparta lo dañado (por si se puede rescatar) y se prueba la copia.
  try {
    a.setItem(CLAVES.danada, a.getItem(CLAVES.partida) ?? '');
  } catch {
    /* sin espacio: se pierde solo el fichero dañado */
  }
  const c = valida(lee(a, CLAVES.copia));
  if ('partida' in c && c.partida.estado === 'jugando') {
    guardaPartida(a, c.partida);
    return { partida: c.partida, aviso: `La partida guardada ${v.error}. Se ha recuperado desde el comienzo de la planta ${c.partida.nivel.piso + 1}.` };
  }
  a.removeItem(CLAVES.partida);
  return { partida: null, aviso: `La partida guardada ${v.error} y no se ha podido recuperar.` };
}
export function borraPartida(a: Almacen): void {
  a.removeItem(CLAVES.partida);
  a.removeItem(CLAVES.copia);
}

// ── Exportar e importar ──
const PREFIJO = 'FARO1';
const suma = (s: string): string => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(36);
};
async function pasa(b: Uint8Array, t: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const r = new Response(new Blob([b as BlobPart]).stream().pipeThrough(t as unknown as ReadableWritablePair<Uint8Array, Uint8Array>));
  return new Uint8Array(await r.arrayBuffer());
}
export async function exporta(g: Partida): Promise<string> {
  const b = await pasa(new TextEncoder().encode(JSON.stringify(g)), new CompressionStream('deflate-raw'));
  let s = '';
  for (const x of b) s += String.fromCharCode(x);
  const c = btoa(s);
  return `${PREFIJO}.${suma(c)}.${c}`;
}
export async function importa(texto: string): Promise<{ partida: Partida } | { error: string }> {
  const [p, s, c] = texto.replace(/\s+/g, '').split('.');
  if (p !== PREFIJO || !s || !c) return { error: 'El texto no es una partida de El Último Faro.' };
  if (suma(c) !== s) return { error: 'El texto está incompleto o se ha modificado.' };
  try {
    const b = await pasa(Uint8Array.from(atob(c), (x) => x.charCodeAt(0)), new DecompressionStream('deflate-raw'));
    const v = valida(JSON.parse(new TextDecoder().decode(b)));
    return 'partida' in v ? v : { error: `La partida ${v.error}.` };
  } catch {
    return { error: 'No se ha podido leer el texto.' };
  }
}

// ── Ajustes ──
export function cargaAjustes(a: Almacen, prefiereQuieto = false): Ajustes {
  const base: Ajustes = { ...AJUSTES_BASE, movimientoReducido: prefiereQuieto, teclas: {} };
  const x = lee(a, CLAVES.ajustes);
  if (!esObj(x)) return base;
  const pct = (v: unknown, d: number, min = 0, max = 1) => (typeof v === 'number' && v >= min && v <= max ? v : d);
  const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
  const uno = <V>(v: unknown, l: readonly V[], d: V) => (l.includes(v as V) ? (v as V) : d);
  return {
    volumenEfectos: pct(x.volumenEfectos, base.volumenEfectos),
    volumenMusica: pct(x.volumenMusica, base.volumenMusica),
    altoContraste: bool(x.altoContraste, base.altoContraste),
    paleta: uno(x.paleta, ['normal', 'rojoverde', 'azulamarillo'] as const, base.paleta),
    movimientoReducido: bool(x.movimientoReducido, base.movimientoReducido),
    escalaTexto: pct(x.escalaTexto, 1, 0.85, 1.5),
    subtitulos: bool(x.subtitulos, base.subtitulos),
    velocidad: uno(x.velocidad, [1, 2, 4] as const, 1),
    consejos: bool(x.consejos, true),
    ayuda: uno(x.ayuda, [1, 0.75, 0.5] as const, 1),
    teclas: sanea(x.teclas),
  };
}
export function guardaAjustes(a: Almacen, x: Ajustes): void {
  try {
    a.setItem(CLAVES.ajustes, JSON.stringify(x));
  } catch {
    /* sin almacén: los ajustes duran lo que la sesión */
  }
}

// Persistencia. Recibe el almacén para poder probarse sin navegador.
import { ALIADOS, CLASES, ENEMIGOS, HABILIDADES, JEFES, objeto, OBJETOS, PACTOS } from '../datos/catalogo.ts';
import { CAMARAS } from '../datos/camaras.ts';
import { PAGINAS } from '../datos/cuaderno.ts';
import { MAX_GUARDIA } from '../nucleo/guardias.ts';
import { Juego, MAX_CONSUMIBLES, MAX_RELIQUIAS, VERSION } from '../nucleo/motor.ts';
import { CASILLAS, PLANTAS, S, T, type AccionOpcion, type Hueco, type Partida } from '../nucleo/tipos.ts';
import { AJUSTES_BASE, type Ajustes } from './ajustes.ts';
import { ESTADOS, NOMBRE_BIOMA, RASGOS } from './narrador.ts';
import { sanea } from './teclas.ts';

export interface Almacen {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
  /** Solo dura lo que la pestaña. */
  temporal?: true;
}
export const CLAVES = { partida: 'faro:partida', copia: 'faro:partida:copia', danada: 'faro:partida:danada', ajustes: 'faro:ajustes', progreso: 'faro:progreso' } as const;

/** Almacén en memoria: si el navegador bloquea localStorage el juego sigue. */
export function almacenMemoria(): Almacen {
  const m = new Map<string, string>();
  return { temporal: true, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) };
}
/** Basta con poder leer: aunque esté lleno, lo ya guardado sigue ahí. */
export function almacenDelNavegador(dame: () => Almacen = () => localStorage): Almacen {
  try {
    const a = dame();
    a.getItem(CLAVES.partida);
    return a;
  } catch {
    return almacenMemoria();
  }
}

/** De la versión n a la n+1. Vacío mientras solo exista una. */
export const MIGRACIONES: Record<number, (g: Record<string, unknown>) => Record<string, unknown>> = {};

const esObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const entero = (x: unknown, min: number, max: number) => typeof x === 'number' && Number.isInteger(x) && x >= min && x <= max;
const finito = (x: unknown, min = -1e9): x is number => typeof x === 'number' && Number.isFinite(x) && x >= min;
const casilla = (x: unknown) => entero(x, 0, CASILLAS - 1);
const lista = (x: unknown, vale: (y: unknown) => boolean): x is unknown[] => Array.isArray(x) && x.every(vale);
const de = (l: readonly { id: string }[]) => {
  const ids = new Set(l.map((x) => x.id));
  return (x: unknown) => typeof x === 'string' && ids.has(x);
};
const esHabilidad = de(HABILIDADES);
const esObjeto = de(OBJETOS);
const esPacto = de(PACTOS);
const esSer = de([...ENEMIGOS, ...JEFES, ...ALIADOS]);
const esClase = de(CLASES);
const esCamara = de(CAMARAS);
const enHueco = (x: unknown, ...huecos: Hueco[]) => esObjeto(x) && huecos.includes(objeto(x as string).hueco);
const TERRENO_MAX = Math.max(...Object.values(T));
const SUPERFICIE_MAX = Math.max(...Object.values(S));

const esEstado = (x: unknown) => esObj(x) && Object.hasOwn(ESTADOS, x.e as string) && finito(x.turnos) && finito(x.pot);
const esVenta = (x: unknown) => esObj(x) && esObjeto(x.objeto) && finito(x.precio, 0);
const esRasgo = (x: unknown) => esObj(x) && Object.hasOwn(RASGOS, x.tipo as string) && casilla(x.p) && typeof x.usado === 'boolean' && (x.abisal === undefined || typeof x.abisal === 'boolean') && (x.aceite === undefined || finito(x.aceite, 0)) && (x.venta === undefined || lista(x.venta, esVenta));
const enSuelo = (x: unknown) => esObj(x) && casilla(x.p) && (x.tipo === 'objeto' ? esObjeto(x.id) : x.tipo === 'pagina' ? entero(x.n, 0, PAGINAS.length - 1) : (x.tipo === 'perlas' || x.tipo === 'aceite') && finito(x.n, 0));
const esIntencion = (x: unknown) => esObj(x) && ['nada', 'mover', 'habilidad'].includes(x.tipo as string) && entero(x.hab, -1, 99) && lista(x.casillas, casilla) && finito(x.en) && finito(x.objetivo);
const serEntero = (x: unknown): boolean =>
  esObj(x) &&
  (x.bando === 'enemigo' || x.bando === 'aliado') &&
  casilla(x.p) &&
  finito(x.vida, 1) &&
  finito(x.vidaMax, 1) &&
  [x.id, x.visto, x.turnos].every((n) => finito(n)) &&
  [x.ataque, x.armadura, x.escudo].every((n) => finito(n, 0)) &&
  entero(x.alerta, 0, 2) &&
  entero(x.fase, 0, 9) &&
  lista(x.estados, esEstado) &&
  lista(x.recargas, (n) => finito(n)) &&
  esIntencion(x.intencion);

const ACCIONES: Record<AccionOpcion['t'], (a: Record<string, unknown>, venta: number) => boolean> = {
  aprender: (a) => esHabilidad(a.id),
  mejorar: (a) => esHabilidad(a.id),
  equipar: (a) => esObjeto(a.id) && (a.sustituye === undefined || entero(a.sustituye, 0, MAX_CONSUMIBLES - 1)),
  fundir: (a) => esObjeto(a.id),
  comprar: (a, venta) => entero(a.i, 0, venta - 1) && (a.sustituye === undefined || entero(a.sustituye, 0, MAX_CONSUMIBLES - 1)),
  cambiar: (a, venta) => esObjeto(a.id) && lista(a.ids, esObjeto) && (a.venta === undefined || entero(a.venta, 0, venta - 1)) && (a.suelo === undefined || casilla(a.suelo)),
  volver: (a) => lista(a.ids, esObjeto) && (a.suelo === undefined || casilla(a.suelo)),
  dejar: (a) => esObjeto(a.id) && casilla(a.p),
  aceite: (a) => finito(a.n, 0) && finito(a.precio, 0),
  pacto: (a) => esPacto(a.id),
  cura: (a) => finito(a.n),
  luz: (a) => finito(a.n),
  nada: () => true,
};
const REFERENCIAS: Record<string, (id: unknown) => boolean> = { habilidad: esHabilidad, objeto: esObjeto, pacto: esPacto };
function esEleccion(x: unknown, rasgos: readonly unknown[]): boolean {
  if (!esObj(x) || typeof x.titulo !== 'string' || typeof x.texto !== 'string') return false;
  if (!['talento', 'botin', 'mercader', 'altar', 'forja', 'santuario'].includes(x.tipo as string)) return false;
  if (x.rasgo !== undefined && !entero(x.rasgo, 0, rasgos.length - 1)) return false;
  const venta = x.rasgo === undefined ? undefined : (rasgos[x.rasgo as number] as { venta?: unknown[] }).venta;
  const opcion = (o: unknown) =>
    esObj(o) &&
    typeof o.texto === 'string' &&
    typeof o.detalle === 'string' &&
    typeof o.disponible === 'boolean' &&
    esObj(o.accion) &&
    Object.hasOwn(ACCIONES, o.accion.t as string) &&
    ACCIONES[o.accion.t as AccionOpcion['t']](o.accion, venta?.length ?? 0) &&
    (o.ref === undefined || (esObj(o.ref) && Object.hasOwn(REFERENCIAS, o.ref.tipo as string) && REFERENCIAS[o.ref.tipo as string]!(o.ref.id)));
  // Sin nada que se pueda elegir, la partida se quedaría parada.
  return lista(x.opciones, opcion) && x.opciones.some((o) => (o as { disponible: boolean }).disponible);
}

/** Devuelve una partida utilizable o el motivo por el que no lo es. */
export function valida(x: unknown): { partida: Partida } | { error: string } {
  if (!esObj(x)) return { error: 'no es una partida' };
  let g: Record<string, unknown> = x;
  while (typeof g.version === 'number' && g.version < VERSION && MIGRACIONES[g.version]) g = MIGRACIONES[g.version]!(g);
  if (g.version !== VERSION) return { error: 'es de una versión incompatible' };
  const n = g.nivel;
  const j = g.jugador;
  const m = g.marcas;
  if (!esObj(n) || !esObj(j) || !esObj(m) || !Array.isArray(g.seres) || !Array.isArray(g.pendientes)) return { error: 'está incompleta' };
  if (!['jugando', 'victoria', 'derrota'].includes(g.estado as string)) return { error: 'tiene un estado desconocido' };

  // Planta
  if (!entero(n.piso, 0, PLANTAS - 1)) return { error: 'tiene una planta imposible' };
  const capas: [unknown, number][] = [[n.terreno, TERRENO_MAX], [n.superficie, SUPERFICIE_MAX], [n.supTurnos, 1e6], [n.explorado, 1]];
  if (!capas.every(([l, max]) => lista(l, (v) => entero(v, 0, max)) && l.length === CASILLAS)) return { error: 'tiene el mapa dañado' };
  if (!Object.hasOwn(NOMBRE_BIOMA, n.bioma as string) || !casilla(n.entrada) || !casilla(n.salida) || !lista(n.ordenMarea, casilla)) return { error: 'tiene el mapa dañado' };
  if (![n.turnosAqui, n.marea, n.inundadas].every((v) => finito(v, 0))) return { error: 'tiene el mapa dañado' };

  if (n.camara !== undefined && !(esObj(n.camara) && esCamara(n.camara.tipo) && lista(n.camara.casillas, casilla) && typeof n.camara.vista === 'boolean')) return { error: 'tiene el mapa dañado' };

  // Contenido: cada id se busca en su propio catálogo.
  if (![j.reliquias, j.consumibles, j.pactos, j.habilidades, j.estados, n.rasgos, n.suelo].every(Array.isArray) || !esObj(j.cont)) return { error: 'está incompleta' };
  const contenido =
    esClase(j.clase) &&
    (j.arma === null || enHueco(j.arma, 'arma')) &&
    (j.abrigo === null || enHueco(j.abrigo, 'abrigo')) &&
    (j.farolObj === null || enHueco(j.farolObj, 'farol')) &&
    lista(j.reliquias, (i) => enHueco(i, 'reliquia')) &&
    lista(j.consumibles, (i) => enHueco(i, 'consumible')) &&
    lista(j.pactos, esPacto) &&
    lista(j.habilidades, (h) => esObj(h) && esHabilidad(h.id)) &&
    lista(g.seres, (s) => esObj(s) && esSer(s.def)) &&
    (g.pisados === undefined || lista(g.pisados, (n) => finito(n)));
  if (!contenido) return { error: 'usa contenido que ya no existe' };
  if (!lista(n.rasgos, esRasgo) || !lista(n.suelo, enSuelo)) return { error: 'tiene el mapa dañado' };

  // Cifras
  const jugando = g.estado === 'jugando';
  const cifras =
    casilla(j.p) &&
    entero(j.farol, 0, 2) &&
    finito(j.vida, jugando ? 1 : -1e9) &&
    [j.luz, j.escudo, j.perlas, j.mejoraGolpe].every((v) => finito(v, 0)) &&
    (j.reliquias as unknown[]).length <= MAX_RELIQUIAS &&
    (j.consumibles as unknown[]).length <= MAX_CONSUMIBLES &&
    lista(j.habilidades, (h) => esObj(h) && entero(h.nivel, 1, 3) && finito(h.recarga, 0)) &&
    lista(j.estados, esEstado) &&
    lista(Object.values(j.cont as object), (v) => finito(v)) &&
    [g.semilla, g.azar, g.sigId].every((v) => finito(v)) &&
    entero(g.turno, 0, 1e9) &&
    finito(g.ayuda, 0) &&
    (g.guardia === undefined || entero(g.guardia, 0, MAX_GUARDIA)) &&
    [m.bajas, m.danoHecho, m.danoRecibido, m.luzGastada, m.turnosOscuro, m.cofres].every((v) => finito(v, 0)) &&
    [m.jefes, m.vistos, m.objetos].every((l) => lista(l, (i) => typeof i === 'string')) &&
    esObj(m.usos) &&
    g.seres.every(serEntero);
  if (!cifras) return { error: 'tiene datos imposibles' };
  if (!g.pendientes.every((e) => esEleccion(e, n.rasgos as unknown[]))) return { error: 'tiene una elección dañada' };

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

/** Guarda. La copia de seguridad se renueva al estrenar planta y al traer una partida. */
export function guardaPartida(a: Almacen, g: Partida, conCopia = g.nivel.turnosAqui === 0): boolean {
  const t = JSON.stringify(g);
  try {
    a.setItem(CLAVES.partida, t);
  } catch {
    return false;
  }
  if (conCopia)
    try {
      a.setItem(CLAVES.copia, t);
    } catch {
      // Mejor sin copia que con la de otra partida.
      a.removeItem(CLAVES.copia);
    }
  return true;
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
    if ('error' in v) return { error: `La partida ${v.error}.` };
    return v.partida.estado === 'jugando' ? v : { error: 'Esa partida ya había terminado.' };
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
  // Antes se guardaba siempre el valor: un «no» sin la marca no dice que se eligiera.
  const elegido = typeof x.movimientoReducido === 'boolean' && (x.movimientoElegido === true || x.movimientoReducido);
  return {
    volumenEfectos: pct(x.volumenEfectos, base.volumenEfectos),
    volumenMusica: pct(x.volumenMusica, base.volumenMusica),
    volumenPrevio: Array.isArray(x.volumenPrevio) && x.volumenPrevio.length === 2 ? [pct(x.volumenPrevio[0], base.volumenEfectos), pct(x.volumenPrevio[1], base.volumenMusica)] : null,
    altoContraste: bool(x.altoContraste, base.altoContraste),
    paleta: uno(x.paleta, ['normal', 'rojoverde', 'azulamarillo'] as const, base.paleta),
    movimientoReducido: elegido ? x.movimientoReducido === true : prefiereQuieto,
    movimientoElegido: elegido,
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
    a.setItem(CLAVES.ajustes, JSON.stringify({ ...x, movimientoReducido: x.movimientoElegido ? x.movimientoReducido : undefined }));
  } catch {
    /* sin almacén: los ajustes duran lo que la sesión */
  }
}

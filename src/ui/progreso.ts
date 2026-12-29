// Lo que queda entre partidas: códice, estadísticas, logros y consejos vistos.
import { CLASES, ENEMIGOS, HABILIDADES, JEFES, OBJETOS } from '../datos/catalogo.ts';
import { PAGINAS } from '../datos/cuaderno.ts';
import { MAX_GUARDIA } from '../nucleo/guardias.ts';
import type { Clase, Partida, Suceso } from '../nucleo/tipos.ts';
import { PLANTAS } from '../nucleo/tipos.ts';
import { diaDe, esFecha, marcaDe, mejor, type MarcaDia } from './dia.ts';
import { CLAVES, type Almacen } from './guardado.ts';

export interface MarcaClase {
  partidas: number;
  victorias: number;
  mejorPlanta: number; // 1..15
  /** Grado más alto que se puede elegir, 0..8. */
  guardia: number;
  /** El último que se eligió. */
  elegida: number;
}
export interface Progreso {
  enemigos: Record<string, number>; // id → veces derrotado (0 = solo visto)
  objetos: string[];
  habilidades: string[];
  clases: Partial<Record<Clase, MarcaClase>>;
  totales: { bajas: number; turnos: number; cofres: number; luz: number; victoriaRapida: number };
  logros: Record<string, string>; // id → fecha
  consejos: string[];
  tutorial: boolean;
  /** Páginas del cuaderno encontradas, por su número. */
  paginas: number[];
  /** Faros del día empezados: fecha → mejor marca, o null si no se ha acabado ninguno. */
  dias: Record<string, MarcaDia | null>;
}
export const progresoNuevo = (): Progreso => ({
  enemigos: {}, objetos: [], habilidades: [], clases: {},
  totales: { bajas: 0, turnos: 0, cofres: 0, luz: 0, victoriaRapida: 0 },
  logros: {}, consejos: [], tutorial: false, paginas: [], dias: {},
});
/** Días que se recuerdan: basta para acabar uno empezado ayer. */
const DIAS = 7;
/** Un grado de guardia legible, o el de por defecto. */
const grado = (v: unknown, d: number): number => (Number.isInteger(v) && (v as number) >= 0 && (v as number) <= MAX_GUARDIA ? (v as number) : d);

export function cargaProgreso(a: Almacen): Progreso {
  const p = progresoNuevo();
  try {
    const x = JSON.parse(a.getItem(CLAVES.progreso) ?? 'null') as Partial<Progreso> | null;
    if (!x || typeof x !== 'object') return p;
    const obj = (v: unknown) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
    const textos = (v: unknown) => (Array.isArray(v) ? v.filter((s): s is string => typeof s === 'string') : []);
    for (const [k, v] of Object.entries(obj(x.enemigos))) if (typeof v === 'number') p.enemigos[k] = v;
    p.objetos = textos(x.objetos);
    p.habilidades = textos(x.habilidades);
    for (const c of CLASES) {
      const m = (obj(x.clases) as Progreso['clases'])[c.id];
      if (m && [m.partidas, m.victorias, m.mejorPlanta].every(Number.isFinite)) {
        // Guardado de antes de las guardias: quien ya había ganado abre la primera.
        const guardia = grado(m.guardia, m.victorias > 0 ? 1 : 0);
        p.clases[c.id] = { partidas: m.partidas, victorias: m.victorias, mejorPlanta: m.mejorPlanta, guardia, elegida: Math.min(guardia, grado(m.elegida, 0)) };
      }
    }
    for (const k of Object.keys(p.totales) as (keyof Progreso['totales'])[]) {
      const v = (obj(x.totales) as Progreso['totales'])[k];
      if (Number.isFinite(v)) p.totales[k] = v;
    }
    for (const [k, v] of Object.entries(obj(x.logros))) if (typeof v === 'string') p.logros[k] = v;
    p.consejos = textos(x.consejos);
    p.tutorial = x.tutorial === true;
    if (Array.isArray(x.paginas)) p.paginas = [...new Set(x.paginas)].filter((n) => Number.isInteger(n) && n >= 0 && n < PAGINAS.length);
    for (const [k, v] of Object.entries(obj(x.dias) as Progreso['dias'])) {
      if (!esFecha(k)) continue;
      const vale = v && Number.isInteger(v.planta) && v.planta >= 1 && v.planta <= PLANTAS && Number.isInteger(v.turnos) && v.turnos >= 0;
      p.dias[k] = vale ? { planta: v.planta, turnos: v.turnos, victoria: v.victoria === true, sereno: v.sereno === true } : null;
    }
  } catch {
    /* progreso ilegible: se empieza de cero */
  }
  return p;
}
export function guardaProgreso(a: Almacen, p: Progreso): boolean {
  try {
    a.setItem(CLAVES.progreso, JSON.stringify(p));
    return true;
  } catch {
    return false;
  }
}
/**
 * El progreso compartido entre pestañas. Antes de cada lectura mira si otra lo ha
 * cambiado; como se modifica y se guarda sin pausas, ninguna pisa a la otra.
 */
export class LibroProgreso {
  private a: Almacen;
  private datos: Progreso;
  private texto: string | null;
  constructor(a: Almacen) {
    this.a = a;
    this.texto = a.getItem(CLAVES.progreso);
    this.datos = cargaProgreso(a);
  }
  lee(): Progreso {
    const t = this.a.getItem(CLAVES.progreso);
    if (t !== this.texto) {
      this.texto = t;
      this.datos = cargaProgreso(this.a);
    }
    return this.datos;
  }
  guarda(): void {
    // Si no hay sitio, lo nuevo sigue en memoria y se reintenta la próxima vez.
    if (guardaProgreso(this.a, this.datos)) this.texto = this.a.getItem(CLAVES.progreso);
  }
}

export interface Logro {
  id: string;
  nombre: string;
  texto: string;
  /** Actual y meta; se consigue al llegar a la meta. */
  mide: (p: Progreso, g: Partida | null) => [number, number];
}
const si = (b: boolean): [number, number] => [b ? 1 : 0, 1];
const ganada = (g: Partida | null): g is Partida => g?.estado === 'victoria';
const victorias = (p: Progreso) => Object.values(p.clases).reduce((n, c) => n + c.victorias, 0);
const planta = (g: Partida | null) => (g ? g.nivel.piso + 1 : 0);

export const LOGROS: Logro[] = [
  { id: 'aprendiz', nombre: 'Aprendiz de torrero', texto: 'Completa el aprendizaje.', mide: (p) => si(p.tutorial) },
  { id: 'primera_baja', nombre: 'Primera sangre salada', texto: 'Derrota a un enemigo.', mide: (p) => [p.totales.bajas, 1] },
  { id: 'cien_bajas', nombre: 'Limpieza a fondo', texto: 'Derrota a 100 enemigos en total.', mide: (p) => [p.totales.bajas, 100] },
  { id: 'mil_bajas', nombre: 'El mar tiene memoria', texto: 'Derrota a 1.000 enemigos en total.', mide: (p) => [p.totales.bajas, 1000] },
  { id: 'planta4', nombre: 'Agua en los tobillos', texto: 'Llega a las Viviendas Anegadas.', mide: (_, g) => si(planta(g) >= 4) },
  { id: 'planta7', nombre: 'Ruido de máquinas', texto: 'Llega a la Sala de Máquinas.', mide: (_, g) => si(planta(g) >= 7) },
  { id: 'planta10', nombre: 'Jardín de piedra', texto: 'Llega a los Cimientos de Coral.', mide: (_, g) => si(planta(g) >= 10) },
  { id: 'planta13', nombre: 'Donde no llega el sol', texto: 'Llega a la Fosa Abisal.', mide: (_, g) => si(planta(g) >= 13) },
  { id: 'victoria', nombre: 'Se hizo la luz', texto: 'Enciende la lámpara del fondo.', mide: (p) => [victorias(p), 1] },
  { id: 'todas', nombre: 'Escalafón completo', texto: 'Gana con las seis clases.', mide: (p) => [Object.values(p.clases).filter((c) => c.victorias > 0).length, 6] },
  { id: 'jefe', nombre: 'Pez gordo', texto: 'Derrota a un jefe.', mide: (_, g) => [g?.marcas.jefes.length ?? 0, 1] },
  { id: 'jefes', nombre: 'Trofeos de pared', texto: 'Derrota a los diez jefes, en cualquier número de partidas.', mide: (p) => [JEFES.filter((j) => (p.enemigos[j.id] ?? 0) > 0).length, JEFES.length] },
  { id: 'oscuridad', nombre: 'Ojos de gato', texto: 'Pasa 200 turnos a oscuras en una partida.', mide: (_, g) => [g?.marcas.turnosOscuro ?? 0, 200] },
  { id: 'abisal', nombre: 'Lo que guarda la noche', texto: 'Consigue un objeto abisal.', mide: (p) => si(OBJETOS.some((o) => o.rareza === 'abisal' && p.objetos.includes(o.id))) },
  { id: 'cofres', nombre: 'Cerrajería', texto: 'Abre 15 cofres en una partida.', mide: (_, g) => [g?.marcas.cofres ?? 0, 15] },
  { id: 'rico', nombre: 'Collar de perlas', texto: 'Reúne 100 perlas a la vez.', mide: (_, g) => [g?.jugador.perlas ?? 0, 100] },
  { id: 'pactos', nombre: 'Letra pequeña', texto: 'Ten tres pactos a la vez.', mide: (_, g) => [g?.jugador.pactos.length ?? 0, 3] },
  { id: 'maestria', nombre: 'Maestría', texto: 'Lleva tres talentos al nivel 3 en una partida.', mide: (_, g) => [g?.jugador.habilidades.filter((h) => h.nivel >= 3).length ?? 0, 3] },
  { id: 'vestido', nombre: 'De punta en blanco', texto: 'Lleva a la vez arma, abrigo, farol y cuatro reliquias.', mide: (_, g) => [g ? [g.jugador.arma, g.jugador.abrigo, g.jugador.farolObj, ...g.jugador.reliquias].filter(Boolean).length : 0, 7] },
  { id: 'rozando', nombre: 'Por los pelos', texto: 'Gana con menos de 10 de vida.', mide: (_, g) => si(ganada(g) && g.jugador.vida < 10) },
  { id: 'sobrado', nombre: 'Depósito lleno', texto: 'Gana con más de 80 de luz.', mide: (_, g) => si(ganada(g) && g.jugador.luz > 80) },
  { id: 'sinpactos', nombre: 'Manos limpias', texto: 'Gana sin firmar ningún pacto.', mide: (_, g) => si(ganada(g) && !g.jugador.pactos.length) },
  { id: 'rapido', nombre: 'Más rápido que la marea', texto: 'Gana en menos de 1.000 turnos.', mide: (_, g) => si(ganada(g) && g.turno < 1000) },
  { id: 'naturalista', nombre: 'Naturalista', texto: 'Encuentra 40 enemigos distintos.', mide: (p) => [Object.keys(p.enemigos).length, Math.min(40, ENEMIGOS.length + JEFES.length)] },
  { id: 'coleccion', nombre: 'Gabinete de curiosidades', texto: 'Consigue 60 objetos distintos.', mide: (p) => [p.objetos.length, Math.min(60, OBJETOS.length)] },
  { id: 'erudita', nombre: 'Todos los oficios', texto: 'Aprende 40 talentos distintos.', mide: (p) => [p.habilidades.length, Math.min(40, HABILIDADES.length)] },
];

const anade = (l: string[], id: string) => {
  if (!l.includes(id)) l.push(id);
};
/** Incorpora lo ocurrido en una acción; devuelve los logros recién conseguidos. */
export function anota(p: Progreso, g: Partida, sucesos: readonly Suceso[], fecha: string): Logro[] {
  for (const id of g.marcas.vistos) p.enemigos[id] ??= 0;
  for (const id of g.marcas.objetos) anade(p.objetos, id);
  for (const h of g.jugador.habilidades) anade(p.habilidades, h.id);
  const conocidos = new Set([...ENEMIGOS, ...JEFES].map((e) => e.id));
  for (const s of sucesos) {
    if (s.t === 'muere' && conocidos.has(s.def)) {
      p.enemigos[s.def] = (p.enemigos[s.def] ?? 0) + 1;
      p.totales.bajas++;
    } else if (s.t === 'cofre') p.totales.cofres++;
    else if (s.t === 'pagina') {
      if (!p.paginas.includes(s.n)) p.paginas.push(s.n);
    }
    else if (s.t === 'fin') cierra(p, g);
  }
  return nuevosLogros(p, g, fecha);
}
export function nuevosLogros(p: Progreso, g: Partida | null, fecha: string): Logro[] {
  const nuevos = LOGROS.filter((l) => {
    if (p.logros[l.id]) return false;
    const [n, meta] = l.mide(p, g);
    return n >= meta;
  });
  for (const l of nuevos) p.logros[l.id] = fecha;
  return nuevos;
}
function cierra(p: Progreso, g: Partida): void {
  const c = (p.clases[g.jugador.clase] ??= { partidas: 0, victorias: 0, mejorPlanta: 0, guardia: 0, elegida: 0 });
  c.partidas++;
  c.mejorPlanta = Math.max(c.mejorPlanta, Math.min(PLANTAS, g.nivel.piso + 1));
  p.totales.turnos += g.turno;
  p.totales.luz += Math.round(g.marcas.luzGastada);
  const dia = diaDe(g, Object.keys(p.dias));
  if (dia) p.dias[dia] = mejor(p.dias[dia] ?? null, marcaDe(g));
  if (abreGuardia(g)) c.guardia = Math.max(c.guardia, (g.guardia ?? 0) + 1);
  if (g.estado === 'victoria') {
    c.victorias++;
    p.totales.victoriaRapida = p.totales.victoriaRapida ? Math.min(p.totales.victoriaRapida, g.turno) : g.turno;
  }
}
/** Ganar en un grado abre el siguiente, salvo en modo sereno. */
export const abreGuardia = (g: Partida): boolean => g.estado === 'victoria' && g.ayuda >= 1 && (g.guardia ?? 0) < MAX_GUARDIA;
/** Al empezar se recuerda el grado elegido para esa clase o, si es un faro del día, su fecha. */
export function estrena(p: Progreso, c: Clase, guardia: number, dia?: string): void {
  const m = p.clases[c];
  if (dia) {
    p.dias[dia] ??= null;
    for (const f of Object.keys(p.dias).sort().slice(0, -DIAS)) delete p.dias[f];
  } else if (m) m.elegida = guardia;
}
/** Abandonar cuenta como partida, no como derrota en combate. */
export function abandona(p: Progreso, g: Partida): void {
  cierra(p, { ...g, estado: 'derrota' });
}

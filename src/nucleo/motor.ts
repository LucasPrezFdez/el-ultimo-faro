// Motor de juego: aplica acciones sobre una `Partida` y emite sucesos.
import { clase as defClase, defSer, ENEMIGOS, esJefe, habilidad, HABILIDADES, JEFES, objeto, OBJETOS, pacto, PACTOS, RASGOS_ELITE, tieneRasgo } from '../datos/catalogo.ts';
import { Azar } from './azar.ts';
import { reglasGuardia } from './guardias.ts';
import { AJUSTE, EQ } from './equilibrio.ts';
import { casillasForma } from './formas.ts';
import { faseDe, turnoSer } from './ia.ts';
import { calculaVision, radioFarol, type Vision } from './luz.ts';
import { biomaDe, esPisoJefe, generaPlanta } from './mapa.ts';
import { direccion, dirDominante, distancia, esSolido, hayLinea, paso, rombo, VECINOS } from './rejilla.ts';
import {
  PLANTAS,
  S,
  T,
  type Accion,
  type AccionOpcion,
  type Clase,
  type Condicion,
  type DefEnemigo,
  type Destino,
  type Efecto,
  type Eleccion,
  type Estado,
  type Forma,
  type EstadoActivo,
  type Gatillo,
  type HabEnemigo,
  type Habilidad,
  type Jugador,
  type Mods,
  type ModsSi,
  type Momento,
  type Nivel,
  type NombreSuperficie,
  type Objeto,
  type Opcion,
  type Partida,
  type Rareza,
  type Ser,
  type Stat,
  type Suceso,
  type TipoDano,
  LADO,
} from './tipos.ts';

export const VERSION = 1;
export const MAX_ACTIVAS = 6;
export const MAX_RELIQUIAS = 4;
export const MAX_CONSUMIBLES = 6;
export type Cuerpo = Ser | Jugador;

const MALOS: ReadonlySet<Estado> = new Set(['quemado', 'veneno', 'sangrado', 'mojado', 'aturdido', 'raices', 'lento', 'cegado', 'marcado', 'debil', 'fragil', 'miedo']);
export const esMalo = (e: Estado): boolean => MALOS.has(e);
const CONTROL: readonly Estado[] = ['aturdido', 'raices', 'lento', 'cegado', 'miedo'];

export type Fuente = 'golpe' | 'habilidad' | 'consumible' | 'gatillo' | 'terreno' | 'enemigo';
export interface Contexto {
  /** −1 = jugador; −2 = el entorno. */
  autor: number;
  origen: number;
  casillas: number[];
  fuente: Fuente;
  /** Los efectos van a compañeros del autor en vez de a rivales. */
  amigos?: boolean;
  /** Golpe fijado enemigo: también alcanza a otros enemigos, a mitad de daño. */
  fijado?: boolean;
  nombre?: string;
  /** El golpe del jugador alcanza a más de un enemigo. */
  varios?: boolean;
  /** Rival concreto que hizo saltar un gatillo. */
  rival?: number;
}

/** Escala los números de un efecto según el nivel de la habilidad. */
export function escalaEfecto(e: Efecto, nivel: number): Efecto {
  if (nivel <= 1) return e;
  const f = 1 + EQ.escalaNivel * (nivel - 1);
  const m = (n: number) => Math.round(n * f);
  switch (e.t) {
    case 'dano': {
      const r = { ...e };
      if (e.base !== undefined) r.base = m(e.base);
      if (e.esc !== undefined) r.esc = Math.round(e.esc * f * 100) / 100;
      return r;
    }
    case 'cura':
    case 'perlas':
      return { ...e, n: m(e.n) };
    case 'escudo':
      return e.tope === undefined ? { ...e, n: m(e.n) } : { ...e, n: m(e.n), tope: m(e.tope) };
    case 'luz':
      return e.n > 0 ? { ...e, n: m(e.n) } : e;
    case 'estado': {
      const r = { ...e, turnos: e.turnos + (e.e === 'aturdido' ? (nivel > 2 ? 1 : 0) : nivel - 1) };
      if (e.pot !== undefined) r.pot = m(e.pot);
      return r;
    }
    case 'superficie':
      return { ...e, turnos: e.turnos + 2 * (nivel - 1) };
    case 'mejoraGolpe':
      return { ...e, pct: m(e.pct) };
    case 'invoca':
      return e.turnos === undefined ? e : { ...e, turnos: e.turnos + 2 * (nivel - 1), fuerza: 30 * (nivel - 1) };
    default:
      return e;
  }
}
const escalaMods = (m: Mods | undefined, nivel: number): Mods => {
  if (!m) return {};
  if (nivel <= 1) return m;
  const f = 1 + EQ.escalaNivel * (nivel - 1);
  const r: Mods = {};
  for (const [k, v] of Object.entries(m) as [Stat, number][]) r[k] = v > 0 === (k !== 'consumo' && k !== 'costeLuz' && k !== 'recarga' && k !== 'costeGolpe' && k !== 'danoSuperficies') ? Math.ceil(v * f - 1e-9) : v;
  return r;
};
const habEscalada = new Map<string, Habilidad>();
/** Habilidad con los números de su nivel (1-3). A nivel 3 la recarga baja 1. */
export function habilidadNivel(id: string, nivel: number): Habilidad {
  if (nivel <= 1) return habilidad(id);
  const clave = `${id}:${nivel}`;
  let h = habEscalada.get(clave);
  if (h) return h;
  const b = habilidad(id);
  h = { ...b };
  if (b.efectos) h.efectos = b.efectos.map((e) => escalaEfecto(e, nivel));
  if (b.mods) h.mods = escalaMods(b.mods, nivel);
  if (b.modsSi) h.modsSi = b.modsSi.map((m) => ({ si: m.si, mods: escalaMods(m.mods, nivel) }));
  if (b.gatillos) h.gatillos = b.gatillos.map((g) => ({ ...g, efectos: g.efectos.map((e) => escalaEfecto(e, nivel)) }));
  if (b.recarga && nivel >= 3) h.recarga = Math.max(1, b.recarga - 1);
  // Las de movimiento ganan alcance; las que no tienen números que crecer, recarga.
  if (b.forma === 'casilla') h.alcance = (b.alcance ?? 1) + nivel - 1;
  else if (b.recarga && b.efectos?.every((e, i) => JSON.stringify(e) === JSON.stringify(escalaEfecto(b.efectos![i]!, 2)))) h.recarga = Math.max(1, b.recarga - nivel + 1);
  habEscalada.set(clave, h);
  return h;
}

interface Pasivo {
  clave: string;
  id: string;
  g: Gatillo;
}
interface Resumen {
  base: Mods;
  condicionales: ModsSi[];
  gatillos: Partial<Record<Momento, Pasivo[]>>;
}

const INTENCION_NULA = () => ({ tipo: 'nada' as const, hab: 0, casillas: [], en: 1, objetivo: -1 });

export class Juego {
  g: Partida;
  sucesos: Suceso[] = [];
  azar: Azar;
  private resumen: Resumen | null = null;
  private vis: Vision | null = null;
  private profundidad = 0;
  /** Fase del faro en curso: los estados que nacen en ella duran enteros. */
  private enFase = false;
  /** Quién ha pisado ya su casilla este turno (−1 = jugador). */
  /** Mejora que se está gastando en el golpe actual. */
  private mejoraActual: number | null = null;
  private extra = false;
  /** Quién estaba ileso o desprevenido al empezar la acción: el primer golpe no estropea la condición del segundo. */
  private foto: Map<number, { ileso: boolean; desprevenido: boolean }> | null = null;
  /** Los clones de los bots no acumulan sucesos. */
  mudo = false;

  constructor(g: Partida) {
    this.g = g;
    this.azar = new Azar(g.azar);
  }

  static nueva(semilla: number, clase: Clase, ayuda = 1, guardia = 0): Juego {
    const c = defClase(clase);
    const jugador: Jugador = {
      clase,
      p: 0,
      vida: 1,
      luz: c.luz,
      farol: 2,
      escudo: 0,
      perlas: 10,
      estados: [],
      habilidades: c.habilidades.map((id) => ({ id, nivel: 1, recarga: 0 })),
      arma: c.arma,
      abrigo: null,
      farolObj: null,
      reliquias: [],
      consumibles: reglasGuardia(guardia).sinBotiquin ? [] : ['vendas', 'frasco_aceite'],
      movido: false,
      mejoraGolpe: 0,
      pactos: [],
      cont: {},
    };
    const g: Partida = {
      version: VERSION,
      semilla,
      azar: semilla >>> 0,
      turno: 0,
      estado: 'jugando',
      causa: '',
      nivel: null as unknown as Nivel,
      jugador,
      seres: [],
      sigId: 1,
      pendientes: [],
      marcas: { bajas: 0, danoHecho: 0, danoRecibido: 0, luzGastada: 0, turnosOscuro: 0, cofres: 0, jefes: [], vistos: [], objetos: [c.arma], usos: {} },
      ayuda,
      guardia,
    };
    const j = new Juego(g);
    j.g.jugador.vida = j.vidaMax();
    j.creaPlanta(0);
    if (c.aliado) j.invoca(c.aliado, j.jug.p, 'aliado', -1);
    j.refresca();
    g.azar = j.azar.estado;
    return j;
  }

  /** Copia independiente y barata para que los bots prueben jugadas. */
  clona(): Juego {
    const g = this.g;
    const n = g.nivel;
    const j = g.jugador;
    const copia: Partida = {
      ...g,
      azar: this.azar.estado,
      ...(g.pisados ? { pisados: g.pisados.slice() } : {}),
      nivel: {
        ...n,
        terreno: n.terreno.slice(),
        superficie: n.superficie.slice(),
        supTurnos: n.supTurnos.slice(),
        explorado: n.explorado.slice(),
        rasgos: n.rasgos.map((r) => (r.venta ? { ...r, venta: r.venta.slice() } : { ...r })),
        suelo: n.suelo.slice(),
        ...(n.camara ? { camara: { ...n.camara } } : {}),
      },
      jugador: {
        ...j,
        estados: j.estados.map((e) => ({ ...e })),
        habilidades: j.habilidades.map((h) => ({ ...h })),
        reliquias: j.reliquias.slice(),
        consumibles: j.consumibles.slice(),
        pactos: j.pactos.slice(),
        cont: { ...j.cont },
      },
      seres: g.seres.map((s) => ({ ...s, estados: s.estados.map((e) => ({ ...e })), recargas: s.recargas.slice(), intencion: { ...s.intencion } })),
      pendientes: g.pendientes.slice(),
      marcas: { ...g.marcas, jefes: g.marcas.jefes.slice(), vistos: g.marcas.vistos.slice(), objetos: g.marcas.objetos.slice(), usos: { ...g.marcas.usos } },
    };
    const c = new Juego(copia);
    c.mudo = true;
    c.resumen = this.resumen;
    c.vis = this.vis;
    return c;
  }

  // ───────────── Consultas ─────────────

  get jug(): Jugador {
    return this.g.jugador;
  }
  get nivel(): Nivel {
    return this.g.nivel;
  }
  get eleccion(): Eleccion | null {
    return this.g.pendientes[0] ?? null;
  }

  emite(s: Suceso): void {
    if (!this.mudo) this.sucesos.push(s);
  }

  /** Obliga a recalcular estadísticas y visión. */
  refresca(): void {
    this.resumen = null;
    this.vis = null;
    this.explora();
  }
  cambiaVision(): void {
    this.vis = null;
  }

  private calculaResumen(): Resumen {
    const j = this.jug;
    const c = defClase(j.clase);
    const r: Resumen = { base: {}, condicionales: [], gatillos: {} };
    const suma = (id: string, x: { mods?: Mods; modsSi?: ModsSi[]; gatillos?: Gatillo[] }) => {
      if (x.mods) for (const [k, v] of Object.entries(x.mods) as [Stat, number][]) r.base[k] = (r.base[k] ?? 0) + v;
      if (x.modsSi) r.condicionales.push(...x.modsSi);
      x.gatillos?.forEach((g, i) => (r.gatillos[g.cuando] ??= []).push({ clave: `${id}:${i}`, id, g }));
    };
    suma(j.clase, c);
    for (const h of j.habilidades) {
      const d = habilidadNivel(h.id, h.nivel);
      if (d.tipo === 'pasiva') suma(h.id, d);
    }
    for (const id of [j.arma, j.abrigo, j.farolObj, ...j.reliquias]) if (id) suma(id, objeto(id));
    for (const id of j.pactos) suma(id, pacto(id));
    return r;
  }

  stat(s: Stat): number {
    const r = (this.resumen ??= this.calculaResumen());
    let v = r.base[s] ?? 0;
    for (const c of r.condicionales) if (c.mods[s] !== undefined && this.cumple(c.si)) v += c.mods[s]!;
    return v;
  }
  /** Solo la parte fija: evita recursión al calcular la visión o los máximos. */
  private fijo(s: Stat): number {
    return (this.resumen ??= this.calculaResumen()).base[s] ?? 0;
  }
  vidaMax(): number {
    const c = defClase(this.jug.clase);
    return Math.max(10, Math.round(c.vida * AJUSTE[this.jug.clase].vida) + this.fijo('vidaMax'));
  }
  luzMax(): number {
    return Math.max(20, defClase(this.jug.clase).luz + this.fijo('luzMax'));
  }
  ataque(): number {
    const j = this.jug;
    return Math.max(1, defClase(j.clase).ataque + this.stat('ataque') + this.pot(j, 'furia'));
  }
  armadura(): number {
    if (this.tiene(this.jug, 'fragil')) return 0;
    return Math.max(0, this.stat('armadura') + this.pot(this.jug, 'coraza'));
  }
  tieneInmunidad(x: 'agua' | 'fuego' | 'danoOscuro'): boolean {
    return defClase(this.jug.clase).inmune?.includes(x) ?? false;
  }

  tiene(c: Cuerpo, e: Estado): boolean {
    for (const x of c.estados) if (x.e === e) return true;
    return false;
  }
  pot(c: Cuerpo, e: Estado): number {
    for (const x of c.estados) if (x.e === e) return x.pot;
    return 0;
  }

  vision(): Vision {
    if (!this.vis) {
      this.vis = calculaVision(this.g, radioFarol(this.jug.farol, this.fijo('radio')), this.tiene(this.jug, 'cegado'));
    }
    return this.vis;
  }
  /** La persona no recibe ninguna luz. */
  oscuro(): boolean {
    return !this.vision().luz[this.jug.p];
  }
  /** Avivado este mismo turno: leer a la luz y golpear a oscuras son turnos distintos. */
  farolAvivado(): boolean {
    return this.jug.cont.farol === this.g.turno + 1;
  }
  /** A oscuras desde el turno anterior: apagar el farol no da ventajas al instante. */
  asentado(): boolean {
    return this.oscuro() && (this.jug.cont.vista ?? 0) >= 1;
  }
  /** Lleva a oscuras lo bastante como para encontrar lo que la luz esconde. */
  vistaHecha(): boolean {
    return this.oscuro() && (this.jug.cont.vista ?? 0) >= EQ.turnosVista;
  }
  private explora(): void {
    const { ve } = this.vision();
    const ex = this.nivel.explorado;
    for (let p = 0; p < ve.length; p++) if (ve[p]) ex[p] = 1;
    for (const s of this.g.seres) {
      if (s.bando === 'enemigo' && this.ve(s) === 2 && !this.g.marcas.vistos.includes(s.def)) this.g.marcas.vistos.push(s.def);
    }
  }
  /** 0 = no se ve, 1 = bulto a oscuras (sin intención), 2 = iluminado y legible. */
  ve(s: Ser): 0 | 1 | 2 {
    const v = this.vision();
    if (s.bando === 'aliado') return 2;
    if (v.ve[s.p] && v.luz[s.p]) return 2;
    const d = distancia(s.p, this.jug.p);
    if (d <= 1) return 1;
    if (this.tiene(s, 'velado') || defSer(s.def).rasgos?.includes('velado')) return 0;
    return d <= 3 && !this.tiene(this.jug, 'cegado') && hayLinea(this.nivel, s.p, this.jug.p) ? 1 : 0;
  }

  serEn(p: number): Ser | undefined {
    for (const s of this.g.seres) if (s.p === p && s.vida > 0) return s;
    return undefined;
  }
  ser(id: number): Ser | undefined {
    for (const s of this.g.seres) if (s.id === id) return s;
    return undefined;
  }
  rasgoEn(p: number): number {
    const r = this.nivel.rasgos;
    for (let i = 0; i < r.length; i++) if (r[i]!.p === p) return i;
    return -1;
  }
  enemigos(): Ser[] {
    return this.g.seres.filter((s) => s.bando === 'enemigo' && s.vida > 0);
  }
  /** ¿Puede haber alguien de pie en p? */
  libre(p: number, volador = false): boolean {
    const t = this.nivel.terreno[p]!;
    if (esSolido(t) || (t === T.sima && !volador)) return false;
    return p !== this.jug.p && !this.serEn(p) && this.rasgoEn(p) < 0;
  }
  jefeVivo(): Ser | undefined {
    return this.g.seres.find((s) => s.bando === 'enemigo' && s.vida > 0 && esJefe(defSer(s.def)));
  }

  cumple(c: Condicion, o?: Cuerpo): boolean {
    const j = this.jug;
    const s = o && 'def' in o ? o : undefined;
    switch (c) {
      case 'oscuro':
        return this.asentado();
      case 'iluminado':
        return !this.oscuro();
      case 'plena':
        return j.farol === 2;
      case 'vidaBaja':
        return j.vida < this.vidaMax() * 0.35;
      case 'vidaAlta':
        return j.vida > this.vidaMax() * 0.8;
      case 'luzBaja':
        return j.luz < this.luzMax() * 0.25;
      case 'luzAlta':
        return j.luz > this.luzMax() * 0.75;
      case 'enAgua': {
        const t = this.nivel.terreno[j.p];
        return t === T.agua || t === T.profunda;
      }
      case 'rodeado':
      case 'sinPegados': {
        let n = 0;
        for (const e of this.g.seres) if (e.bando === 'enemigo' && e.vida > 0 && distancia(e.p, j.p) === 1) n++;
        return c === 'rodeado' ? n >= 2 : n === 0;
      }
      case 'quieto':
        return !j.movido;
      case 'acabaDeMoverse':
        return j.movido;
      case 'escudado':
        return j.escudo > 0;
      case 'conAliado':
        return this.g.seres.some((x) => x.bando === 'aliado' && x.vida > 0);
      case 'objQuemado':
        return !!o && this.tiene(o, 'quemado');
      case 'objMojado':
        return !!o && this.tiene(o, 'mojado');
      case 'objEnvenenado':
        return !!o && this.tiene(o, 'veneno');
      case 'objControlado':
        return !!o && o.estados.some((x) => CONTROL.includes(x.e));
      case 'objMarcado':
        return !!o && this.tiene(o, 'marcado');
      case 'objHerido':
        return !!s && s.vida < s.vidaMax * 0.4;
      case 'objIleso':
        return !!s && (this.foto?.get(s.id)?.ileso ?? s.vida >= s.vidaMax);
      case 'objDesprevenido':
        return !!s && (this.foto?.get(s.id)?.desprevenido ?? s.alerta < 2);
      case 'objLejos':
        return !!o && distancia(o.p, j.p) >= 3;
      case 'objJefe':
        return !!s && esJefe(defSer(s.def));
      case 'objIluminado':
        return !!o && !!this.vision().luz[o.p];
    }
  }

  // ───────────── Habilidades del jugador ─────────────

  /** Definición con el nivel actual de la habilidad i. */
  hab(i: number): Habilidad {
    const h = this.jug.habilidades[i]!;
    return habilidadNivel(h.id, h.nivel);
  }
  costeHab(h: Habilidad): number {
    return Math.max(0, Math.round((h.luz ?? 0) * (1 + this.stat('costeLuz') / 100)));
  }
  costeGolpe(): number {
    return Math.max(0, EQ.costeGolpe + this.stat('costeGolpe'));
  }
  alcanceGolpe(): number {
    return Math.max(1, 1 + this.stat('alcance'));
  }
  /** Motivo por el que no se puede usar la habilidad i, o null. */
  impedimento(i: number): string | null {
    const h = this.jug.habilidades[i];
    if (!h) return 'No hay ningún talento en ese hueco';
    const d = this.hab(i);
    if (d.tipo === 'pasiva') return 'Es un talento pasivo: actúa solo';
    if (d.porPlanta !== undefined && (this.jug.cont[`${h.id}@`] ?? 0) >= d.porPlanta) return 'Agotada hasta la próxima planta';
    if (h.recarga > 0) return `Recargando: ${h.recarga} ${h.recarga === 1 ? 'turno' : 'turnos'}`;
    if (this.costeHab(d) > this.jug.luz) return `Falta luz: cuesta ${this.costeHab(d)}`;
    if (d.efectos?.length && d.efectos.every((e) => e.t === 'invoca') && this.g.seres.filter((s) => s.bando === 'aliado').length >= 4) return 'Ya te acompañan cuatro';
    return null;
  }
  /** Casillas a las que se puede apuntar. */
  apuntables(h: { forma?: Forma; alcance?: number }): number[] {
    const o = this.jug.p;
    const n = this.nivel;
    const f = h.forma ?? 'yo';
    if (f === 'yo' || f === 'nova') return [o];
    if (f === 'linea' || f === 'cono') return VECINOS[o]!.filter((p) => !esSolido(n.terreno[p]!));
    const al = h.alcance ?? 1;
    if (f === 'ser') return this.g.seres.filter((s) => s.bando === 'enemigo' && s.vida > 0 && distancia(s.p, o) <= al && this.ve(s) > 0 && hayLinea(n, o, s.p)).map((s) => s.p);
    return rombo(o, al).filter((p) => {
      if (esSolido(n.terreno[p]!) || !hayLinea(n, o, p)) return false;
      return f === 'casilla' ? this.libre(p) : true;
    });
  }
  casillas(h: { forma?: Forma; alcance?: number; radio?: number }, a: number): number[] {
    return casillasForma(this.nivel, h.forma ?? 'yo', h.alcance ?? 1, h.radio ?? 1, this.jug.p, a);
  }
  /** Enemigos a los que llega el golpe básico ahora mismo. */
  golpeables(): Ser[] {
    const al = this.alcanceGolpe();
    const o = this.jug.p;
    return this.g.seres.filter((s) => {
      if (s.bando !== 'enemigo' || s.vida <= 0) return false;
      const d = distancia(s.p, o);
      return d <= al && direccion(o, s.p) !== 0 && hayLinea(this.nivel, o, s.p) && this.ve(s) > 0;
    });
  }

  // ───────────── Daño, vida y luz ─────────────

  /** Daño que haría el jugador a `s`, sin azar. Sirve para vista previa y bots. `varios`: el golpe alcanza a más de uno y no hay sorpresa. */
  danoPrevisto(s: Ser, bruto: number, tipo: TipoDano, fuente: Fuente, perfora = false, varios = false): number {
    let d = bruto * AJUSTE[this.jug.clase].dano;
    if (fuente === 'habilidad' || fuente === 'consumible') d *= 1 + this.stat('potencia') / 100;
    if (fuente === 'golpe') {
      d *= 1 + (this.mejoraActual ?? this.jug.mejoraGolpe) / 100;
      if (this.jug.luz < this.costeGolpe()) d *= 0.5;
    }
    if (this.tiene(this.jug, 'debil')) d *= 0.7;
    if (!varios && s.alerta < 2 && (fuente === 'golpe' || fuente === 'habilidad') && (this.asentado() || this.tiene(this.jug, 'oculto'))) d *= EQ.golpeDesprevenido;
    return this.reduce(s, d, tipo, perfora);
  }
  private reduce(s: Ser, d: number, tipo: TipoDano, perfora: boolean): number {
    const def = defSer(s.def);
    if (this.tiene(s, 'marcado')) d *= 1 + this.pot(s, 'marcado') / 100;
    if (this.tiene(s, 'mojado')) d *= tipo === 'rayo' ? 1.5 : tipo === 'fuego' ? 0.5 : 1;
    d *= 1 - (def.resiste?.[tipo] ?? 0) / 100;
    if (tieneRasgo(s, 'acorazado') && !s.movido) d *= 0.6;
    if (!perfora && tipo !== 'veneno' && tipo !== 'sombra' && !this.tiene(s, 'fragil')) d -= s.armadura + this.pot(s, 'coraza');
    return Math.max(1, Math.round(d));
  }

  /** Aplica daño ya reducido a un ser. */
  hiere(s: Ser, n: number, tipo: TipoDano, autor: number, critico = false): void {
    if (s.vida <= 0) return;
    const abs = Math.min(s.escudo, n);
    s.escudo -= abs;
    const real = n - abs;
    s.vida -= real;
    this.emite({ t: 'dano', id: s.id, p: s.p, n: real, tipo, critico, absorbido: abs });
    if (s.bando === 'enemigo') {
      if (autor === -1) this.g.marcas.danoHecho += real;
      if (s.vida > 0 && s.alerta < 2) this.alerta(s);
      const def = defSer(s.def);
      if (esJefe(def) && s.vida > 0) {
        while (s.fase < def.fases.length && s.vida < s.vidaMax * def.fases[s.fase]!.hasta) {
          const f = def.fases[s.fase]!;
          s.fase++;
          s.recargas = f.habilidades.map(() => 0);
          s.intencion = INTENCION_NULA();
          this.emite({ t: 'fase', id: s.id, p: s.p, nombre: f.nombre });
          this.aplica(f.alEntrar, { autor: s.id, origen: s.p, casillas: [this.jug.p], fuente: 'enemigo', nombre: def.nombre });
        }
      }
    }
    if (s.vida <= 0) this.mata(s, autor);
  }

  alerta(s: Ser): void {
    if (s.alerta === 2 || s.vida <= 0) return;
    s.alerta = 2;
    s.visto = this.jug.p;
    this.emite({ t: 'alerta', id: s.id, p: s.p });
    // El ruido despierta a los que están muy cerca.
    for (const o of this.g.seres) if (o.bando === 'enemigo' && o.alerta < 2 && distancia(o.p, s.p) <= 2) this.alerta(o);
  }

  private mata(s: Ser, autor: number): void {
    s.vida = 0;
    const def = defSer(s.def);
    this.emite({ t: 'muere', id: s.id, p: s.p, def: s.def });
    this.g.seres = this.g.seres.filter((x) => x !== s);
    if (s.estados.some((e) => e.e === 'quemado')) this.vis = null;
    if (s.bando === 'aliado') return;
    const oscuro = this.vistaHecha();
    // Lo que suelta no se pierde dentro de una sima: queda al borde.
    const terreno = this.nivel.terreno;
    const cae = terreno[s.p] === T.sima ? (rombo(s.p, 3).filter((p) => terreno[p] !== T.sima && terreno[p] !== T.profunda && this.libre(p)).sort((a, b) => distancia(a, s.p) - distancia(b, s.p) || a - b)[0] ?? s.p) : s.p;
    if (autor !== -3) {
      this.g.marcas.bajas++;
      // Las crías no dejan ascuas: dividir enemigos no da luz gratis.
      if (s.turnos !== -2) {
        const asc = EQ.ascuas[def.peso - 1]! * (s.elite ? 2 : 1);
        this.daLuz(Math.round(asc));
        this.daPerlas(def.peso + (s.elite ? 3 : 0) + (oscuro ? 1 : 0));
        if (this.azar.prob((oscuro ? 0.14 : 0.08) + (s.elite ? 0.3 : 0))) this.sueltaObjeto(cae, this.eligeObjeto('consumible', oscuro));
        else if (this.azar.prob(0.14)) this.nivel.suelo.push({ p: cae, tipo: 'aceite', n: this.azar.entero(4, 8) });
      }
    }
    if (tieneRasgo(s, 'explota') && autor !== -3) {
      const zona = rombo(s.p, 1).filter((p) => !esSolido(this.nivel.terreno[p]!));
      this.emite({ t: 'golpe', de: s.id, a: s.p, casillas: zona });
      const n = Math.round(s.ataque * 0.9);
      for (const p of zona) {
        if (p === this.jug.p) this.hiereJugador(n, 'fuego', def.nombre, -2);
        const o = this.serEn(p);
        if (o) this.hiere(o, n, 'fuego', -2);
      }
    }
    if (def.rasgos?.includes('divide') && s.turnos !== -2 && autor !== -3) {
      for (const p of VECINOS[s.p]!.filter((q) => this.libre(q)).slice(0, 2)) {
        const c = this.invoca(s.def, p, 'enemigo', -2);
        if (c) {
          c.vidaMax = c.vida = Math.max(3, Math.round(s.vidaMax * 0.35));
          c.ataque = Math.max(1, Math.round(s.ataque * 0.6));
          c.alerta = 2;
        }
      }
    }
    if (esJefe(def)) {
      // El sello cede: se conoce toda la planta y el camino a la escalera.
      this.nivel.explorado = this.nivel.terreno.map((t) => (t === T.vacio ? 0 : 1));
      this.g.marcas.jefes.push(s.def);
      for (const o of [...this.g.seres]) if (o.bando === 'enemigo') this.mata(o, -3);
      this.daLuz(40);
      this.curaJugador(Math.round(this.vidaMax() * 0.25));
      this.daPerlas(12);
      if (this.nivel.piso < PLANTAS - 1) this.ofreceBotin(3, true);
    }
    if (autor === -1) this.dispara('matar', { rival: s, p: s.p });
  }

  hiereJugador(bruto: number, tipo: TipoDano, causa: string, autor: number, opciones: { perfora?: boolean; golpe?: boolean } = {}): boolean {
    const j = this.jug;
    if (this.g.estado !== 'jugando') return false;
    const atacante = autor >= 0 ? this.ser(autor) : undefined;
    if (opciones.golpe) {
      if (this.tiene(j, 'espejo')) {
        this.quita(j, 'espejo');
        this.emite({ t: 'esquiva', id: -1, p: j.p });
        if (atacante) this.hiere(atacante, Math.max(1, Math.round(bruto)), tipo, -1);
        return true;
      }
      if (this.azar.prob(Math.min(60, this.stat('esquiva')) / 100)) {
        this.emite({ t: 'esquiva', id: -1, p: j.p });
        this.dispara('esquivar', { rival: atacante });
        return true;
      }
    }
    const n = this.danoAlJugador(bruto, tipo, opciones);
    const abs = Math.min(j.escudo, n);
    j.escudo -= abs;
    const real = n - abs;
    j.vida -= real;
    this.g.marcas.danoRecibido += real;
    this.emite({ t: 'dano', id: -1, p: j.p, n: real, tipo, absorbido: abs, causa });
    if (j.vida <= 0) {
      this.dispara('morir', { rival: atacante });
      if (j.vida <= 0) {
        j.vida = 0;
        this.g.estado = 'derrota';
        this.g.causa = causa;
        this.emite({ t: 'fin', resultado: 'derrota' });
        return false;
      }
    }
    if (opciones.golpe) {
      if (atacante && distancia(atacante.p, j.p) === 1) {
        const e = this.stat('espinas');
        if (e > 0) this.hiere(atacante, Math.max(1, e), 'fisico', -1);
      }
      if (real > 0) this.dispara('recibir', { rival: atacante && atacante.vida > 0 ? atacante : undefined });
    }
    return false;
  }
  /** Daño final que recibiría el jugador (sin escudo ni esquiva). */
  danoAlJugador(bruto: number, tipo: TipoDano, opciones: { perfora?: boolean; golpe?: boolean } = {}): number {
    const j = this.jug;
    let d = bruto * this.g.ayuda;
    if (opciones.golpe && this.oscuro() && !this.tieneInmunidad('danoOscuro')) d *= EQ.danoOscuro;
    if (this.tiene(j, 'marcado')) d *= 1 + this.pot(j, 'marcado') / 100;
    if (this.tiene(j, 'mojado')) d *= tipo === 'rayo' ? 1.5 : tipo === 'fuego' ? 0.5 : 1;
    if (tipo !== 'fisico') d *= 1 - Math.min(75, this.stat('resElemental')) / 100;
    if (!opciones.perfora && tipo !== 'veneno') d -= this.armadura();
    return Math.max(this.g.ayuda > 0 ? 1 : 0, Math.round(d));
  }

  curaJugador(n: number): void {
    const j = this.jug;
    const r = Math.min(this.vidaMax() - j.vida, Math.round(n * Math.max(0, 1 + this.stat('cura') / 100)));
    if (r <= 0) return;
    j.vida += r;
    this.emite({ t: 'cura', id: -1, p: j.p, n: r });
  }
  daLuz(n: number): void {
    const j = this.jug;
    const antes = j.luz;
    j.luz = Math.max(0, Math.min(this.luzMax(), j.luz + n));
    if (j.luz !== antes) this.emite({ t: 'luz', n: j.luz - antes });
    if (j.luz <= 0 && j.farol > 0) this.ponFarol(0);
  }
  /** Lo que se lleva de verdad por n de luz: la que no cabe se cobra en perlas. */
  private repartoLuz(n: number): { luz: number; perlas: number } {
    const luz = Math.min(n, Math.ceil(this.luzMax() - this.jug.luz));
    return { luz, perlas: Math.floor((n - luz) / EQ.luzPorPerla) };
  }
  /** Opción de elección que da luz, con el detalle exacto. */
  private opcionLuz(texto: string, n: number): Opcion {
    return { texto, detalle: this.detalleLuz(n), accion: { t: 'luz', n }, disponible: true };
  }
  private detalleLuz(n: number): string {
    const r = this.repartoLuz(n);
    const perlas = r.perlas === 1 ? '1 perla' : `${r.perlas} perlas`;
    if (!r.perlas) return `+${r.luz} de luz.`;
    return r.luz ? `+${r.luz} de luz; la que no cabe vale ${perlas}.` : `Depósito lleno: ${perlas}.`;
  }
  private gasta(n: number): void {
    if (n <= 0) return;
    this.g.marcas.luzGastada += Math.min(n, this.jug.luz);
    this.jug.luz = Math.max(0, this.jug.luz - n);
    if (this.jug.luz <= 0 && this.jug.farol > 0) this.ponFarol(0);
  }
  private ponFarol(modo: 0 | 1 | 2): void {
    this.jug.farol = modo;
    this.vis = null;
    this.emite({ t: 'farol', modo });
  }
  daPerlas(n: number): void {
    const r = n > 0 ? Math.max(1, Math.round(n * (1 + this.stat('perlas') / 100))) : Math.max(n, -this.jug.perlas);
    if (!r) return;
    this.jug.perlas += r;
    this.emite({ t: 'perlas', n: r });
  }

  pon(c: Cuerpo, e: Estado, turnos: number, pot = 0): void {
    const s = 'def' in c ? c : undefined;
    if (s) {
      if (s.vida <= 0) return;
      const d = defSer(s.def);
      const duro = tieneRasgo(s, 'pesado') || esJefe(d);
      if (e === 'veneno' && (d.resiste?.veneno ?? 0) >= 100) return;
      if (duro && (e === 'aturdido' || e === 'miedo' || e === 'raices')) {
        // Los pesados y jefes lo sufren un turno y luego resisten cinco.
        turnos = 1;
        const aguanta = (this.jug.cont[`aguante:${s.id}`] ?? 0) - this.g.turno;
        if (aguanta > 0) {
          this.emite({ t: 'resiste', id: s.id, p: s.p, e, turnos: aguanta });
          return;
        }
        this.jug.cont[`aguante:${s.id}`] = this.g.turno + 5;
      }
      if (d.rasgos?.includes('vuela') && e === 'mojado') return;
    } else {
      if (e === 'quemado' && this.tieneInmunidad('fuego')) return;
      if (e === 'mojado' && this.tieneInmunidad('agua')) return;
    }
    if (e === 'mojado') this.quita(c, 'quemado');
    if (e === 'quemado' && this.tiene(c, 'mojado')) {
      this.quita(c, 'mojado');
      return;
    }
    const ya = c.estados.find((x) => x.e === e);
    if (ya) {
      if (this.enFase && e !== 'aturdido') ya.nuevo = true;
      ya.turnos = Math.max(ya.turnos, turnos);
      ya.pot = e === 'veneno' || e === 'sangrado' ? Math.min(ya.pot + pot, Math.max(s ? 12 : EQ.venenoTope, pot)) : Math.max(ya.pot, pot);
    } else c.estados.push(this.enFase && e !== 'aturdido' ? { e, turnos, pot, nuevo: true } : { e, turnos, pot });
    if (e === 'quemado' || e === 'cegado') this.vis = null;
    if (s && (e === 'aturdido' || e === 'miedo') && s.intencion.tipo === 'habilidad') s.intencion = INTENCION_NULA();
    if (s && e === 'cegado' && s.intencion.tipo === 'habilidad') {
      const h = this.habsDe(s)[s.intencion.hab];
      if (h?.modo === 'fijado' && h.uso !== 'propia' && !s.intencion.casillas.some((p) => distancia(p, s.p) <= 1)) s.intencion = INTENCION_NULA();
    }
    this.emite({ t: 'estado', id: s ? s.id : -1, p: c.p, e });
  }
  quita(c: Cuerpo, e: Estado): void {
    const i = c.estados.findIndex((x) => x.e === e);
    if (i < 0) return;
    c.estados.splice(i, 1);
    if (e === 'quemado' || e === 'cegado') this.vis = null;
  }

  /** Sufre los estados de un turno; devuelve si pierde la acción. No los descuenta: ver `gastaEstados`. */
  sufreEstados(c: Cuerpo): boolean {
    const s = 'def' in c ? c : undefined;
    let pierde = false;
    const herir = (n: number, tipo: TipoDano, causa: string) => {
      if (s) this.hiere(s, tipo === 'veneno' ? Math.max(1, Math.round(n * (1 - (defSer(s.def).resiste?.veneno ?? 0) / 100))) : this.reduce(s, n, tipo, true), tipo, s.bando === 'enemigo' ? -1 : -2);
      else this.hiereJugador(n, tipo, causa, -2, { perfora: true });
    };
    for (const e of [...c.estados]) {
      if (c.vida <= 0) return true;
      if (e.e === 'quemado') herir(Math.max(1, e.pot), 'fuego', 'las quemaduras');
      else if (e.e === 'veneno') herir(Math.max(1, e.pot), 'veneno', 'el veneno');
      else if (e.e === 'regenera') {
        if (s) this.curaSer(s, e.pot);
        else this.curaJugador(e.pot);
      } else if (e.e === 'aturdido') pierde = true;
    }
    return pierde;
  }
  /** Descuenta un turno a cada estado, salvo a los recién puestos. */
  gastaEstados(c: Cuerpo): void {
    for (const e of c.estados) {
      if (e.nuevo) delete e.nuevo;
      else e.turnos--;
    }
    const antes = c.estados.length;
    const viejos: EstadoActivo[] = c.estados;
    c.estados = viejos.filter((e) => e.turnos > 0);
    if (c.estados.length !== antes) this.vis = null;
  }
  curaSer(s: Ser, n: number): void {
    const r = Math.min(s.vidaMax - s.vida, Math.round(n));
    if (r <= 0 || s.vida <= 0) return;
    s.vida += r;
    this.emite({ t: 'cura', id: s.id, p: s.p, n: r });
  }

  // ───────────── Intérprete de efectos ─────────────

  private rivales(ctx: Contexto): Cuerpo[] {
    const deEnemigo = ctx.autor >= 0 && this.ser(ctx.autor)?.bando !== 'aliado' && ctx.fuente === 'enemigo';
    const res: Cuerpo[] = [];
    for (const p of ctx.casillas) {
      if (p === this.jug.p) {
        if (deEnemigo !== !!ctx.amigos || ctx.autor === -2) res.push(this.jug);
        continue;
      }
      const s = this.serEn(p);
      if (!s) continue;
      const rival = deEnemigo ? s.bando === 'aliado' : s.bando === 'enemigo';
      if (ctx.autor === -2 || (ctx.amigos ? !rival : rival) || (ctx.fijado && s.id !== ctx.autor)) res.push(s);
    }
    return res;
  }

  private destinos(a: Destino | undefined, ctx: Contexto): Cuerpo[] {
    const autor: Cuerpo | undefined = ctx.autor === -1 ? this.jug : this.ser(ctx.autor);
    const esMio = ctx.autor === -1 || (autor && 'def' in autor && autor.bando === 'aliado');
    const contrarios = (): Cuerpo[] => (esMio ? this.enemigos() : [this.jug, ...this.g.seres.filter((s) => s.bando === 'aliado' && s.vida > 0)]);
    switch (a ?? 'objetivo') {
      case 'yo':
        return autor && autor.vida > 0 ? [autor] : [];
      case 'adyacentes': {
        const o = autor?.p ?? ctx.origen;
        return contrarios().filter((c) => distancia(c.p, o) === 1);
      }
      case 'visibles':
        // Para el jugador es literal: todo lo que ve, esté a la distancia que esté.
        if (ctx.autor === -1) return contrarios().filter((c) => this.ve(c as Ser) > 0);
        return contrarios().filter((c) => (esMio ? this.ve(c as Ser) > 0 : true) && distancia(c.p, ctx.origen) <= 7 && hayLinea(this.nivel, c.p, ctx.origen));
      case 'azar': {
        // Un rebote no despierta a nadie: solo busca a quien ya está en la pelea.
        const l = contrarios().filter((c) => (ctx.autor !== -1 || (c as Ser).alerta === 2) && distancia(c.p, ctx.origen) <= 5 && hayLinea(this.nivel, c.p, ctx.origen));
        return l.length ? [this.azar.elige(l)] : [];
      }
      default:
        if (ctx.fuente === 'gatillo') {
          const r = ctx.rival !== undefined ? this.ser(ctx.rival) : undefined;
          return r && r.vida > 0 ? [r] : [];
        }
        return this.rivales(ctx);
    }
  }

  aplica(efectos: readonly Efecto[], ctx: Contexto): void {
    const delJugador = ctx.autor === -1;
    const autor: Cuerpo | undefined = delJugador ? this.jug : this.ser(ctx.autor);
    const ataque = delJugador ? this.ataque() : autor && 'def' in autor ? Math.max(1, autor.ataque + this.pot(autor, 'furia')) : 0;
    // Los objetivos se fijan antes de mover a nadie: un empujón no salva del resto.
    let iniciales = this.rivales(ctx);
    let evitado = false;
    const destinos = (a: Destino | undefined): Cuerpo[] => (a === undefined || a === 'objetivo') && ctx.fuente !== 'gatillo' ? iniciales.filter((c) => c.vida > 0) : this.destinos(a, ctx);
    for (const e of efectos) {
      if (this.g.estado !== 'jugando') return;
      switch (e.t) {
        case 'dano': {
          const bruto = (e.base ?? 0) + (e.esc ?? 0) * ataque;
          const blancos = destinos(e.a);
          if (ctx.autor === -1) ctx.varios = blancos.filter((c) => 'def' in c && c.bando === 'enemigo').length > 1;
          for (const c of blancos) {
            if (c.vida <= 0) continue; // Cayó por una explosión de este mismo golpe.
            if (e.si && !this.cumple(e.si, c)) continue;
            if (this.golpea(c, bruto, e.tipo ?? 'fisico', ctx, e.robo ?? 0, e.perfora ?? false)) {
              // Esquivar o reflejar evita el golpe entero, no solo la herida.
              evitado = true;
              iniciales = iniciales.filter((x) => x !== c);
            }
          }
          break;
        }
        case 'estado':
          for (const c of destinos(e.a)) {
            if (e.si && !this.cumple(e.si, c)) continue;
            if (e.prob !== undefined && !this.azar.prob(e.prob)) continue;
            this.pon(c, e.e, e.turnos, e.pot ?? 0);
          }
          break;
        case 'quita':
          for (const c of destinos(e.a)) {
            if (e.e === 'malos') for (const x of c.estados.filter((y) => MALOS.has(y.e))) this.quita(c, x.e);
            else this.quita(c, e.e);
          }
          break;
        case 'cura':
        case 'escudo': {
          if (e.si && !this.cumple(e.si, iniciales[0])) break;
          // Curar y escudar van al autor salvo que se diga otra cosa.
          const l = e.a ? this.destinosAmigos(e.a, ctx) : ctx.amigos ? iniciales : autor ? [autor] : [];
          for (const c of l) {
            if (e.t === 'cura') {
              if ('def' in c) this.curaSer(c, e.n);
              else this.curaJugador(e.n);
            } else {
              const antes = c.escudo;
              c.escudo = Math.max(antes, Math.min(antes + e.n, e.tope ?? Infinity, 'def' in c ? c.vidaMax : this.vidaMax()));
              if (c.escudo > antes) this.emite({ t: 'escudo', id: 'def' in c ? c.id : -1, p: c.p, n: c.escudo - antes });
            }
          }
          break;
        }
        case 'luz':
          if (!e.si || this.cumple(e.si, iniciales[0])) this.daLuz(e.n);
          break;
        case 'apagaLuz':
          // Solo si el golpe llega a la persona.
          if (!evitado && (delJugador || ctx.autor === -2 || ctx.casillas.includes(this.jug.p))) this.daLuz(-e.n);
          break;
        case 'perlas':
          this.daPerlas(e.n);
          break;
        case 'empuja':
        case 'atrae':
          for (const c of destinos(e.a)) if (autor || ctx.autor === -2) this.empuja(c, autor?.p ?? ctx.origen, e.t === 'empuja' ? e.n : -e.n, ctx);
          break;
        case 'teleporta': {
          if (!autor) break;
          const a = ctx.casillas[0]!;
          const q = this.libre(a) ? a : rombo(a, 2).filter((p) => this.libre(p)).sort((x, y) => distancia(x, a) - distancia(y, a) || x - y)[0];
          if (q !== undefined) {
            if ('def' in autor) autor.movido = true;
            this.mueveA(autor, q, 'salto');
          }
          break;
        }
        case 'embiste': {
          if (!autor) break;
          const obj = iniciales[0]?.p ?? ctx.casillas.at(-1);
          if (obj === undefined) break;
          let q = autor.p;
          for (let k = 0; k < 8 && distancia(q, obj) > (iniciales[0] ? 1 : 0); k++) {
            const s = this.pasoHacia(q, obj, (p) => this.libre(p));
            if (s < 0) break;
            q = s;
          }
          if (q !== autor.p) {
            if ('def' in autor) autor.movido = true;
            this.mueveA(autor, q, 'salto');
          }
          break;
        }
        case 'retrocede': {
          if (!autor) break;
          const obj = iniciales[0]?.p ?? ctx.casillas[0];
          if (obj === undefined || obj === autor.p) break;
          const d = -dirDominante(autor.p, obj);
          let q = autor.p;
          for (let k = 0; k < e.n; k++) {
            const s = paso(q, d);
            if (s < 0 || !this.libre(s)) break;
            q = s;
          }
          if (q !== autor.p) this.mueveA(autor, q, 'salto');
          break;
        }
        case 'intercambia': {
          const c = iniciales[0];
          if (!autor || !c || c === autor) break;
          if ('def' in c && defSer(c.def).conducta === 'estatico') break;
          const de = autor.p;
          const a = c.p;
          // Nadie acaba de pie sobre una sima.
          if (this.nivel.terreno[a] === T.sima || this.nivel.terreno[de] === T.sima) break;
          c.p = de;
          autor.p = a;
          this.vis = null;
          this.emite({ t: 'mueve', id: delJugador ? -1 : ctx.autor, de, a, modo: 'salto' });
          this.emite({ t: 'mueve', id: 'def' in c ? c.id : -1, de: a, a: de, modo: 'salto' });
          this.pisa(autor);
          if (c.vida > 0) this.pisa(c);
          if (this.jug.vida > 0 && (autor === this.jug || c === this.jug)) this.recoge();
          break;
        }
        case 'superficie': {
          const base = e.en === 'yo' ? [autor?.p ?? ctx.origen] : ctx.fuente === 'gatillo' && ctx.rival !== undefined ? [ctx.origen] : ctx.casillas;
          const r = e.radio ?? 0;
          const zona = r ? [...new Set(base.flatMap((p) => rombo(p, r)))] : base;
          this.superficie(e.s, zona, e.turnos);
          break;
        }
        case 'invoca': {
          const o = delJugador ? (ctx.fuente !== 'gatillo' && ctx.casillas[0] !== undefined ? ctx.casillas[0] : this.jug.p) : ctx.origen;
          const bando = delJugador ? 'aliado' : ((autor as Ser | undefined)?.bando ?? 'enemigo');
          if (bando === 'enemigo' && this.enemigos().length >= 14) break;
          if (bando === 'aliado' && this.g.seres.filter((s) => s.bando === 'aliado').length >= 4) break;
          for (let k = 0; k < e.n; k++) {
            const s = this.invoca(e.id, o, bando, e.turnos ?? -1);
            if (!s || !e.fuerza) continue;
            s.vida = s.vidaMax = Math.round(s.vidaMax * (1 + e.fuerza / 100));
            s.ataque = Math.round(s.ataque * (1 + e.fuerza / 100));
          }
          break;
        }
        case 'recarga':
          for (const h of this.jug.habilidades) h.recarga = Math.max(0, h.recarga - e.n);
          break;
        case 'mejoraGolpe':
          this.jug.mejoraGolpe = Math.max(this.jug.mejoraGolpe, e.pct);
          break;
        case 'revela':
          this.nivel.explorado = this.nivel.terreno.map((t) => (t === T.vacio ? 0 : 1));
          break;
        case 'duerme':
          for (const s of this.enemigos()) if (distancia(s.p, this.jug.p) <= e.radio && !esJefe(defSer(s.def))) {
            s.alerta = 0;
            s.intencion = INTENCION_NULA();
          }
          break;
        case 'turnoExtra':
          this.extra = true;
          break;
      }
    }
  }
  private destinosAmigos(a: Destino, ctx: Contexto): Cuerpo[] {
    if (a === 'yo') return this.destinos('yo', ctx);
    const s = this.ser(ctx.autor);
    const mio = ctx.autor === -1 || s?.bando === 'aliado';
    const amigos: Cuerpo[] = mio ? [this.jug, ...this.g.seres.filter((x) => x.bando === 'aliado')] : this.enemigos();
    if (a === 'objetivo') return amigos.filter((c) => ctx.casillas.includes(c.p));
    const max = a === 'adyacentes' ? 1 : 6;
    const l = amigos.filter((c) => distancia(c.p, ctx.origen) <= max && (a !== 'adyacentes' || c.p !== ctx.origen));
    return a === 'azar' ? (l.length ? [this.azar.elige(l)] : []) : l;
  }

  /** Resuelve un golpe concreto con crítico, robo y disparadores. */
  private golpea(c: Cuerpo, bruto: number, tipo: TipoDano, ctx: Contexto, robo: number, perfora: boolean): boolean {
    const delJugador = ctx.autor === -1;
    const autor = delJugador ? this.jug : this.ser(ctx.autor);
    if (!('def' in c)) {
      let b = bruto;
      if (autor && this.tiene(autor, 'debil')) b *= 0.7;
      const antes = c.vida;
      const evitado = this.hiereJugador(b, tipo, ctx.nombre ?? 'el faro', ctx.autor, { perfora, golpe: ctx.fuente === 'enemigo' });
      if (robo && autor && 'def' in autor) this.curaSer(autor, ((antes - c.vida) * robo) / 100);
      return evitado;
    }
    let n: number;
    let critico = false;
    if (delJugador) {
      n = this.danoPrevisto(c, bruto, tipo, ctx.fuente, perfora, ctx.varios);
      if (ctx.fuente !== 'gatillo') {
        critico = this.azar.prob(this.stat('critico') / 100);
        if (critico) n = Math.round(n * (1.5 + this.stat('danoCritico') / 100));
      }
    } else {
      let b = bruto;
      if (autor && this.tiene(autor, 'debil')) b *= 0.7;
      const mismoBando = autor && 'def' in autor && autor.bando === c.bando;
      n = this.reduce(c, mismoBando ? b * 0.5 : b, tipo, perfora);
    }
    const antes = c.vida;
    this.hiere(c, n, tipo, delJugador || (autor && 'def' in autor && autor.bando === 'aliado') ? -1 : ctx.autor, critico);
    if (robo) {
      const r = (Math.max(0, antes - Math.max(0, c.vida)) * robo) / 100;
      if (delJugador) this.curaJugador(Math.max(1, r));
      else if (autor && 'def' in autor) this.curaSer(autor, r);
    }
    if (critico) this.dispara('critico', { rival: c });
    return false;
  }

  /** Empuja (n > 0) o atrae (n < 0) en línea recta respecto a `desde`. */
  private empuja(c: Cuerpo, desde: number, n: number, ctx: Contexto): void {
    if (c.vida <= 0 || c.p === desde) return;
    const def = 'def' in c ? defSer(c.def) : null;
    if (def && (tieneRasgo(c as Ser, 'pesado') || def.conducta === 'estatico' || esJefe(def))) return;
    const vuela = def?.rasgos?.includes('vuela') ?? false;
    const d = dirDominante(desde, c.p);
    let q = c.p;
    let choque = false;
    let caida = false;
    for (let k = 0; k < Math.abs(n); k++) {
      if (n < 0 && distancia(q, desde) <= 1) break;
      // Al atraer se elige el eje a cada paso: así nunca se pasa de largo.
      const s = n > 0 ? paso(q, d) : this.pasoHacia(q, desde, (p) => this.libre(p, vuela) || this.nivel.terreno[p] === T.sima);
      if (s >= 0 && this.nivel.terreno[s] === T.sima && !vuela) {
        q = s;
        caida = true;
        break;
      }
      if (s < 0 || !this.libre(s, vuela)) {
        choque = n > 0;
        const otro = s >= 0 ? this.serEn(s) : undefined;
        if (choque && otro && ctx.autor === -1) this.hiere(otro, 3 + Math.floor(this.nivel.piso / 2), 'fisico', ctx.autor);
        break;
      }
      q = s;
    }
    if (caida && 'def' in c) {
      this.emite({ t: 'mueve', id: c.id, de: c.p, a: q, modo: 'empuje' });
      c.p = q;
      this.hiere(c, 9999, 'fisico', ctx.autor === -1 ? -1 : ctx.autor);
      return;
    }
    if (caida) q = c.p; // al jugador nunca lo tiran a una sima
    if (q !== c.p) this.mueveA(c, q, 'empuje');
    if (choque && c.vida > 0) {
      const golpe = 4 + Math.floor(this.nivel.piso / 2);
      if ('def' in c) this.hiere(c, golpe, 'fisico', ctx.autor);
      else this.hiereJugador(golpe, 'fisico', ctx.nombre ?? 'un golpe contra el muro', -2);
    }
  }

  /** Casilla contigua que acerca a `a`, primero por el eje largo. −1 si no hay. */
  private pasoHacia(q: number, a: number, vale: (p: number) => boolean): number {
    const d = dirDominante(q, a);
    const otras = Math.abs(d) === 1 ? [LADO, -LADO] : [1, -1];
    for (const x of [d, ...otras]) {
      const s = paso(q, x);
      if (s >= 0 && distancia(s, a) < distancia(q, a) && vale(s)) return s;
    }
    return -1;
  }

  /** Cambia de casilla y aplica lo que haya en ella. */
  mueveA(c: Cuerpo, a: number, modo: 'paso' | 'empuje' | 'salto'): void {
    const de = c.p;
    c.p = a;
    const s = 'def' in c ? c : undefined;
    if (!s) this.vis = null;
    else if (this.tiene(s, 'quemado')) this.vis = null;
    this.emite({ t: 'mueve', id: s ? s.id : -1, de, a, modo });
    if (this.tiene(c, 'sangrado') && modo === 'paso') {
      const n = Math.max(1, this.pot(c, 'sangrado'));
      if (s) this.hiere(s, n, 'fisico', s.bando === 'enemigo' ? -1 : -2);
      else this.hiereJugador(n, 'fisico', 'una hemorragia', -2, { perfora: true });
    }
    if (c.vida > 0) this.pisa(c);
    if (!s) this.recoge();
  }

  /** Daño recibido de superficies y terreno; nunca baja de una cuarta parte. */
  factorTerreno(): number {
    return Math.max(0.25, 1 + this.stat('danoSuperficies') / 100);
  }
  /** Efecto de entrar o permanecer en una casilla. */
  private pisa(c: Cuerpo): void {
    const s = 'def' in c ? c : undefined;
    const cam = this.nivel.camara;
    if (!s && cam && !cam.vista && cam.casillas.includes(c.p)) {
      cam.vista = true;
      this.emite({ t: 'camara', tipo: cam.tipo });
    }
    const ya = (this.g.pisados ??= []);
    if (!ya.includes(s ? s.id : -1)) ya.push(s ? s.id : -1);
    const def = s ? defSer(s.def) : null;
    if (def?.rasgos?.includes('vuela')) return;
    const n = this.nivel;
    const p = c.p;
    const piso = n.piso;
    // Con todo inundado, ni la escalera queda a salvo.
    const t = n.terreno[p] === T.escalera && n.inundadas > 0 && n.inundadas >= n.ordenMarea.length ? T.profunda : n.terreno[p];
    const f = s ? 1 : this.factorTerreno();
    const herir = (d: number, tipo: TipoDano, causa: string) => {
      if (d * f < 0.5) return;
      if (s) this.hiere(s, this.reduce(s, d, tipo, true), tipo, s.bando === 'enemigo' ? -1 : -2);
      else this.hiereJugador(d * f, tipo, causa, -2, { perfora: true });
    };
    const acuatico = def?.rasgos?.includes('nada') || (!s && this.tieneInmunidad('agua'));
    if (t === T.coral && !(def && def.bioma === 'coral')) herir(3 + piso / 4, 'fisico', 'el coral punzante');
    if ((t === T.agua || t === T.profunda) && c.vida > 0) {
      if (def?.rasgos?.includes('nada')) this.curaSer(s!, 1);
      else this.pon(c, 'mojado', 3);
    }
    if (t === T.profunda && !acuatico && c.vida > 0) herir(3 + piso / 2, 'frio', 'la marea');
    // Quien no teme al agua aguanta mientras le quede luz: tampoco puede quedarse.
    if (t === T.profunda && !s) {
      if (acuatico && this.jug.luz <= 0) herir(3 + piso / 2, 'frio', 'la marea');
      this.gasta(acuatico ? 2 : 1);
    }
    if (c.vida <= 0) return;
    const sup = n.superficie[p];
    if (sup === S.fuego && !(def && (def.resiste?.fuego ?? 0) >= 100) && !(!s && this.tieneInmunidad('fuego'))) {
      herir(3 + piso / 3, 'fuego', 'el fuego');
      if (c.vida > 0 && f > 0) this.pon(c, 'quemado', 2, 2 + Math.floor(piso / 4));
    } else if (sup === S.esporas && !(def && def.bioma === 'coral')) {
      if (f > 0) this.pon(c, 'veneno', 3, 1 + Math.floor(piso / 5));
    } else if (sup === S.sal && s && s.bando === 'enemigo') {
      herir(3 + piso / 3, 'luz', 'la sal');
    }
  }

  superficie(s: NombreSuperficie, casillas: readonly number[], turnos: number): void {
    const n = this.nivel;
    const v = S[s];
    const puestas: number[] = [];
    const cola = [...casillas];
    const hechas = new Set<number>();
    while (cola.length) {
      const p = cola.pop()!;
      if (hechas.has(p)) continue;
      hechas.add(p);
      const t = n.terreno[p]!;
      if (esSolido(t) || t === T.sima || t === T.escalera) continue;
      if ((t === T.agua || t === T.profunda) && (v === S.fuego || v === S.aceite || v === S.sal)) continue;
      const ya = n.superficie[p]!;
      if (v === S.fuego && ya === S.aceite) for (const q of VECINOS[p]!) if (n.superficie[q] === S.aceite) cola.push(q);
      if (v === S.aceite && ya === S.fuego) {
        n.supTurnos[p] = Math.max(n.supTurnos[p]!, 4);
        continue;
      }
      n.superficie[p] = v;
      n.supTurnos[p] = v === S.fuego && ya === S.aceite ? turnos + 2 : turnos;
      puestas.push(p);
    }
    if (puestas.length) {
      this.vis = null;
      this.emite({ t: 'superficie', s, casillas: puestas });
    }
  }

  invoca(id: string, cerca: number, bando: 'enemigo' | 'aliado', turnos: number): Ser | null {
    const def = defSer(id);
    const p = this.libre(cerca) ? cerca : rombo(cerca, 3).filter((q) => this.libre(q) && hayLinea(this.nivel, q, cerca)).sort((x, y) => distancia(x, cerca) - distancia(y, cerca) || x - y)[0];
    if (p === undefined) return null;
    const s = this.creaSer(def, p, bando, false);
    s.turnos = turnos;
    if (bando === 'enemigo') s.alerta = 2;
    this.g.seres.push(s);
    this.emite({ t: 'aparece', id: s.id, p, def: id });
    return s;
  }
  private creaSer(def: DefEnemigo, p: number, bando: 'enemigo' | 'aliado', elite: boolean): Ser {
    const piso = this.g.nivel?.piso ?? 0;
    const jefe = esJefe(def);
    const regla = reglasGuardia(this.g.guardia ?? 0);
    const al = bando === 'aliado' ? 1 + this.fijo('aliados') / 100 : 1;
    const vida = Math.round(def.vida * (1 + (jefe ? EQ.vidaJefePorPiso : EQ.vidaPorPiso) * piso) * (elite ? 1.6 : 1) * (jefe ? EQ.vidaJefe * regla.vidaJefe : 1) * al);
    return {
      id: this.g.sigId++,
      def: def.id,
      bando,
      p,
      vida,
      vidaMax: vida,
      ataque: Math.max(1, Math.round(def.dano * (1 + (jefe ? EQ.danoJefePorPiso : EQ.danoPorPiso) * piso) * (elite ? 1.25 : 1) * (bando === 'enemigo' ? regla.dano * (jefe ? regla.danoJefe : 1) : 1) * al)),
      armadura: (def.armadura ?? 0) + (def.armadura ? Math.floor(piso / 4) : 0),
      escudo: 0,
      estados: [],
      recargas: def.habilidades.map(() => 0),
      alerta: 0,
      visto: -1,
      intencion: INTENCION_NULA(),
      fase: 0,
      elite,
      turnos: -1,
      movido: false,
    };
  }

  // ───────────── Gatillos ─────────────

  dispara(m: Momento, o: { rival?: Ser | undefined; p?: number } = {}): void {
    const lista = (this.resumen ??= this.calculaResumen()).gatillos[m];
    if (!lista || (this.profundidad >= 2 && m !== 'morir')) return;
    this.profundidad++;
    const j = this.jug;
    for (const { clave, id, g } of lista) {
      if (m !== 'morir' && (j.vida <= 0 || this.g.estado !== 'jugando')) break;
      if (m === 'morir' && j.vida > 0) break;
      if (g.si && !this.cumple(g.si, o.rival)) continue;
      if (g.usos !== undefined && (j.cont[clave] ?? 0) >= g.usos) continue;
      const pl = `${clave}@`;
      if (g.porPlanta !== undefined && (j.cont[pl] ?? 0) >= g.porPlanta) continue;
      if (g.cada !== undefined) {
        const c = `${clave}#`;
        j.cont[c] = (j.cont[c] ?? 0) + 1;
        if (j.cont[c]! < g.cada) continue;
        j.cont[c] = 0;
      }
      if (g.prob !== undefined && !this.azar.prob(g.prob)) continue;
      if (g.usos !== undefined) j.cont[clave] = (j.cont[clave] ?? 0) + 1;
      if (g.porPlanta !== undefined) j.cont[pl] = (j.cont[pl] ?? 0) + 1;
      if (m === 'morir') j.vida = 1;
      if (m !== 'turno') this.emite({ t: 'reliquia', id });
      const p = o.p ?? o.rival?.p ?? j.p;
      const ctx: Contexto = { autor: -1, origen: p, casillas: [p], fuente: 'gatillo', nombre: id };
      if (o.rival) ctx.rival = o.rival.id;
      this.aplica(g.efectos, ctx);
    }
    this.profundidad--;
  }

  // ───────────── Acciones ─────────────

  /** Ejecuta una acción completa, incluida la respuesta del faro. */
  actua(a: Accion): Suceso[] {
    this.sucesos = [];
    if (this.g.estado !== 'jugando') return this.invalida('La partida ha terminado');
    const fallo = this.eleccion ? (a.t === 'elegir' ? this.elige(a.i) : 'Hay una elección pendiente') : this.conFoto(() => this.accion(a));
    if (typeof fallo === 'string') return this.invalida(fallo);
    if (fallo) this.finTurno();
    this.explora();
    this.g.azar = this.azar.estado;
    return this.sucesos;
  }
  private conFoto<X>(f: () => X): X {
    this.foto = new Map(this.enemigos().map((s) => [s.id, { ileso: s.vida >= s.vidaMax, desprevenido: s.alerta < 2 }]));
    try {
      return f();
    } finally {
      this.foto = null;
    }
  }
  private invalida(motivo: string): Suceso[] {
    this.g.azar = this.azar.estado;
    this.emite({ t: 'invalida', motivo });
    return this.sucesos;
  }

  /** Devuelve true si consume turno, false si es gratis o un texto si no es válida. */
  private accion(a: Accion): boolean | string {
    const j = this.jug;
    const n = this.nivel;
    switch (a.t) {
      case 'elegir':
        return 'No hay nada que elegir';
      case 'esperar':
        j.movido = false;
        return true;
      case 'farol': {
        if (a.modo === j.farol) return 'El farol ya está así';
        if (a.modo === 0 && this.farolAvivado()) return 'Acabas de avivarlo: no puedes apagarlo hasta el turno siguiente';
        if (a.modo > j.farol) {
          if (j.luz <= 1) return 'No queda luz para avivarlo: cuesta 1';
          this.gasta(1);
          j.cont.vista = 0;
          j.cont.farol = this.g.turno + 1;
        }
        this.ponFarol(a.modo);
        if (a.modo === 2) this.dispara('encender');
        return false;
      }
      case 'cauterizar': {
        if (j.vida >= this.vidaMax()) return 'Ya tienes la vida al máximo';
        if (j.luz < EQ.cauterizaLuz) return `Falta luz: cuesta ${EQ.cauterizaLuz}`;
        this.gasta(EQ.cauterizaLuz);
        this.emite({ t: 'cauteriza', n: EQ.cauterizaLuz });
        this.curaJugador(this.curaCauterizar());
        this.quita(j, 'sangrado');
        this.dispara('cauterizar');
        j.movido = false;
        return true;
      }
      case 'mover': {
        const p = a.a;
        if (!VECINOS[j.p]!.includes(p)) return 'Solo puedes moverte a una casilla contigua';
        const s = this.serEn(p);
        if (s?.bando === 'enemigo') return this.golpeBasico(p);
        const r = this.rasgoEn(p);
        if (r >= 0) return this.usaRasgo(r);
        if (esSolido(n.terreno[p]!)) return 'No se puede pasar';
        if (this.tiene(j, 'raices')) return 'Algo te sujeta los pies';
        if (this.tiene(j, 'lento') && j.movido) return 'Vas lento: no puedes moverte dos turnos seguidos';
        if (s) {
          // Cambia el sitio con un aliado.
          s.p = j.p;
          this.emite({ t: 'mueve', id: s.id, de: p, a: j.p, modo: 'paso' });
        }
        if (n.terreno[p] === T.sima) {
          this.mueveA(j, p, 'paso');
          this.hiereJugador(8 + n.piso, 'fisico', 'una caída a la sima', -2, { perfora: true });
          if (j.vida > 0) this.llega(n.piso + 1, true);
          return false;
        }
        this.mueveA(j, p, 'paso');
        j.movido = true;
        if (j.vida > 0) this.dispara('mover');
        return true;
      }
      case 'golpear':
        return this.golpeBasico(a.a);
      case 'habilidad': {
        const no = this.impedimento(a.i);
        if (no) return no;
        const h = this.hab(a.i);
        if (this.apuntables(h).indexOf(a.a) < 0) return 'No puedes apuntar ahí';
        if (this.tiene(j, 'raices') && h.efectos?.some((e) => e.t === 'teleporta' || e.t === 'embiste')) return 'Algo te sujeta los pies';
        const cas = this.casillas(h, a.a);
        this.gasta(this.costeHab(h));
        j.habilidades[a.i]!.recarga = Math.max(0, (h.recarga ?? 0) + this.stat('recarga')) + 1;
        if (h.porPlanta !== undefined) j.cont[`${h.id}@`] = (j.cont[`${h.id}@`] ?? 0) + 1;
        this.g.marcas.usos[h.id] = (this.g.marcas.usos[h.id] ?? 0) + 1;
        this.emite({ t: 'habilidad', id: h.id, casillas: cas });
        this.extra = false;
        const sigilo = this.tiene(j, 'oculto');
        const de = j.p;
        // Se apunta antes de actuar: el talento puede moverlo. En una nova cuenta el primero alcanzado.
        const blanco = [a.a, ...cas].map((p) => this.serEn(p)).find((s) => s?.bando === 'enemigo');
        this.aplica(h.efectos ?? [], { autor: -1, origen: j.p, casillas: cas, fuente: 'habilidad', nombre: h.nombre });
        if (sigilo && h.efectos?.some((e) => e.t === 'dano')) this.quita(j, 'oculto');
        if (j.vida > 0) this.dispara('habilidad', blanco && blanco.vida > 0 ? { rival: blanco, p: a.a } : { p: a.a });
        if (this.extra) {
          this.extra = false;
          if (j.p !== de) j.movido = true;
          j.habilidades[a.i]!.recarga = Math.max(0, j.habilidades[a.i]!.recarga - 1);
          return false;
        }
        j.movido = j.p !== de;
        return true;
      }
      case 'consumir': {
        const id = j.consumibles[a.i];
        if (!id) return 'Ese hueco está vacío';
        const o = objeto(id);
        if (this.apuntables(o).indexOf(a.a) < 0) return 'No puedes apuntar ahí';
        const cas = this.casillas(o, a.a);
        j.consumibles.splice(a.i, 1);
        this.g.marcas.usos[id] = (this.g.marcas.usos[id] ?? 0) + 1;
        this.emite({ t: 'consumible', id, casillas: cas });
        this.extra = false;
        const de = j.p;
        this.aplica(o.efectos ?? [], { autor: -1, origen: j.p, casillas: cas, fuente: 'consumible', nombre: o.nombre });
        if (o.efectos?.some((e) => e.t === 'dano')) this.quita(j, 'oculto');
        if (j.vida > 0) this.dispara('consumir');
        const gratis = this.extra;
        this.extra = false;
        if (j.p !== de) j.movido = true;
        else if (!gratis) j.movido = false;
        return !gratis;
      }
      case 'tirar':
        if (!j.consumibles[a.i]) return 'Ese hueco está vacío';
        j.consumibles.splice(a.i, 1);
        return false;
      case 'bajar': {
        if (j.p !== n.salida) return 'No estás en la escalera';
        if (this.jefeVivo()) return 'La escalera está sellada mientras viva el jefe';
        if (n.piso === PLANTAS - 1) {
          this.g.estado = 'victoria';
          this.emite({ t: 'fin', resultado: 'victoria' });
          return false;
        }
        this.llega(n.piso + 1, false);
        return false;
      }
    }
  }
  curaCauterizar(): number {
    return EQ.cauterizaVida + this.vidaMax() * EQ.cauterizaPct;
  }

  private golpeBasico(p: number): boolean | string {
    const j = this.jug;
    const s = this.serEn(p);
    if (!s || s.bando !== 'enemigo') return 'Ahí no hay ningún enemigo';
    if (!this.golpeables().includes(s)) return 'No llegas hasta ahí';
    const arma = j.arma ? objeto(j.arma) : null;
    const tipo = arma?.tipoGolpe ?? defClase(j.clase).tipoGolpe;
    let cas = [p];
    if (arma?.barrido === 'cruz') cas = [p, ...VECINOS[p]!.filter((q) => q !== j.p)];
    else if (arma?.barrido === 'linea') cas = casillasForma(this.nivel, 'linea', Math.max(2, this.alcanceGolpe()), 0, j.p, p);
    this.mejoraActual = j.mejoraGolpe;
    j.mejoraGolpe = 0;
    this.emite({ t: 'golpe', de: -1, a: p, casillas: cas });
    const espinoso = tieneRasgo(s, 'espinoso') && distancia(p, j.p) === 1;
    const efectos: Efecto[] = [{ t: 'dano', esc: 1, tipo }, ...(arma?.alGolpe ?? [])];
    // El coste se cobra después: con luz exacta el golpe sale entero.
    this.aplica(efectos, { autor: -1, origen: j.p, casillas: cas, fuente: 'golpe', nombre: arma?.nombre ?? 'golpe' });
    this.mejoraActual = null;
    this.gasta(Math.min(j.luz, this.costeGolpe()));
    this.quita(j, 'oculto');
    j.movido = false;
    this.dispara('golpear', { rival: s.vida > 0 ? s : undefined, p });
    if (espinoso) this.hiereJugador(2 + this.nivel.piso / 3, 'fisico', defSer(s.def).nombre, -2);
    return true;
  }

  private usaRasgo(i: number): boolean | string {
    const r = this.nivel.rasgos[i]!;
    const j = this.jug;
    if (r.usado) return r.tipo === 'fanal' ? 'El fanal ya arde' : 'Ya no queda nada aquí';
    if (r.tipo === 'cofre' || r.tipo === 'fanal') j.movido = false;
    switch (r.tipo) {
      case 'cofre': {
        r.usado = true;
        const oscuro = r.abisal || this.vistaHecha();
        this.g.marcas.cofres++;
        this.emite({ t: 'cofre', p: r.p });
        this.daPerlas(this.azar.entero(2, 4) + Math.floor(this.nivel.piso / 4));
        this.ofreceBotin(oscuro ? 2 : 1, false, oscuro, r.guardado);
        // Abrir a oscuras hace ruido, y no ves quién lo ha oído. Los cofres con guardián ya lo tienen.
        if (oscuro && !r.guardado) this.acude(4);
        this.dispara('cofre');
        return true;
      }
      case 'fanal':
        r.usado = true;
        this.vis = null;
        this.emite({ t: 'fanal', p: r.p });
        if (!r.agotado) {
          r.agotado = true;
          this.daLuz(EQ.luzFanal);
          this.dispara('fanal');
        }
        return true;
      case 'mercader':
        r.venta ??= this.creaVenta();
        this.g.pendientes.push(this.eleccionMercader(i));
        return false;
      case 'altar': {
        const libres = PACTOS.filter((p) => !j.pactos.includes(p.id));
        const dos = this.azar.baraja(libres).slice(0, 2);
        this.g.pendientes.push({
          tipo: 'altar',
          titulo: 'Altar sumergido',
          texto: 'Algo escucha al otro lado de la piedra. Un pacto dura hasta el final.',
          rasgo: i,
          opciones: [
            ...dos.map((p): Opcion => ({ texto: p.nombre, detalle: p.sabor, ref: { tipo: 'pacto', id: p.id }, accion: { t: 'pacto', id: p.id }, disponible: true })),
            { texto: 'Marcharse', detalle: 'El altar se apaga.', accion: { t: 'nada' }, disponible: true },
          ],
        });
        return false;
      }
      case 'forja': {
        const ops = j.habilidades
          .filter((h) => h.nivel < 3)
          .map((h): Opcion => ({ texto: `Mejorar ${habilidad(h.id).nombre}`, detalle: `Pasa a nivel ${h.nivel + 1}.`, ref: { tipo: 'habilidad', id: h.id, nivel: h.nivel + 1 }, accion: { t: 'mejorar', id: h.id }, disponible: true }));
        this.g.pendientes.push({
          tipo: 'forja',
          titulo: 'Forja del torrero',
          texto: 'Las brasas aguantan un último trabajo.',
          rasgo: i,
          opciones: [...ops, this.opcionLuz('Recoger las brasas', EQ.renunciaLuz)],
        });
        return false;
      }
      case 'santuario': {
        const base = Math.round(this.vidaMax() * EQ.santuarioVida);
        const vida = Math.min(this.vidaMax() - j.vida, Math.round(base * Math.max(0, 1 + this.stat('cura') / 100)));
        this.g.pendientes.push({
          tipo: 'santuario',
          titulo: 'Santuario de los ahogados',
          texto: 'Dos cuencos y una sola sed.',
          rasgo: i,
          opciones: [
            { texto: 'Cuenco de agua dulce', detalle: `Recupera ${vida} de vida.`, accion: { t: 'cura', n: base }, disponible: j.vida < this.vidaMax() },
            { texto: 'Cuenco de aceite', detalle: this.detalleLuz(EQ.santuarioLuz), accion: { t: 'luz', n: EQ.santuarioLuz }, disponible: true },
          ],
        });
        return false;
      }
    }
  }

  // ───────────── Botín y elecciones ─────────────

  private rareza(oscuro: boolean, buena: boolean, raro: boolean): Rareza {
    const piso = this.nivel.piso;
    const b = 1 + (this.stat('botin') + (oscuro ? 60 : 0) + (buena ? 150 : 0)) / 100;
    const pesos: Record<Rareza, number> = {
      comun: buena || raro ? 0 : Math.max(20, 62 - 2.5 * piso),
      raro: (28 + piso) * b,
      epico: (6 + 1.6 * piso) * b * (buena ? 1.6 : 1),
      abisal: oscuro ? 22 : 0,
    };
    return this.azar.pesado(Object.keys(pesos) as Rareza[], (r) => pesos[r]);
  }
  eligeObjeto(hueco: Objeto['hueco'] | null, oscuro: boolean, buena = false, excluye: readonly string[] = [], raro = false): string {
    const h = hueco ?? this.azar.pesado(['arma', 'abrigo', 'farol', 'reliquia', 'consumible'] as const, (x) => ({ arma: 20, abrigo: 16, farol: 12, reliquia: 36, consumible: buena ? 0 : 16 })[x]);
    const r = this.rareza(oscuro, buena, raro);
    const orden: Rareza[] = r === 'abisal' ? ['abisal', 'epico', 'raro', 'comun'] : r === 'epico' ? ['epico', 'raro', 'comun'] : r === 'raro' ? (raro ? ['raro', 'epico', 'comun'] : ['raro', 'comun', 'epico']) : ['comun', 'raro', 'epico'];
    const enVenta = new Set(this.g.nivel?.rasgos.flatMap((x) => x.venta ?? []).map((v) => v.objeto));
    const ya = (o: Objeto) => excluye.includes(o.id) || (o.hueco !== 'consumible' && (this.g.marcas.objetos.includes(o.id) || enVenta.has(o.id)));
    for (const x of orden) {
      const l = OBJETOS.filter((o) => o.hueco === h && o.rareza === x && !ya(o));
      if (l.length) return this.azar.elige(l).id;
    }
    return this.azar.elige(OBJETOS.filter((o) => o.hueco === 'consumible' && o.rareza !== 'abisal')).id;
  }
  sueltaObjeto(p: number, id: string): void {
    this.nivel.suelo.push({ p, tipo: 'objeto', id });
  }
  private recoge(): void {
    const j = this.jug;
    const n = this.nivel;
    if (!n.suelo.some((x) => x.p === j.p)) return;
    const quedan: typeof n.suelo = [];
    for (const x of n.suelo) {
      if (x.p !== j.p) quedan.push(x);
      else if (x.tipo === 'aceite') this.daLuz(x.n);
      else if (x.tipo === 'perlas') this.daPerlas(x.n);
      else if (x.tipo === 'pagina') this.emite({ t: 'pagina', n: x.n });
      else if (x.tipo === 'objeto' && objeto(x.id).hueco === 'consumible') {
        if (j.consumibles.length < MAX_CONSUMIBLES) this.obten(x.id);
        else this.g.pendientes.push(this.eleccionBotin([x.id], x.p));
      } else if (x.tipo === 'objeto') this.g.pendientes.push(this.eleccionBotin([x.id]));
    }
    n.suelo = quedan;
  }
  private obten(id: string): void {
    if (!this.g.marcas.objetos.includes(id)) this.g.marcas.objetos.push(id);
    if (objeto(id).hueco === 'consumible') this.jug.consumibles.push(id);
    this.emite({ t: 'objeto', id });
  }

  private ofreceBotin(cuantos: number, buena: boolean, oscuro = false, raro = false): void {
    const ids: string[] = [];
    for (let i = 0; i < cuantos; i++) ids.push(this.eligeObjeto(null, oscuro, buena, ids, raro));
    this.g.pendientes.push(this.eleccionBotin(ids));
  }
  private eleccionBotin(ids: string[], suelo?: number): Eleccion {
    const j = this.jug;
    const ops: Opcion[] = [];
    for (const id of ids) {
      const o = objeto(id);
      const ref = { tipo: 'objeto' as const, id };
      if (o.hueco === 'consumible') {
        if (this.sinHueco(id)) ops.push({ texto: `Cambiar por ${o.nombre}`, detalle: 'La bolsa está llena: eliges qué dejas.', ref, accion: { t: 'cambiar', id, ids, ...(suelo !== undefined ? { suelo } : {}) }, disponible: true });
        else ops.push({ texto: `Guardar ${o.nombre}`, detalle: '', ref, accion: { t: 'equipar', id }, disponible: true });
      } else if (this.sinHueco(id)) {
        ops.push({ texto: `Ponerte ${o.nombre}`, detalle: 'Llevas cuatro reliquias: eliges cuál te quitas.', ref, accion: { t: 'cambiar', id, ids, ...(suelo !== undefined ? { suelo } : {}) }, disponible: true });
      } else {
        const viejo = o.hueco === 'arma' ? j.arma : o.hueco === 'abrigo' ? j.abrigo : o.hueco === 'farol' ? j.farolObj : null;
        ops.push({ texto: `Equipar ${o.nombre}`, detalle: viejo ? `Sustituye a ${objeto(viejo).nombre}.` : '', ref, accion: { t: 'equipar', id }, disponible: true });
      }
    }
    const mejor = ids.reduce((a, b) => (EQ.fundir[objeto(b).rareza] > EQ.fundir[objeto(a).rareza] ? b : a));
    const consumible = ids.length === 1 && objeto(mejor).hueco === 'consumible';
    const luz = consumible ? 6 : EQ.fundir[objeto(mejor).rareza];
    ops.push(this.opcionLuz(ids.length > 1 ? 'Fundirlo todo' : `Fundir ${objeto(mejor).nombre}`, luz));
    if (suelo !== undefined) ops.push({ texto: 'Dejarlo en el suelo', detalle: 'Puedes volver a por él.', accion: { t: 'dejar', id: ids[0]!, p: suelo }, disponible: true });
    return { tipo: 'botin', titulo: ids.length > 1 ? 'Elige uno' : objeto(ids[0]!).nombre, texto: ids.length > 1 ? 'Solo puedes quedarte con uno.' : 'Quédatelo o fúndelo para alimentar el farol.', opciones: ops };
  }
  /** ¿Está lleno el sitio donde iría este objeto? */
  private sinHueco(id: string): boolean {
    const h = objeto(id).hueco;
    return h === 'consumible' ? this.jug.consumibles.length >= MAX_CONSUMIBLES : h === 'reliquia' && this.jug.reliquias.length >= MAX_RELIQUIAS;
  }
  /** Segundo paso: qué se deja para que quepa lo nuevo. */
  private eleccionCambio(id: string, ids: string[], de: Eleccion, venta?: number, suelo?: number): Eleccion {
    const o = objeto(id);
    const lleva = o.hueco === 'reliquia' ? this.jug.reliquias : this.jug.consumibles;
    return {
      tipo: de.tipo,
      titulo: `${o.nombre}: ¿qué dejas?`,
      texto: 'Lo que dejes se pierde.',
      ...(de.rasgo !== undefined ? { rasgo: de.rasgo } : {}),
      opciones: [
        ...lleva.map((x, i): Opcion => ({
          texto: `Dejar ${objeto(x).nombre}`,
          detalle: '',
          ref: { tipo: 'objeto', id: x },
          accion: venta === undefined ? { t: 'equipar', id, sustituye: i } : { t: 'comprar', i: venta, sustituye: i },
          disponible: true,
        })),
        { texto: 'Volver', detalle: 'Aún no has decidido nada.', accion: { t: 'volver', ids, ...(suelo !== undefined ? { suelo } : {}) }, disponible: true },
      ],
    };
  }
  private creaVenta(): { objeto: string; precio: number }[] {
    const ids: string[] = [];
    for (const h of ['reliquia', 'consumible', 'consumible', null] as const) ids.push(this.eligeObjeto(h, false, false, ids));
    return ids.map((id) => {
      const o = objeto(id);
      const base = EQ.precio[o.rareza] * (o.hueco === 'consumible' ? 0.45 : 1);
      return { objeto: id, precio: Math.round(base * (0.9 + this.azar.real() * 0.2)) };
    });
  }
  private opcionAceite(i: number): Opcion {
    const van = this.nivel.rasgos[i]!.aceite ?? 0;
    const precio = EQ.aceitePrecio + EQ.aceiteSube * van;
    if (van >= EQ.aceiteMax) return { texto: 'Aceite agotado', detalle: 'No le queda ni una medida.', accion: { t: 'nada' }, disponible: false };
    const n = Math.min(EQ.aceiteLuz, Math.ceil(this.luzMax() - this.jug.luz));
    return { texto: `Medida de aceite: ${precio} perlas`, detalle: n > 0 ? `+${n} de luz. ${van + 1 < EQ.aceiteMax ? 'La siguiente será más cara.' : 'Es la última que le queda.'}` : 'Depósito lleno.', accion: { t: 'aceite', n: EQ.aceiteLuz, precio }, disponible: n > 0 && this.jug.perlas >= precio };
  }
  private eleccionMercader(i: number): Eleccion {
    const j = this.jug;
    // Lo que ya has tenido se retira del mostrador.
    const venta = (this.nivel.rasgos[i]!.venta = this.nivel.rasgos[i]!.venta!.filter((v) => objeto(v.objeto).hueco === 'consumible' || !this.g.marcas.objetos.includes(v.objeto)));
    return {
      tipo: 'mercader',
      titulo: 'Buhonero de la marea',
      texto: `Tienes ${j.perlas} perlas.`,
      rasgo: i,
      opciones: [
        ...venta.map((v, k): Opcion => {
          const o = objeto(v.objeto);
          const lleno = this.sinHueco(v.objeto);
          const viejo = o.hueco === 'arma' ? j.arma : o.hueco === 'abrigo' ? j.abrigo : o.hueco === 'farol' ? j.farolObj : null;
          return {
            texto: `${o.nombre}: ${v.precio} perlas`,
            detalle: lleno ? 'No te cabe: eliges qué dejas.' : viejo ? `Sustituye a ${objeto(viejo).nombre}.` : '',
            ref: { tipo: 'objeto', id: v.objeto },
            accion: lleno ? { t: 'cambiar', id: v.objeto, ids: [], venta: k } : { t: 'comprar', i: k },
            disponible: j.perlas >= v.precio,
          };
        }),
        this.opcionAceite(i),
        { texto: 'Despedirse', detalle: 'Puedes volver mientras sigas en la planta.', accion: { t: 'nada' }, disponible: true },
      ],
    };
  }

  /** Tres talentos distintos: de clase, comunes y mejoras. */
  private ofreceTalento(): void {
    const j = this.jug;
    const sabe = new Map(j.habilidades.map((h) => [h.id, h.nivel]));
    const activas = j.habilidades.filter((h) => habilidad(h.id).tipo === 'activa').length;
    const nuevas = HABILIDADES.filter((h) => !sabe.has(h.id) && (h.clase === j.clase || h.clase === 'comun') && (h.tipo === 'pasiva' || activas < MAX_ACTIVAS));
    const ops: Opcion[] = [];
    const mete = (id: string, nivel: number) =>
      ops.push({
        texto: nivel > 1 ? `${habilidad(id).nombre} (nivel ${nivel})` : habilidad(id).nombre,
        detalle: nivel > 1 ? 'Mejora' : 'Nueva',
        ref: { tipo: 'habilidad', id, nivel },
        accion: nivel > 1 ? { t: 'mejorar', id } : { t: 'aprender', id },
        disponible: true,
      });
    const saca = (l: { id: string }[]) => {
      const libres = l.filter((x) => !ops.some((o) => o.ref?.id === x.id));
      if (!libres.length) return false;
      const id = this.azar.elige(libres).id;
      mete(id, (sabe.get(id) ?? 0) + 1);
      return true;
    };
    const mejoras = j.habilidades.filter((h) => h.nivel < 3);
    const deClase = nuevas.filter((h) => h.clase === j.clase);
    const comunes = nuevas.filter((h) => h.clase === 'comun');
    saca(deClase) || saca(comunes) || saca(mejoras);
    if (this.azar.prob(0.5)) saca(deClase) || saca(mejoras);
    else saca(comunes) || saca(mejoras);
    saca(mejoras) || saca(comunes) || saca(deClase);
    ops.push(this.opcionLuz('No aprender nada', EQ.renunciaLuz));
    this.g.pendientes.push({ tipo: 'talento', titulo: 'Lo que enseña el descenso', texto: 'Elige un talento.', opciones: ops });
  }

  private elige(i: number): string | boolean {
    const e = this.eleccion!;
    const o = e.opciones[i];
    if (!o) return 'Esa opción no existe';
    if (!o.disponible) return 'Esa opción no está disponible';
    this.g.pendientes.shift();
    const a = o.accion;
    if (a.t === 'cambiar') {
      this.g.pendientes.unshift(this.eleccionCambio(a.id, a.ids, e, a.venta, a.suelo));
      return false;
    }
    // Un empujón pudo llenar la bolsa con la elección ya abierta.
    const venta = e.rasgo !== undefined ? this.nivel.rasgos[e.rasgo]?.venta : undefined;
    const nuevo = a.t === 'equipar' ? a.id : a.t === 'comprar' ? venta?.[a.i]?.objeto : undefined;
    if (nuevo && (a as { sustituye?: number }).sustituye === undefined && this.sinHueco(nuevo)) {
      const ids = [...new Set(e.opciones.flatMap((x) => (x.accion.t === 'equipar' || x.accion.t === 'cambiar' ? [x.accion.id] : [])))];
      this.g.pendientes.unshift(this.eleccionCambio(nuevo, ids, e, a.t === 'comprar' ? a.i : undefined));
      return false;
    }
    if (a.t === 'volver') {
      this.g.pendientes.unshift(e.tipo === 'mercader' ? this.eleccionMercader(e.rasgo!) : this.eleccionBotin(a.ids, a.suelo));
      return false;
    }
    const rasgo = e.rasgo !== undefined ? this.nivel.rasgos[e.rasgo] : undefined;
    this.resuelve(o.accion, rasgo?.venta);
    if (rasgo) {
      if (e.tipo !== 'mercader') rasgo.usado = true;
      else if (o.accion.t === 'aceite') rasgo.aceite = (rasgo.aceite ?? 0) + 1;
      if (o.accion.t === 'comprar' || o.accion.t === 'aceite') this.g.pendientes.unshift(this.eleccionMercader(e.rasgo!));
    }
    // Las elecciones que quedaban en cola se rehacen por si cambió el equipo.
    this.refresca();
    this.jug.vida = Math.min(this.jug.vida, this.vidaMax());
    this.jug.luz = Math.min(this.jug.luz, this.luzMax());
    this.ponDetalles();
    return false;
  }
  /** Las opciones de luz dicen lo que darán de verdad, con el gasto del turno ya cobrado. */
  private ponDetalles(): void {
    for (const p of this.g.pendientes) for (const x of p.opciones) if (x.accion.t === 'luz') x.detalle = this.detalleLuz(x.accion.n);
  }
  private resuelve(a: AccionOpcion, venta?: { objeto: string; precio: number }[]): void {
    const j = this.jug;
    switch (a.t) {
      case 'aprender':
        this.conMaximos(() => j.habilidades.push({ id: a.id, nivel: 1, recarga: 0 }));
        break;
      case 'mejorar': {
        const h = j.habilidades.find((x) => x.id === a.id);
        if (h) this.conMaximos(() => (h.nivel = Math.min(3, h.nivel + 1)));
        break;
      }
      case 'equipar':
        this.equipa(a.id, a.sustituye);
        break;
      case 'comprar': {
        const v = venta?.[a.i];
        if (!v) break;
        j.perlas -= v.precio;
        venta!.splice(a.i, 1);
        this.equipa(v.objeto, a.sustituye);
        break;
      }
      case 'aceite':
        j.perlas -= a.precio;
        this.daLuz(a.n);
        break;
      case 'pacto':
        this.conMaximos(() => j.pactos.push(a.id));
        break;
      case 'cura':
        this.curaJugador(a.n);
        break;
      case 'luz':
        {
          const r = this.repartoLuz(a.n);
          this.daLuz(a.n);
          if (r.perlas) this.jug.perlas += r.perlas;
        }
        break;
      case 'fundir':
        this.daLuz(EQ.fundir[objeto(a.id).rareza]);
        break;
      case 'dejar':
        this.nivel.suelo.push({ p: a.p, tipo: 'objeto', id: a.id });
        break;
      case 'cambiar':
      case 'volver':
      case 'nada':
        break;
    }
  }
  /** Cambia el equipo: al subir la vida máxima se gana también esa vida, y los aliados presentes notan sus mejoras. */
  private conMaximos(cambia: () => void): void {
    this.resumen = null;
    const antes = this.vidaMax();
    const aliados = 1 + this.fijo('aliados') / 100;
    cambia();
    this.resumen = null;
    this.vis = null;
    const v = this.vidaMax();
    if (v > antes) this.jug.vida += v - antes;
    this.jug.vida = Math.max(1, Math.min(this.jug.vida, v));
    const k = (1 + this.fijo('aliados') / 100) / aliados;
    if (k === 1) return;
    for (const s of this.g.seres) {
      if (s.bando !== 'aliado') continue;
      s.vidaMax = Math.max(1, Math.round(s.vidaMax * k));
      s.vida = Math.min(s.vidaMax, Math.max(1, Math.round(s.vida * k)));
      s.ataque = Math.max(1, Math.round(s.ataque * k));
    }
  }
  equipa(id: string, sustituye?: number): void {
    const j = this.jug;
    const o = objeto(id);
    this.conMaximos(() => {
      if (o.hueco === 'arma') j.arma = id;
      else if (o.hueco === 'abrigo') j.abrigo = id;
      else if (o.hueco === 'farol') j.farolObj = id;
      else if (o.hueco === 'reliquia') {
        if (sustituye !== undefined) j.reliquias[sustituye] = id;
        else j.reliquias.push(id);
      } else if (sustituye !== undefined) j.consumibles.splice(sustituye, 1);
      this.obten(id);
    });
  }

  // ───────────── Plantas ─────────────

  private creaPlanta(piso: number): void {
    // Cada planta tiene su propio azar: la misma semilla da el mismo faro, se juegue como se juegue.
    const dado = new Azar(Math.imul(this.g.semilla ^ Math.imul(piso + 1, 0x9e3779b1), 0x85ebca6b));
    const { nivel, puestos, guardas } = generaPlanta(dado, piso);
    const regla = reglasGuardia(this.g.guardia ?? 0);
    nivel.marea += regla.marea;
    const g = this.g;
    g.nivel = nivel;
    g.jugador.p = nivel.entrada;
    const aliados = g.seres.filter((s) => s.bando === 'aliado' && s.turnos === -1);
    g.seres = [];
    for (const s of aliados) {
      const p = rombo(nivel.entrada, 3).filter((q) => this.libre(q)).sort((x, y) => distancia(x, nivel.entrada) - distancia(y, nivel.entrada) || x - y)[0];
      if (p === undefined) continue;
      const nuevo = this.creaSer(defSer(s.def), p, 'aliado', false);
      nuevo.vida = Math.max(1, Math.round((nuevo.vidaMax * s.vida) / s.vidaMax + nuevo.vidaMax * 0.4));
      nuevo.vida = Math.min(nuevo.vida, nuevo.vidaMax);
      g.seres.push(nuevo);
    }
    // La compañera de la Médium vuelve en cada planta aunque cayese en la anterior.
    const fiel = defClase(g.jugador.clase).aliado;
    if (fiel && piso > 0 && !g.seres.some((s) => s.def === fiel)) {
      this.invoca(fiel, nivel.entrada, 'aliado', -1);
    }
    const bioma = biomaDe(piso);
    if (esPisoJefe(piso)) {
      const def = dado.elige(JEFES.filter((x) => x.bioma === bioma));
      const centro = 10 * 21 + 10;
      const p = [centro, ...rombo(centro, 3)].find((q) => this.libre(q) && this.nivel.terreno[q] !== T.sima)!;
      g.seres.push(this.creaSer(def, p, 'enemigo', false));
      return;
    }
    let pres = EQ.presupuesto + EQ.presupuestoPorPiso * piso + (bioma === 'fosa' ? EQ.presupuestoFosa : 0) + regla.presupuesto;
    const enBioma = piso % 3;
    const lista = ENEMIGOS.filter((e) => e.bioma === bioma && !(enBioma === 0 && e.peso === 3));
    const nace = (def: DefEnemigo, p: number, elite: boolean): Ser => {
      const s = this.creaSer(def, p, 'enemigo', elite);
      if (elite) s.extra = dado.elige(RASGOS_ELITE.filter((r) => !def.rasgos?.includes(r) && !(r === 'rapido' && def.conducta === 'estatico')));
      g.seres.push(s);
      return s;
    };
    // Los guardianes de la cámara gastan parte del presupuesto: la planta no se llena de más.
    for (const x of guardas) {
      const def = dado.elige(lista.filter((e) => (x.elite ? e.peso === 2 : e.peso === 1) && e.conducta !== 'estatico' && !e.rasgos?.includes('velado')));
      nace(def, x.p, x.elite);
      pres -= def.peso * 0.6;
    }
    let i = 0;
    while (pres >= 1 && i < puestos.length) {
      const def = dado.pesado(lista.filter((e) => e.peso <= pres), (e) => (e.peso === 2 ? 3 : 2));
      const elite = piso > 0 && dado.prob(0.06 + piso * 0.006 + regla.elite);
      const p = puestos[i++]!;
      if (!this.libre(p)) continue;
      nace(def, p, elite).alerta = dado.prob(0.45) ? 1 : 0;
      pres -= def.peso + (elite ? 1 : 0);
    }
  }

  private llega(piso: number, caida: boolean): void {
    const j = this.jug;
    j.escudo = 0;
    j.estados = j.estados.filter((e) => !MALOS.has(e.e) && e.e !== 'oculto');
    j.movido = false;
    for (const k of Object.keys(j.cont)) if (k.endsWith('@') || k.startsWith('aguante:') || k === 'sombras' || k === 'oscuridad') delete j.cont[k];
    this.creaPlanta(piso);
    this.emite({ t: 'baja', piso });
    if (!caida) {
      const regla = reglasGuardia(this.g.guardia ?? 0);
      this.daLuz(EQ.luzAlBajar + regla.luzAlBajar);
      if (!regla.sinBotiquin) this.curaJugador(this.vidaMax() * EQ.vidaAlBajar);
      this.ofreceTalento();
    }
    this.vis = null;
    this.dispara('bajar');
    this.vis = null;
    this.explora();
  }

  // ───────────── Fin de turno ─────────────

  private finTurno(): void {
    try {
      this.fases();
    } finally {
      this.enFase = false;
      this.g.pisados = [];
    }
  }
  private fases(): void {
    for (let vuelta = 0; vuelta < 3; vuelta++) {
      if (this.g.estado !== 'jugando') return;
      this.pasaFase();
      if (this.g.estado !== 'jugando' || !this.pierdeTurno) return;
    }
  }
  private pierdeTurno = false;

  private pasaFase(): void {
    const g = this.g;
    const j = this.jug;
    g.turno++;
    this.nivel.turnosAqui++;
    this.enFase = true;
    if (this.oscuro()) {
      g.marcas.turnosOscuro++;
      j.cont.vista = (j.cont.vista ?? 0) + 1;
    } else j.cont.vista = 0;
    for (const bando of ['aliado', 'enemigo'] as const) {
      for (const s of [...g.seres]) {
        if (s.bando !== bando || s.vida <= 0) continue;
        turnoSer(this, s);
        if (g.estado !== 'jugando') return;
      }
    }
    this.entorno();
    if (g.estado !== 'jugando') return;
    // Quedarse quieto en mal sitio también cuenta; quien acaba de entrar ya lo ha pagado.
    for (const c of [...g.seres, j]) {
      if (c.vida > 0 && !this.g.pisados?.includes('def' in c ? c.id : -1)) this.pisa(c);
      if (g.estado !== 'jugando') return;
    }
    this.g.pisados = [];
    this.pierdeTurno = this.sufreEstados(j);
    if (g.estado !== 'jugando') return;
    this.gastaEstados(j);
    this.enFase = false;
    // Farol
    if (j.farol > 0) {
      const f = (this.nivel.bioma === 'fosa' ? EQ.gastoFosa : 1) * Math.max(0.1, 1 + this.stat('consumo') / 100);
      this.gasta(EQ.farolGasto[j.farol]! * f);
    }
    for (const h of j.habilidades) if (h.recarga > 0) h.recarga--;
    this.dispara('turno');
    this.sombras();
    this.ponDetalles();
  }

  /** Quedarse a oscuras atrae cosas. */
  private sombras(): void {
    const c = this.jug.cont;
    if (!this.oscuro() || this.nivel.esJefe) return;
    c.oscuridad = (c.oscuridad ?? 0) + 1;
    if (c.oscuridad < 28 || (c.sombras ?? 0) >= 3) return;
    c.oscuridad = 0;
    c.sombras = (c.sombras ?? 0) + 1;
    this.acude(5);
  }
  /** Llega alguien del bioma, ya alerta, desde al menos `lejos` casillas. */
  private acude(lejos: number): void {
    const lista = ENEMIGOS.filter((e) => e.bioma === this.nivel.bioma && e.peso < 3 && e.conducta !== 'estatico');
    const lugares = rombo(this.jug.p, 7).filter((p) => distancia(p, this.jug.p) >= lejos && this.libre(p) && this.nivel.terreno[p] !== T.profunda);
    if (lista.length && lugares.length) this.invoca(this.azar.elige(lista).id, this.azar.elige(lugares), 'enemigo', -1);
  }

  /** ¿Dispara el vapor de p en el turno de planta `t`? */
  static vaporEn(p: number, t: number): boolean {
    return (t + (((p % 21) + ((p / 21) | 0)) % 2 ? 3 : 0)) % 6 === 0;
  }

  private entorno(): void {
    const n = this.nivel;
    const g = this.g;
    // Superficies
    let cambia = false;
    for (let p = 0; p < n.superficie.length; p++) {
      if (!n.superficie[p]) continue;
      const v = n.superficie[p];
      if (v === S.fuego) {
        for (const q of VECINOS[p]!) if (n.superficie[q] === S.aceite) this.superficie('fuego', [q], 3);
      }
      if (--n.supTurnos[p]! <= 0) {
        n.superficie[p] = S.nada;
        if (v === S.fuego || v === S.resplandor || v === S.tinta) cambia = true;
      }
    }
    if (cambia) this.vis = null;
    // Vapor
    if (n.bioma === 'maquinas') {
      const salta: number[] = [];
      for (let p = 0; p < n.terreno.length; p++) if (n.terreno[p] === T.vapor && Juego.vaporEn(p, n.turnosAqui)) salta.push(p);
      if (salta.length) {
        this.emite({ t: 'vapor', casillas: salta });
        const d = 6 + n.piso / 2;
        for (const p of salta) {
          if (p === this.jug.p) this.hiereJugador(d * this.factorTerreno(), 'fuego', 'el vapor', -2, { perfora: true });
          const s = this.serEn(p);
          if (s && !defSer(s.def).rasgos?.includes('vuela')) this.hiere(s, this.reduce(s, d, 'fuego', true), 'fuego', s.bando === 'enemigo' ? -1 : -2);
        }
      }
    }
    // Ronda: si no hay pelea, la patrulla más cercana viene a ver qué pasa. Los dormidos siguen dormidos.
    if (g.estado === 'jugando' && n.turnosAqui % (this.oscuro() ? EQ.rondaOscura : EQ.ronda) === 0 && !this.jefeVivo()) {
      const l = this.enemigos().filter((s) => s.alerta === 1 && !['estatico', 'emboscada'].includes(defSer(s.def).conducta));
      if (l.length && !this.enemigos().some((s) => s.alerta === 2)) {
        const s = l.reduce((a, b) => (distancia(b.p, this.jug.p) < distancia(a.p, this.jug.p) ? b : a));
        s.visto = this.jug.p;
      }
    }
    // Marea
    const t = n.turnosAqui - n.marea;
    // El agua se oye correr hacia la escalera: deja de ser un secreto.
    if (t === -EQ.avisoMarea) n.explorado[n.salida] = 1;
    if (t >= 0 && g.estado === 'jugando') {
      const cas: number[] = [];
      for (let k = 0; k < EQ.mareaRitmo && n.inundadas < n.ordenMarea.length; k++) {
        const p = n.ordenMarea[n.inundadas++]!;
        n.terreno[p] = T.profunda;
        n.superficie[p] = S.nada;
        cas.push(p);
      }
      if (cas.length) {
        this.vis = null;
        this.emite({ t: 'marea', casillas: cas, inicio: t === 0 });
      }
    }
  }

  /** Daño que haría la intención actual de `s` al jugador. */
  danoIntencion(s: Ser): number {
    if (s.intencion.tipo !== 'habilidad') return 0;
    const h = this.habsDe(s)[s.intencion.hab];
    return h ? this.danoHab(s, h) : 0;
  }
  danoHab(s: Ser, h: HabEnemigo): number {
    let n = 0;
    const atq = Math.max(1, s.ataque + this.pot(s, 'furia'));
    for (const e of h.efectos) if (e.t === 'dano' && (!e.a || e.a !== 'yo')) n += this.danoAlJugador(((e.base ?? 0) + (e.esc ?? 0) * atq) * (this.tiene(s, 'debil') ? 0.7 : 1), e.tipo ?? 'fisico', { golpe: true, perfora: e.perfora ?? false });
    return n;
  }
  habsDe(s: Ser): HabEnemigo[] {
    return faseDe(s);
  }
}

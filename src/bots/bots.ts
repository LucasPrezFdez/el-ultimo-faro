// Tres jugadores automáticos. Usan las mismas acciones que una persona y solo
// deciden con lo que se ve; el experto prueba jugadas en clones del estado.
import { defSer, esJefe, objeto as objetoDe } from '../datos/catalogo.ts';
import { Azar } from '../nucleo/azar.ts';
import { EQ } from '../nucleo/equilibrio.ts';
import { Juego } from '../nucleo/motor.ts';
import { distancia, distancias, esSolido, rombo, VECINOS } from '../nucleo/rejilla.ts';
import { S, T, type Accion, type Ser } from '../nucleo/tipos.ts';
import { valorOpcion } from './valor.ts';

export type NivelBot = 'novato' | 'medio' | 'experto';
export interface Bot {
  nivel: NivelBot;
  decide(j: Juego): Accion;
}

// ───────────── Navegación común ─────────────

function peligro(j: Juego, p: number): boolean {
  const n = j.nivel;
  const t = n.terreno[p]!;
  if (t === T.sima) return true;
  if (t === T.profunda && !j.tieneInmunidad('agua')) return true;
  if (t === T.coral) return true;
  if (n.superficie[p] === S.fuego && !j.tieneInmunidad('fuego')) return true;
  if (n.superficie[p] === S.esporas) return true;
  if (t === T.vapor && Juego.vaporEn(p, n.turnosAqui + 1)) return true;
  return false;
}
/** Distancias por lo explorado, evitando peligros si se puede. */
function mapaPasos(j: Juego, seguro: boolean, aCiegas = false): Int16Array {
  const n = j.nivel;
  // A ciegas supone que lo desconocido se puede pisar, como haría una persona con prisa.
  return distancias(j.jug.p, (p) => (aCiegas && !n.explorado[p] ? n.terreno[p] !== T.vacio && p % 21 > 0 && p % 21 < 20 : !esSolido(n.terreno[p]!) && n.terreno[p] !== T.sima && !!n.explorado[p]) && j.rasgoEn(p) < 0 && !(seguro && peligro(j, p)));
}
/** Primer paso del camino hacia `meta` según un mapa desde el jugador. */
function primerPaso(d: Int16Array, meta: number): number {
  let p = meta;
  while (d[p]! > 1) {
    const q = VECINOS[p]!.find((v) => d[v] === d[p]! - 1);
    if (q === undefined) return -1;
    p = q;
  }
  return d[p] === 1 ? p : -1;
}
/** Paso hacia la casilla más cercana que cumpla; los rasgos se tocan desde al lado. */
function hacia(j: Juego, metas: number[], tope = 999, aCiegas = false): number {
  for (const seguro of [true, false]) {
    const d = mapaPasos(j, seguro, aCiegas);
    let mejor = -1;
    let md = tope + 1;
    for (const m of metas) {
      if (m === j.jug.p) continue;
      const via = j.rasgoEn(m) >= 0 ? VECINOS[m]!.filter((v) => d[v]! >= 0).sort((a, b) => d[a]! - d[b]!)[0] : m;
      if (via === undefined || d[via]! < 0) continue;
      const extra = via === m ? 0 : 1;
      if (d[via]! + extra < md) {
        md = d[via]! + extra;
        mejor = d[via] === 0 ? m : primerPaso(d, via);
      }
    }
    if (mejor >= 0) return mejor;
  }
  return -1;
}
/** Casillas exploradas junto a algo sin explorar. */
function fronteras(j: Juego): number[] {
  const n = j.nivel;
  const r: number[] = [];
  for (let p = 0; p < n.terreno.length; p++) {
    if (!n.explorado[p] || esSolido(n.terreno[p]!) || n.terreno[p] === T.sima || p === j.jug.p || j.rasgoEn(p) >= 0) continue;
    if (VECINOS[p]!.some((q) => !n.explorado[q] && n.terreno[q] !== T.vacio)) r.push(p);
  }
  // Las rendijas sueltas no merecen el paseo si queda algo grande por ver.
  const grandes = r.filter((p) => rombo(p, 2).filter((q) => !n.explorado[q]).length >= 4);
  return grandes.length ? grandes : r;
}
const visibles = (j: Juego): Ser[] => j.enemigos().filter((s) => j.ve(s) > 0);
const amenazas = (j: Juego): Ser[] => visibles(j).filter((s) => s.alerta === 2);

interface Afan {
  /** Turnos de planta tras los que va directo a la salida. */
  prisa: number;
  cofres: boolean;
  /** Fracción de vida por debajo de la que cauteriza fuera de combate. */
  curarse: number;
  luzMinima: number;
}

interface Rumbo {
  p: number;
  piso: number;
}
function paseo(j: Juego, azar: Azar, a: Afan, rumbo: Rumbo): Accion {
  const { jug: g, nivel: n } = j;
  const vida = g.vida / j.vidaMax();
  const mareaCerca = n.turnosAqui > n.marea - 25;
  if (j.tiene(g, 'raices') || (j.tiene(g, 'lento') && g.movido)) return { t: 'esperar' };
  if (vida < a.curarse && g.luz > EQ.cauterizaLuz + a.luzMinima) return { t: 'cauterizar' };
  const explora = (): Accion | null => {
    const f = fronteras(j);
    if (!f.length) return null;
    // Mantiene el rumbo mientras siga habiendo algo que ver allí.
    if (!f.includes(rumbo.p) || rumbo.piso !== n.piso) {
      const d = mapaPasos(j, true);
      rumbo.p = f.filter((q) => d[q]! > 0).sort((x, y) => d[x]! - d[y]!)[0] ?? f[0]!;
      rumbo.piso = n.piso;
    }
    let p = hacia(j, [rumbo.p]);
    if (p < 0) p = hacia(j, f);
    return p >= 0 ? { t: 'mover', a: p } : null;
  };
  const prisa = n.turnosAqui > a.prisa || mareaCerca;
  if (!prisa) {
    const metas: number[] = [];
    for (const r of n.rasgos) {
      if (r.usado || !n.explorado[r.p]) continue;
      // Junto al cofre, espera a que la vista se haga a la oscuridad.
      if (r.tipo === 'cofre' && g.farol === 0 && j.oscuro() && !j.vistaHecha() && distancia(r.p, g.p) === 1) return { t: 'esperar' };
      if (r.tipo === 'cofre' && a.cofres) metas.push(r.p);
      else if (r.tipo === 'fanal' && g.luz < j.luzMax() - 18) metas.push(r.p);
      else if (r.tipo === 'santuario' && (vida < 0.62 || g.luz < j.luzMax() * 0.45)) metas.push(r.p);
      else if (r.tipo === 'forja' && a.cofres) metas.push(r.p);
      else if (r.tipo === 'altar' && a.cofres) metas.push(r.p);
      else if (r.tipo === 'mercader' && a.cofres && !g.cont[`visto:${n.piso}`] && g.perlas >= 16) metas.push(r.p);
    }
    for (const x of n.suelo) if (n.explorado[x.p] && (x.tipo !== 'objeto' || g.consumibles.length < 6) && (x.tipo !== 'aceite' || g.luz < j.luzMax() - 4) && !peligro(j, x.p)) metas.push(x.p);
    if (metas.length) {
      const p = hacia(j, metas);
      if (p >= 0) return { t: 'mover', a: p };
    }
    // Caído el jefe, su planta no guarda nada más.
    const e = n.esJefe && !j.jefeVivo() && n.explorado[n.salida] ? null : explora();
    if (e) return e;
  }
  // Sin vencer al jefe no se baja: a por él.
  const jefe = j.jefeVivo();
  if (jefe) {
    const p = hacia(j, [jefe.p], 999, true);
    if (p >= 0 && !esSolido(n.terreno[p]!)) return { t: 'mover', a: p };
  }
  if (n.explorado[n.salida]) {
    if (g.p === n.salida) return jefe ? { t: 'esperar' } : { t: 'bajar' };
    for (const ciego of [false, true]) {
      const p = hacia(j, [n.salida], 999, ciego);
      if (p >= 0 && !esSolido(n.terreno[p]!)) return { t: 'mover', a: p };
    }
  }
  const e = explora();
  if (e) return e;
  // Atascado (por ejemplo, un enemigo dormido en un pasillo): golpear o dar un paso cualquiera.
  const g0 = j.golpeables();
  if (g0.length) return { t: 'golpear', a: g0[0]!.p };
  const l = VECINOS[g.p]!.filter((q) => j.libre(q));
  return l.length ? { t: 'mover', a: azar.elige(l) } : { t: 'esperar' };
}

// ───────────── Novato: farol siempre pleno, pega a lo que tiene delante ─────────────

class Novato implements Bot {
  nivel = 'novato' as const;
  private azar: Azar;
  private rumbo: Rumbo = { p: -1, piso: -1 };
  constructor(semilla: number) {
    this.azar = new Azar(semilla ^ 0x51ed);
  }
  decide(j: Juego): Accion {
    const a = this.azar;
    const e = j.eleccion;
    if (e) {
      if (e.tipo === 'mercader') j.jug.cont[`visto:${j.nivel.piso}`] = 1;
      const l = e.opciones.map((o, i) => ({ o, i })).filter((x) => x.o.disponible);
      return { t: 'elegir', i: e.tipo === 'mercader' && a.prob(0.5) ? e.opciones.length - 1 : a.elige(l).i };
    }
    const g = j.jug;
    // Forcejear sujeto no lleva a nada: pega a lo que tenga al lado o espera.
    if (j.tiene(g, 'raices')) {
      const l = j.golpeables();
      return l.length ? { t: 'golpear', a: l[0]!.p } : { t: 'esperar' };
    }
    if (g.farol < 2 && g.luz > 10) return { t: 'farol', modo: 2 };
    const cerca = visibles(j);
    if (g.vida < j.vidaMax() * 0.3 && a.prob(0.5)) {
      const v = g.consumibles.indexOf('vendas');
      if (v >= 0) return { t: 'consumir', i: v, a: g.p };
      if (g.luz >= EQ.cauterizaLuz) return { t: 'cauterizar' };
    }
    if (cerca.length) {
      if (a.prob(0.35)) {
        for (let i = 0; i < g.habilidades.length; i++) {
          if (j.impedimento(i)) continue;
          const h = j.hab(i);
          const l = h.forma === 'yo' || h.forma === 'nova' ? [g.p] : j.apuntables(h);
          if (l.length) return { t: 'habilidad', i, a: a.elige(l) };
        }
      }
      const l = j.golpeables();
      if (l.length) return { t: 'golpear', a: l[0]!.p };
      const p = hacia(j, cerca.map((s) => s.p));
      if (p >= 0) return { t: 'mover', a: p };
    }
    return paseo(j, a, { prisa: 130, cofres: true, curarse: 0.25, luzMinima: 0 }, this.rumbo);
  }
}

// ───────────── Medio y experto: prueban jugadas ─────────────

/** Pesos de la evaluación; se ajustan con el simulador (--pb clave=valor). */
export const PESOS = {
  /** Política de farol forzada para medir la economía de luz: −1 libre; 0, 1 o 2 fija. */
  farolFijo: -1,
  /** Fracción de luz a partir de la cual pasea con el farol pleno. */
  farolPleno: 0.6,
  vidaRaiz: 70,
  vida: 0.8,
  luz: 0.45,
  luzRaiz: 18,
  amenaza: 1.6,
  herir: 1.1,
  herirJefe: 5,
  fijado: 0.25,
  seguido: 0.35,
  acoso: 0.9,
  acosoJefe: 4,
  apuro: 40,
  futuro: 0.85,
};

interface Perfil {
  ramas: number; // jugadas que se exploran a segundo nivel (0 = solo una)
  ruido: number;
  /** Tiene en cuenta los golpes anunciados. */
  previsor: number;
  descuido: number; // probabilidad de no pensar
}

class Pensador implements Bot {
  nivel: NivelBot;
  private azar: Azar;
  private rumbo: Rumbo = { p: -1, piso: -1 };
  private p: Perfil;
  private presa = { p: -1, t: -99, piso: -1 };
  constructor(nivel: NivelBot, semilla: number, p: Perfil) {
    this.nivel = nivel;
    this.p = p;
    this.azar = new Azar(semilla ^ 0x9e37);
  }

  decide(j: Juego): Accion {
    const e = j.eleccion;
    if (e) {
      const venta = e.rasgo !== undefined ? j.nivel.rasgos[e.rasgo]?.venta : undefined;
      if (e.tipo === 'mercader') j.jug.cont[`visto:${j.nivel.piso}`] = 1;
      let mejor = 0;
      let mv = -Infinity;
      e.opciones.forEach((o, i) => {
        const v = valorOpcion(j, o, venta);
        const w = v + Math.abs(v) * this.p.ruido * (this.azar.real() - 0.5) * 2;
        if (w > mv) {
          mv = w;
          mejor = i;
        }
      });
      return { t: 'elegir', i: mejor };
    }
    const g = j.jug;
    const cerca = visibles(j);
    const hay = cerca.some((s) => s.alerta === 2 || distancia(s.p, g.p) <= 5);
    const vista = amenazas(j)[0];
    if (vista) this.presa = { p: vista.p, t: j.g.turno, piso: j.nivel.piso };
    const sujeto = j.tiene(g, 'raices') || (j.tiene(g, 'lento') && g.movido);
    if (!hay && sujeto) return { t: 'esperar' };
    if (!hay) {
      // Quien dobla la esquina sigue ahí: va a la última posición vista.
      if (this.presa.piso === j.nivel.piso && j.g.turno - this.presa.t < 7 && this.presa.p !== g.p && g.vida > j.vidaMax() * 0.4) {
        const p = hacia(j, [this.presa.p], 7);
        if (p >= 0) return { t: 'mover', a: p };
      }
      const farol = this.farolPaseo(j);
      if (farol !== g.farol && !(farol === 0 && j.farolAvivado()) && (farol < g.farol || g.luz > 3)) return { t: 'farol', modo: farol };
      return paseo(j, this.azar, this.nivel === 'experto' ? { prisa: 105, cofres: true, curarse: g.luz > j.luzMax() * 0.6 ? 0.75 : 0.45, luzMinima: 12 } : { prisa: 125, cofres: true, curarse: 0.4, luzMinima: 5 }, this.rumbo);
    }
    const lucha = PESOS.farolFijo >= 0 ? (PESOS.farolFijo as 0 | 1 | 2) : j.jug.clase === 'contrabandista' && this.nivel === 'experto' ? 0 : 2;
    if (g.farol < lucha && g.luz > 8 && amenazas(j).length) return { t: 'farol', modo: lucha };
    if (this.p.descuido && this.azar.prob(this.p.descuido)) {
      const l = j.golpeables();
      if (l.length) return { t: 'golpear', a: this.azar.elige(l).p };
    }
    return this.piensa(j);
  }

  private farolPaseo(j: Juego): 0 | 1 | 2 {
    if (PESOS.farolFijo >= 0) return PESOS.farolFijo as 0 | 1 | 2;
    const f = j.jug.luz / j.luzMax();
    // La contrabandista trabaja a oscuras.
    if (this.nivel === 'experto' && j.jug.clase === 'contrabandista') return 0;
    if (this.nivel === 'medio') return f > 0.25 ? 2 : 1;
    // Con salud y sin nadie cerca, los cofres se buscan a oscuras.
    const n = j.nivel;
    if (j.jug.vida > j.vidaMax() * 0.6 && n.turnosAqui < 110 && n.rasgos.some((r) => r.tipo === 'cofre' && !r.usado && n.explorado[r.p] && distancia(r.p, j.jug.p) <= 9)) return 0;
    return f > PESOS.farolPleno ? 2 : f > 0.12 ? 1 : 0;
  }

  private candidatas(j: Juego): Accion[] {
    const g = j.jug;
    const r: Accion[] = [];
    for (const s of j.golpeables()) r.push({ t: 'golpear', a: s.p });
    for (const q of VECINOS[g.p]!) {
      const s = j.serEn(q);
      if (s?.bando === 'enemigo' || esSolido(j.nivel.terreno[q]!) || j.nivel.terreno[q] === T.sima) continue;
      const i = j.rasgoEn(q);
      if (i >= 0 && !(j.nivel.rasgos[i]!.tipo === 'fanal' && !j.nivel.rasgos[i]!.usado)) continue;
      r.push({ t: 'mover', a: q });
    }
    const en = visibles(j);
    for (let i = 0; i < g.habilidades.length; i++) {
      if (j.impedimento(i)) continue;
      const h = j.hab(i);
      const l = j.apuntables(h);
      if (h.forma === 'area') {
        // Solo centros que tocan a alguien.
        const buenos = l.filter((p) => en.some((s) => distancia(s.p, p) <= (h.radio ?? 1)));
        const n = (p: number) => en.filter((s) => distancia(s.p, p) <= (h.radio ?? 1)).length;
        buenos.sort((a, b) => n(b) - n(a));
        for (const a of buenos.slice(0, 5)) r.push({ t: 'habilidad', i, a });
      } else if (h.forma === 'casilla') {
        for (let k = 0; k < Math.min(6, l.length); k++) r.push({ t: 'habilidad', i, a: this.azar.elige(l) });
      } else if (h.forma === 'linea' || h.forma === 'cono') {
        for (const a of l) if (j.casillas(h, a).some((p) => en.some((s) => s.p === p))) r.push({ t: 'habilidad', i, a });
      } else if (h.forma === 'nova') {
        if (en.some((s) => distancia(s.p, g.p) <= (h.radio ?? 1))) r.push({ t: 'habilidad', i, a: g.p });
      } else for (const a of l) r.push({ t: 'habilidad', i, a });
    }
    const vistos = new Set<string>();
    g.consumibles.forEach((id, i) => {
      if (vistos.has(id)) return;
      vistos.add(id);
      const o = objetoDe(id);
      const l = j.apuntables(o);
      const utiles = o.forma === 'area' || o.forma === 'casilla' ? l.filter((p) => en.some((s) => distancia(s.p, p) <= (o.radio ?? 1))).slice(0, 4) : l.slice(0, 5);
      for (const a of utiles) r.push({ t: 'consumir', i, a });
    });
    r.push({ t: 'cauterizar' }, { t: 'esperar' });
    if (g.p === j.nivel.salida && !j.jefeVivo()) r.push({ t: 'bajar' });
    return r;
  }

  private piensa(j: Juego): Accion {
    const prueba = (b: Juego, a: Accion): Juego | null => {
      const c = b.clona();
      c.azar.estado = (this.azar.real() * 4294967296) >>> 0; // sin clarividencia
      const t = c.g.turno;
      const p = c.nivel.piso;
      c.mudo = false;
      const s = c.actua(a);
      if (s.some((x) => x.t === 'invalida')) return null;
      c.mudo = true;
      // Una acción gratuita se completa golpeando o esperando.
      if (c.g.turno === t && c.nivel.piso === p && c.g.estado === 'jugando' && !c.eleccion) {
        const g = c.golpeables()[0];
        c.actua(g ? { t: 'golpear', a: g.p } : { t: 'esperar' });
      }
      return c;
    };
    const base = this.contexto(j);
    const l: { a: Accion; c: Juego; v: number }[] = [];
    for (const a of this.candidatas(j)) {
      const c = prueba(j, a);
      if (c) l.push({ a, c, v: this.evalua(c, base) + this.sesgo(j, a) });
    }
    if (!l.length) return { t: 'esperar' };
    l.sort((x, y) => y.v - x.v);
    if (this.p.ramas) {
      for (const x of l.slice(0, this.p.ramas)) {
        if (x.c.g.estado !== 'jugando' || x.c.nivel.piso !== j.nivel.piso || x.c.eleccion) continue;
        let mejor = -Infinity;
        for (const a of this.candidatas(x.c)) {
          const c = prueba(x.c, a);
          if (c) mejor = Math.max(mejor, this.evalua(c, base));
        }
        x.v = x.v * (1 - PESOS.futuro) + mejor * PESOS.futuro;
      }
      for (const x of l.slice(this.p.ramas)) x.v = -Infinity;
    }
    let m = l[0]!;
    let mv = -Infinity;
    for (const x of l) {
      const v = x.v + this.p.ruido * 10 * (this.azar.real() - 0.5);
      if (v > mv) {
        mv = v;
        m = x;
      }
    }
    return m.a;
  }

  /** Los consumibles se guardan para cuando hacen falta. */
  private sesgo(j: Juego, a: Accion): number {
    if (a.t !== 'consumir') return 0;
    return j.jefeVivo() || j.jug.vida < j.vidaMax() * 0.5 ? -2 : -9;
  }

  private contexto(j: Juego): { piso: number; enemigos: Set<number> } {
    return { piso: j.nivel.piso, enemigos: new Set(j.enemigos().filter((s) => j.ve(s) > 0 || s.alerta === 2).map((s) => s.id)) };
  }

  /** Puntuación del estado tras la respuesta enemiga. */
  private evalua(c: Juego, base: { piso: number; enemigos: Set<number> }): number {
    const g = c.jug;
    if (c.g.estado === 'victoria') return 10000;
    if (c.g.estado === 'derrota') return -10000;
    const max = c.vidaMax();
    let previsto = 0;
    let enemigos = 0;
    let dmin = 99;
    let jefe = false;
    if (c.nivel.piso === base.piso) {
      for (const s of c.enemigos()) {
        if (!base.enemigos.has(s.id) && s.alerta < 2) continue;
        const def = defSer(s.def);
        const d = distancia(s.p, g.p);
        dmin = Math.min(dmin, d);
        if (esJefe(def)) jefe = true;
        const peligroso = s.ataque * (def.peso === 3 ? 1.4 : 1);
        // Rematar vale más que repartir; los estados restan amenaza.
        let amenaza = peligroso * PESOS.amenaza + (s.vida + s.escudo) * (esJefe(def) ? PESOS.herirJefe : PESOS.herir);
        for (const e of s.estados) {
          if (e.e === 'veneno' || e.e === 'quemado') amenaza -= Math.min(s.vida, e.pot * e.turnos) * 0.4;
          else if (e.e === 'aturdido') amenaza -= peligroso * 1.2;
          else if (e.e === 'raices' || e.e === 'lento' || e.e === 'miedo' || e.e === 'cegado') amenaza -= peligroso * 0.5;
          else if (e.e === 'marcado' || e.e === 'debil' || e.e === 'fragil') amenaza -= peligroso * 0.3;
        }
        enemigos += amenaza;
        if (s.intencion.tipo === 'habilidad') {
          const h = c.habsDe(s)[s.intencion.hab];
          if (h && h.uso === undefined || h?.uso === 'atacar') {
            if (h!.modo === 'fijado' ? s.intencion.casillas.includes(g.p) : true) previsto += c.danoHab(s, h!) * (h!.modo === 'fijado' ? PESOS.fijado : PESOS.seguido);
          }
        }
      }
    }
    const vida = Math.max(0, g.vida + g.escudo * 0.6 - previsto * this.p.previsor);
    const f = vida / max;
    // Utilidad cóncava: perder vida duele más cuanta menos queda.
    let v = PESOS.vidaRaiz * Math.sqrt(Math.max(0, f)) + vida * PESOS.vida;
    if (g.vida <= previsto) v -= PESOS.apuro * this.p.previsor;
    const luz = g.luz / c.luzMax();
    v += g.luz * PESOS.luz + PESOS.luzRaiz * Math.sqrt(luz);
    v -= enemigos;
    if (dmin < 99) v -= Math.min(dmin, 8) * (jefe ? PESOS.acosoJefe : PESOS.acoso) * (c.alcanceGolpe() > 1 ? 0.3 : 1);
    v += c.g.marcas.bajas * 3;
    // Con poca luz, un fanal apagado es un objetivo en sí mismo.
    if (luz < 0.4 && c.nivel.piso === base.piso) {
      let df = 99;
      for (const r of c.nivel.rasgos) if (r.tipo === 'fanal' && !r.usado && c.nivel.explorado[r.p]) df = Math.min(df, distancia(r.p, g.p));
      if (df < 99) v -= Math.min(df, 12) * (0.4 - luz) * 5;
    }
    for (const e of g.estados) {
      if (e.e === 'veneno' || e.e === 'quemado') v -= e.pot * e.turnos * 0.8;
      else if (e.e === 'aturdido') v -= 14;
      else if (e.e === 'marcado' || e.e === 'raices' || e.e === 'debil' || e.e === 'fragil') v -= 3;
      else if (e.e === 'furia' || e.e === 'coraza') v += Math.min(e.turnos, 3) * e.pot * 0.8;
      else if (e.e === 'regenera') v += e.pot * e.turnos * 0.7;
      else if (e.e === 'espejo') v += 4;
      else if (e.e === 'oculto') v += 3;
    }
    for (const s of c.g.seres) if (s.bando === 'aliado') v += 3 + (s.vida / s.vidaMax) * 5;
    v += g.mejoraGolpe * 0.04;
    if (peligro(c, g.p)) v -= 6;
    if (c.nivel.turnosAqui > c.nivel.marea - 10 && c.nivel.piso === base.piso) v -= distancia(g.p, c.nivel.salida) * 1.2;
    return v;
  }
}


export function creaBot(nivel: NivelBot, semilla: number): Bot {
  if (nivel === 'novato') return new Novato(semilla);
  if (nivel === 'medio') return new Pensador('medio', semilla, { ramas: 0, ruido: 0.6, previsor: 0.5, descuido: 0.12 });
  return new Pensador('experto', semilla, { ramas: 5, ruido: 0.08, previsor: 1, descuido: 0 });
}

export const LIMITE_TURNOS = 6000;
export interface ResultadoPartida {
  gana: boolean;
  piso: number;
  turnos: number;
  acciones: number;
  invalidas: number;
  causa: string;
  bloqueo: boolean;
  motivos: string[];
  /** Parte de los turnos con algún enemigo a la vista. */
  conEnemigo: number;
  /** Órdenes de una persona: un paseo sin nadie a la vista es una sola (tecla de explorar). */
  pulsaciones: number;
  /** Turnos en plantas sin jefe y cuántas se han pasado. */
  turnosNormal: number;
  plantasNormal: number;
}
/** Juega una partida entera y la devuelve terminada. */
export function juega(j: Juego, bot: Bot): ResultadoPartida {
  let acciones = 0;
  let invalidas = 0;
  const motivos: string[] = [];
  let conEnemigo = 0;
  let pulsaciones = 0;
  let paseando = false;
  let turnosNormal = 0;
  const normales = new Set<number>();
  j.mudo = false;
  while (j.g.estado === 'jugando' && acciones < LIMITE_TURNOS) {
    const a = bot.decide(j);
    const t = j.g.turno;
    const piso = j.nivel.piso;
    const solo = !visibles(j).length;
    if (!solo) conEnemigo++;
    if (!(solo && a.t === 'mover' && paseando)) pulsaciones++;
    paseando = solo && a.t === 'mover';
    const s = j.actua(a);
    if (piso % 3 !== 2) {
      turnosNormal += j.g.turno - t;
      normales.add(piso);
    }
    acciones++;
    if (s[0]?.t === 'invalida') {
      invalidas++;
      motivos.push(`${a.t}: ${s[0]!.motivo}`);
      j.actua({ t: 'esperar' });
    }
  }
  return { gana: j.g.estado === 'victoria', piso: j.nivel.piso, turnos: j.g.turno, acciones, invalidas, causa: j.g.causa, bloqueo: j.g.estado === 'jugando', motivos, conEnemigo: conEnemigo / Math.max(1, acciones), pulsaciones, turnosNormal, plantasNormal: normales.size };
}

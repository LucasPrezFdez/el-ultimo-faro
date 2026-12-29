// Turnos de enemigos y aliados. Regla de oro: un enemigo planifica al acabar su
// turno y ejecuta en el siguiente, así que la persona siempre puede responder.
import { defSer, esJefe, tieneRasgo } from '../datos/catalogo.ts';
import { EQ } from './equilibrio.ts';
import { casillasForma } from './formas.ts';
import type { Cuerpo, Juego } from './motor.ts';
import { distancia, distancias, esSolido, hayLinea, paso, VECINOS } from './rejilla.ts';
import { LADO, S, T, type DefEnemigo, type HabEnemigo, type Ser } from './tipos.ts';

export function faseDe(s: Ser): HabEnemigo[] {
  const d = defSer(s.def);
  return esJefe(d) && s.fase > 0 ? d.fases[s.fase - 1]!.habilidades : d.habilidades;
}

const nada = () => ({ tipo: 'nada' as const, hab: 0, casillas: [], en: 1, objetivo: -1 });

/** ¿Alcanzaría la habilidad a `c` si se ejecutase ahora desde `s`? */
export function alcanza(J: Juego, s: Ser, h: HabEnemigo, c: { p: number }): boolean {
  const d = distancia(s.p, c.p);
  if (d === 0) return false;
  if (J.tiene(s, 'cegado') && d > 1) return false;
  if (h.forma === 'ser' || h.forma === 'casilla') return d <= h.alcance && hayLinea(J.nivel, s.p, c.p);
  if (h.forma === 'area') return d <= h.alcance + (h.modo === 'fijado' ? 0 : (h.radio ?? 0)) && hayLinea(J.nivel, s.p, c.p);
  return casillasForma(J.nivel, h.forma, h.alcance, h.radio ?? 1, s.p, c.p).includes(c.p);
}

function objetivos(J: Juego, s: Ser): Cuerpo[] {
  if (s.bando === 'aliado') return J.g.seres.filter((x) => x.bando === 'enemigo' && x.vida > 0 && (x.alerta === 2 || distancia(x.p, s.p) <= 3) && distancia(x.p, s.p) <= 8);
  const l: Cuerpo[] = J.g.seres.filter((x) => x.bando === 'aliado' && x.vida > 0 && distancia(x.p, s.p) <= 6 && hayLinea(J.nivel, s.p, x.p));
  if (!J.tiene(J.jug, 'oculto')) l.push(J.jug);
  return l;
}

/** El rival más cercano; a igualdad, la persona. */
function elegido(J: Juego, s: Ser): Cuerpo | undefined {
  let mejor: Cuerpo | undefined;
  let md = Infinity;
  for (const c of objetivos(J, s)) {
    const d = distancia(c.p, s.p) + ('def' in c ? 0.5 : 0);
    if (d < md) {
      md = d;
      mejor = c;
    }
  }
  return mejor;
}

export function ve(J: Juego, s: Ser): boolean {
  return !J.tiene(J.jug, 'oculto') && hayLinea(J.nivel, s.p, J.jug.p);
}

/** Distancia a la que un enemigo sin alerta nota a la persona. */
export function deteccion(J: Juego, s: Ser): number {
  const def = defSer(s.def);
  let d = EQ.deteccion[J.jug.farol]!;
  if (!J.oscuro()) d = Math.max(d, EQ.deteccion[1]!);
  if (def.rasgos?.includes('buscaLuz') && J.jug.farol > 0) d *= 2;
  if (s.alerta === 0) d -= 2;
  return Math.max(1, d - J.stat('sigilo'));
}

function puedePisar(J: Juego, s: Ser, def: DefEnemigo, p: number): boolean {
  const n = J.nivel;
  const t = n.terreno[p]!;
  if (esSolido(t) || J.rasgoEn(p) >= 0) return false;
  if (def.rasgos?.includes('temeLuz') && J.jug.farol === 2 && s.bando === 'enemigo' && J.vision().luz[p] && !J.vision().luz[s.p]) return false;
  if (def.rasgos?.includes('vuela')) return true;
  if (t === T.sima) return false;
  if (t === T.profunda && !def.rasgos?.includes('nada')) return n.terreno[s.p] === T.profunda;
  if (t === T.coral && def.bioma !== 'coral') return false;
  const sup = n.superficie[p];
  if (sup === S.fuego && (def.resiste?.fuego ?? 0) < 100) return false;
  if (sup === S.sal && s.bando === 'enemigo') return false;
  if (sup === S.esporas && def.bioma !== 'coral') return false;
  return true;
}

function camina(J: Juego, s: Ser, a: number): void {
  s.movido = true;
  J.mueveA(s, a, 'paso');
}

/** Un paso hacia `meta` por el camino más corto. Devuelve si se movió. */
function acerca(J: Juego, s: Ser, def: DefEnemigo, meta: number): boolean {
  if (J.tiene(s, 'raices') || def.conducta === 'estatico') return false;
  const vuela = def.rasgos?.includes('vuela') ?? false;
  const d = distancias(meta, (p) => puedePisar(J, s, def, p) || p === s.p);
  const aqui = d[s.p]!;
  let mejor = -1;
  let md = aqui < 0 ? Infinity : aqui + 1; // admite pasos laterales si hay tapón
  for (const q of VECINOS[s.p]!) {
    if (d[q]! < 0 || !J.libre(q, vuela) || !puedePisar(J, s, def, q)) continue;
    // Desempate estable pero distinto por individuo: rodean en vez de hacer cola.
    const v = d[q]! + (((q * 7 + s.id * 3) % 5) / 10);
    if (v < md) {
      md = v;
      mejor = q;
    }
  }
  if (mejor < 0 || (aqui >= 0 && d[mejor]! > aqui)) return false;
  camina(J, s, mejor);
  return true;
}

function aleja(J: Juego, s: Ser, def: DefEnemigo, de: number, conLinea: boolean): boolean {
  if (J.tiene(s, 'raices') || def.conducta === 'estatico') return false;
  let mejor = -1;
  let md = distancia(s.p, de);
  for (const q of VECINOS[s.p]!) {
    if (!J.libre(q, def.rasgos?.includes('vuela')) || !puedePisar(J, s, def, q)) continue;
    if (conLinea && !hayLinea(J.nivel, q, de)) continue;
    const salidas = VECINOS[q]!.filter((r) => J.libre(r)).length * 0.1;
    const v = distancia(q, de) + salidas - 0.1;
    if (v > md) {
      md = v;
      mejor = q;
    }
  }
  if (mejor < 0) return false;
  camina(J, s, mejor);
  return true;
}

function vaga(J: Juego, s: Ser, def: DefEnemigo): void {
  if (J.tiene(s, 'raices') || def.conducta === 'estatico') return;
  const l = VECINOS[s.p]!.filter((q) => J.libre(q, def.rasgos?.includes('vuela')) && puedePisar(J, s, def, q));
  if (l.length) camina(J, s, J.azar.elige(l));
}

function mueve(J: Juego, s: Ser, def: DefEnemigo): void {
  const pasos = tieneRasgo(s, 'rapido') || (def.rasgos?.includes('nada') && J.nivel.terreno[s.p] === T.agua) ? 2 : 1;
  for (let k = 0; k < pasos && s.vida > 0; k++) {
    const obj = elegido(J, s);
    if (J.tiene(s, 'miedo') || (def.conducta === 'cobarde' && s.vida < s.vidaMax * 0.4)) {
      if (!aleja(J, s, def, obj?.p ?? J.jug.p, false)) return;
      continue;
    }
    if (!obj || (s.bando === 'enemigo' && !hayLinea(J.nivel, s.p, obj.p) && distancia(s.p, obj.p) > 1)) {
      // Sin contacto visual: va a donde lo vio por última vez.
      const meta = s.bando === 'aliado' ? J.jug.p : s.visto >= 0 ? s.visto : J.jug.p;
      if (s.bando === 'aliado' && distancia(s.p, J.jug.p) <= 2) return;
      if (!acerca(J, s, def, meta)) {
        if (k === 0) vaga(J, s, def);
        return;
      }
      continue;
    }
    const d = distancia(s.p, obj.p);
    if (def.conducta === 'erratico' && J.azar.prob(0.5)) {
      vaga(J, s, def);
      continue;
    }
    if ((def.conducta === 'distancia' || def.conducta === 'apoyo') && d <= 2) {
      // Reculan un turno de cada dos: quien los persigue acaba alcanzándolos.
      if ((J.g.turno + s.id) % 2) return;
      if (!aleja(J, s, def, obj.p, def.conducta === 'distancia')) return;
      continue;
    }
    if (def.conducta === 'apoyo' && d <= 4) return;
    if (d <= 1) return;
    if (def.conducta === 'distancia' && d <= 4 && hayLinea(J.nivel, s.p, obj.p)) return;
    if (!acerca(J, s, def, obj.p)) return;
  }
}

/**
 * Una zona que cae al turno siguiente se centra a un lado de la víctima: así un
 * paso en sentido contrario basta para salir. Si no hay hueco, cae encima.
 */
function descentra(J: Juego, s: Ser, radio: number, p: number): number {
  let mejor = p;
  let md = Infinity;
  for (const d of [1, -1, LADO, -LADO]) {
    const q = paso(p, -d);
    if (q < 0 || !J.libre(q)) continue;
    let c = p;
    for (let k = 0; k < radio; k++) {
      const x = paso(c, d);
      if (x < 0 || esSolido(J.nivel.terreno[x]!)) break;
      c = x;
    }
    // Desde ese centro tiene que verse a la víctima: la tinta y las puertas cortan la zona.
    if (distancia(c, p) < radio || !hayLinea(J.nivel, c, p)) continue;
    // Prefiere centrarla hacia sí mismo: se sale alejándose.
    const v = distancia(c, s.p);
    if (v < md) {
      md = v;
      mejor = c;
    }
  }
  return mejor;
}

/** Decide la próxima acción y la deja anunciada. */
export function planifica(J: Juego, s: Ser): void {
  s.intencion = nada();
  if (s.vida <= 0) return;
  const def = defSer(s.def);
  const habs = faseDe(s);
  const mover = () => {
    s.intencion = { tipo: 'mover', hab: 0, casillas: [], en: 1, objetivo: -1 };
  };
  if (J.tiene(s, 'miedo') || (def.conducta === 'cobarde' && s.vida < s.vidaMax * 0.4)) return mover();
  const obj = elegido(J, s);
  // Un jefe deja para el final lo que acaba de hacer: así alterna amenazas.
  const orden = habs.map((_, i) => i);
  const repetida = esJefe(def) && s.ultima ? habs.findIndex((h) => h.id === s.ultima) : -1;
  if (repetida >= 0) orden.push(...orden.splice(repetida, 1));
  for (const i of orden) {
    const h = habs[i]!;
    if ((s.recargas[i] ?? 0) > 0) continue;
    if (h.uso === 'propia') {
      if (!obj || distancia(s.p, obj.p) > 9) continue;
      s.intencion = { tipo: 'habilidad', hab: i, casillas: [s.p], en: h.carga ?? 1, objetivo: s.id };
      return;
    }
    if (h.uso === 'ayudar') {
      const cura = h.efectos.some((e) => e.t === 'cura' || e.t === 'escudo');
      const a = J.g.seres.find((x) => x !== s && x.bando === s.bando && x.vida > 0 && x.alerta === 2 && (cura ? x.vida < x.vidaMax * 0.75 : !h.efectos.some((e) => e.t === 'estado' && J.tiene(x, e.e))) && distancia(x.p, s.p) <= h.alcance && hayLinea(J.nivel, s.p, x.p));
      if (!a) continue;
      s.intencion = { tipo: 'habilidad', hab: i, casillas: [a.p], en: h.carga ?? 1, objetivo: a.id };
      return;
    }
    if (!obj || !alcanza(J, s, h, obj)) continue;
    const centro = h.forma === 'area' && (h.carga ?? 1) < 2 ? descentra(J, s, h.radio ?? 1, obj.p) : obj.p;
    const casillas = h.modo === 'fijado' ? casillasForma(J.nivel, h.forma, h.alcance, h.radio ?? 1, s.p, centro) : [obj.p];
    s.intencion = { tipo: 'habilidad', hab: i, casillas, en: h.carga ?? 1, objetivo: 'def' in obj ? obj.id : -1 };
    return;
  }
  if (def.conducta !== 'estatico') mover();
}

function ejecuta(J: Juego, s: Ser, def: DefEnemigo): void {
  const it = s.intencion;
  const h = faseDe(s)[it.hab];
  if (it.tipo !== 'habilidad' || !h) {
    if (it.tipo === 'mover') mueve(J, s, def);
    return;
  }
  let casillas = it.casillas;
  if (h.uso === 'propia') casillas = [s.p];
  else if (h.uso === 'ayudar') {
    const a = J.ser(it.objetivo);
    if (!a || a.vida <= 0 || distancia(a.p, s.p) > h.alcance + 1) return;
    casillas = [a.p];
  } else if (h.modo === 'seguido') {
    const obj = it.objetivo === -1 ? (J.tiene(J.jug, 'oculto') ? undefined : J.jug) : J.ser(it.objetivo);
    const c = obj && obj.vida > 0 && alcanza(J, s, h, obj) ? obj : undefined;
    if (!c) {
      if (s.bando === 'enemigo') J.emite({ t: 'falla', id: s.id, p: s.p });
      mueve(J, s, def);
      return;
    }
    casillas = casillasForma(J.nivel, h.forma, h.alcance, h.radio ?? 1, s.p, c.p);
  }
  s.recargas[it.hab] = (h.recarga ?? 0) + 1;
  s.ultima = h.id;
  J.emite({ t: 'golpe', de: s.id, a: casillas[0] ?? s.p, hab: h.id, casillas });
  const antes = J.jug.vida;
  const autor = { autor: s.id, origen: s.p, casillas, fuente: 'enemigo' as const, nombre: def.nombre };
  J.aplica(h.efectos, { ...autor, ...(h.uso === 'ayudar' ? { amigos: true } : {}), ...(h.modo === 'fijado' && s.bando === 'enemigo' ? { fijado: true } : {}) });
  if (def.rasgos?.includes('comeLuz') && J.jug.vida < antes) {
    J.daLuz(-3);
    if (J.oscuro()) J.curaSer(s, antes - J.jug.vida);
  }
}

export function turnoSer(J: Juego, s: Ser): void {
  const def = defSer(s.def);
  if (s.turnos > 0 && --s.turnos === 0) {
    J.g.seres = J.g.seres.filter((x) => x !== s);
    s.vida = 0;
    J.cambiaVision(); // Si ardía, su luz se va con él.
    J.emite({ t: 'muere', id: s.id, p: s.p, def: s.def });
    return;
  }
  for (let i = 0; i < s.recargas.length; i++) if (s.recargas[i]! > 0) s.recargas[i]!--;
  const pierde = J.sufreEstados(s);
  if (s.vida <= 0) return;
  actuaSer(J, s, def, pierde);
  // Se descuentan al final: lo anunciado con un estado se ejecuta con él.
  if (s.vida > 0) {
    J.gastaEstados(s);
    if (s.alerta === 2 && s.intencion.tipo === 'nada') planifica(J, s);
  }
}

function actuaSer(J: Juego, s: Ser, def: DefEnemigo, pierde: boolean): void {
  s.movido = false;
  if (tieneRasgo(s, 'regenera') && !J.tiene(s, 'quemado')) J.curaSer(s, s.vidaMax * 0.04);
  if (pierde) {
    s.intencion = nada();
    if (s.alerta === 2 || s.bando === 'aliado') planifica(J, s);
    return;
  }
  if (s.bando === 'aliado') {
    ejecuta(J, s, def);
    if (s.vida > 0) planifica(J, s);
    return;
  }
  if (J.tiene(s, 'lento') && (J.g.turno + s.id) % 2 === 0) return;
  if (def.rasgos?.includes('comeLuz')) {
    const f = J.nivel.rasgos.find((r) => r.tipo === 'fanal' && r.usado && distancia(r.p, s.p) === 1);
    if (f) {
      f.usado = false;
      J.cambiaVision();
      J.curaSer(s, s.vidaMax * 0.2);
    }
  }
  const veo = ve(J, s);
  const d = distancia(s.p, J.jug.p);
  if (s.alerta < 2) {
    const nota = veo && (d <= deteccion(J, s) || (esJefe(def) && d <= 7));
    const emboscada = def.conducta === 'emboscada' && d > 3;
    const sigue = s.alerta === 0 && J.oscuro() && !esJefe(def) && !J.azar.prob(EQ.despertar);
    if (nota && !emboscada && !sigue) {
      J.alerta(s);
      planifica(J, s);
      return;
    }
    // De ronda: camina hasta donde se oyó algo; al llegar vuelve a vagar.
    if (s.alerta === 1 && s.visto >= 0 && def.conducta !== 'emboscada' && !esJefe(def)) {
      if (s.visto === s.p || !acerca(J, s, def, s.visto)) s.visto = -1;
      return;
    }
    if (s.alerta === 1 && def.conducta !== 'emboscada' && !esJefe(def) && J.azar.prob(0.5)) vaga(J, s, def);
    return;
  }
  if (veo) s.visto = J.jug.p;
  else if (s.visto === s.p && !esJefe(def)) {
    // Llegó a la última posición conocida y no encuentra a nadie.
    s.alerta = 1;
    s.visto = -1;
    s.intencion = nada();
    return;
  }
  // Una carga larga sigue su cuenta: replanificar la reiniciaría para siempre.
  if (s.intencion.tipo === 'habilidad' && s.intencion.en > 1) {
    s.intencion.en--;
    return;
  }
  ejecuta(J, s, def);
  if (s.vida > 0 && J.g.estado === 'jugando') planifica(J, s);
}

// Convierte estado y sucesos en frases: bitácora, lector de pantalla y fichas.
import { camara } from '../datos/camaras.ts';
import { ALIADOS, defSer, ENEMIGOS, esJefe, habilidad, JEFES, objeto } from '../datos/catalogo.ts';
import { PAGINAS } from '../datos/cuaderno.ts';
import { conArticulo, de, describeIntencion, enPlural, NOMBRE_ESTADO, NOMBRE_RASGO_ENEMIGO } from '../datos/textos.ts';
import { deteccion } from '../nucleo/ia.ts';
import { EQ } from '../nucleo/equilibrio.ts';
import { esMalo, Juego } from '../nucleo/motor.ts';
import { disco } from '../nucleo/luz.ts';
import { distancia, hayLinea, xDe, yDe } from '../nucleo/rejilla.ts';
import { S, T, type Bioma, type Estado, type NombreSuperficie, type Ser, type Suceso, type EnSuelo, type Rasgo, type TipoRasgo } from '../nucleo/tipos.ts';
import { finalDe } from './finales.ts';
import { PRESAGIO, presagio, zonaVista } from './prevision.ts';
import { conPunto, mayus, num, plural } from './texto.ts';

export const NOMBRE_BIOMA: Record<Bioma, string> = { galeria: 'Galería de la Linterna', viviendas: 'Viviendas Anegadas', maquinas: 'Sala de Máquinas', coral: 'Cimientos de Coral', fosa: 'Fosa Abisal' };
export const NOMBRE_FAROL = ['apagado', 'tenue', 'pleno'] as const;
/** Qué hace cada estado. El nombre es el mismo que usan las reglas. */
export const ESTADOS: Record<Estado, { nombre: string; texto: (pot: number) => string }> = conNombre({
  quemado: { texto: (n) => `Pierde ${n} de vida por turno y da luz.` },
  veneno: { texto: (n) => `Pierde ${n} de vida por turno sin que la armadura ayude.` },
  sangrado: { texto: (n) => `Pierde ${n} de vida al moverse.` },
  mojado: { texto: () => 'El rayo le hace un 50 % más y el fuego la mitad.' },
  aturdido: { texto: () => 'Pierde el turno.' },
  raices: { texto: () => 'No puede moverse.' },
  lento: { texto: () => 'Tú no puedes moverte dos turnos seguidos; un enemigo solo actúa uno de cada dos.' },
  cegado: { texto: () => 'Solo ve lo que tiene pegado.' },
  marcado: { texto: (n) => `Recibe un ${n} % más de daño.` },
  debil: { texto: () => 'Hace un 30 % menos de daño.' },
  fragil: { texto: () => 'Su armadura no cuenta.' },
  miedo: { texto: () => 'Huye.' },
  furia: { texto: (n) => `+${n} de ataque.` },
  coraza: { texto: (n) => `+${n} de armadura.` },
  regenera: { texto: (n) => `Recupera ${n} de vida por turno.` },
  oculto: { texto: () => 'Los enemigos no lo detectan. Atacar lo delata.' },
  velado: { texto: () => 'Invisible fuera de la luz.' },
  espejo: { texto: () => 'Devuelve el próximo golpe.' },
});
function conNombre(l: Record<Estado, { texto: (pot: number) => string }>): Record<Estado, { nombre: string; texto: (pot: number) => string }> {
  return Object.fromEntries((Object.entries(l) as [Estado, { texto: (pot: number) => string }][]).map(([k, v]) => [k, { nombre: mayus(NOMBRE_ESTADO[k]), ...v }])) as ReturnType<typeof conNombre>;
}
/** Lo que cuenta la bitácora cuando un estado te llega a ti. */
const TE_PASA: Record<Estado, string> = {
  quemado: 'Empiezas a arder.', veneno: 'Sufres veneno.', sangrado: 'Empiezas a sangrar.', mojado: 'Te mojas.', aturdido: 'Un aturdimiento te hace perder el turno.', raices: 'Unas raíces te sujetan.',
  lento: 'Sufres lentitud.', cegado: 'Sufres ceguera.', marcado: 'Llevas una marca: recibes más daño.', debil: 'Quedas débil.', fragil: 'Quedas frágil.', miedo: 'Sufres miedo.',
  furia: 'Te llenas de furia.', coraza: 'Te cubre una coraza.', regenera: 'Empiezas a regenerarte.', oculto: 'Te ocultas.', velado: 'Te cubre un velo.', espejo: 'Devolverás el próximo golpe.',
};
export const RASGOS: Record<TipoRasgo, { nombre: string; texto: string; usado: string }> = {
  cofre: { nombre: 'Cofre', texto: 'Avanza hacia él para abrirlo. Si llevas un turno a oscuras, eliges entre dos objetos mejores, pero el ruido atrae a alguien.', usado: 'Ya está vacío.' },
  fanal: { nombre: 'Fanal apagado', texto: `Avanza hacia él para encenderlo: +${EQ.luzFanal} de luz y la zona queda iluminada.`, usado: 'Arde e ilumina la zona.' },
  mercader: { nombre: 'Buhonero de la marea', texto: 'Compra con perlas. No gasta turno.', usado: 'Ya no le queda nada.' },
  altar: { nombre: 'Altar sumergido', texto: 'Ofrece pactos permanentes: siempre dan algo y quitan algo.', usado: 'La piedra está muda.' },
  forja: { nombre: 'Forja del torrero', texto: 'Mejora un talento, o recoge las brasas.', usado: 'Está fría.' },
  santuario: { nombre: 'Santuario de los ahogados', texto: 'Devuelve vida o luz, a elegir.', usado: 'Los cuencos están vacíos.' },
};
const ABISAL = { nombre: 'Cofre abisal', texto: 'Avanza hacia él para abrirlo. Con luz o sin ella, eliges entre dos objetos mejores.', usado: RASGOS.cofre.usado };
export const deRasgo = (r: Rasgo) => (r.abisal ? ABISAL : RASGOS[r.tipo]);
const nombreSuelto = (x: EnSuelo): string => (x.tipo === 'objeto' ? objeto(x.id).nombre : { aceite: 'Aceite', perlas: 'Perlas', pagina: 'Página del cuaderno' }[x.tipo]);
/** Quién la firma y qué dice. */
export const textoPagina = (n: number): string => `${PAGINAS[n]!.firma}: «${PAGINAS[n]!.texto}»`;
export const textoCamara = (t: Parameters<typeof camara>[0]): string => `${camara(t).nombre}. ${camara(t).texto}`;
const TERRENOS: Record<number, [string, string]> = {
  [T.muro]: ['Muro', 'No se puede pasar ni ver a través.'],
  [T.suelo]: ['Suelo', ''],
  [T.puerta]: ['Puerta', 'Se puede cruzar, pero tapa la vista.'],
  [T.agua]: ['Agua somera', 'Moja: el rayo hace más daño y el fuego, menos.'],
  [T.profunda]: ['Agua de la marea', 'Hiere cada turno y gasta 1 de luz. El Buzo la aguanta sin herirse mientras le quede luz, pero a él le gasta 2.'],
  [T.escalera]: ['Escalera', 'Lleva a la planta siguiente.'],
  [T.columna]: ['Columna', 'Corta el paso y la vista.'],
  [T.cristal]: ['Cristal', 'Corta el paso, pero deja pasar la luz y la vista.'],
  [T.vapor]: ['Rejilla de vapor', 'Suelta vapor cada seis turnos.'],
  [T.coral]: ['Coral punzante', 'Hiere al pisarlo.'],
  [T.sima]: ['Sima', 'Empujar a un enemigo aquí lo elimina. Si saltas, caes a la planta siguiente herido y sin elegir talento.'],
};
const SUPERFICIES: Record<NombreSuperficie, [string, string]> = {
  fuego: ['Fuego', 'Quema a quien lo pisa e ilumina.'],
  aceite: ['Aceite', 'Prende en cadena si toca el fuego.'],
  resplandor: ['Resplandor', 'Ilumina sin gastar farol.'],
  tinta: ['Tinta', 'Tapa la vista.'],
  esporas: ['Esporas', 'Envenenan a quien las pisa.'],
  sal: ['Sal', 'Hiere a los enemigos y les corta el paso.'],
};
const nombreSuperficie = (v: number): NombreSuperficie | undefined => (Object.keys(SUPERFICIES) as NombreSuperficie[]).find((k) => S[k] === v);

/** «3 al norte y 2 al este». */
export function rumbo(de: number, a: number): string {
  const dx = xDe(a) - xDe(de);
  const dy = yDe(a) - yDe(de);
  const p: string[] = [];
  if (dy) p.push(`${Math.abs(dy)} al ${dy < 0 ? 'norte' : 'sur'}`);
  if (dx) p.push(`${Math.abs(dx)} al ${dx < 0 ? 'oeste' : 'este'}`);
  return p.join(' y ') || 'aquí mismo';
}

const CIFRAS = ['', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve'];
/** «dos casillas a la izquierda y una arriba». Para lo que se apunta con las flechas. */
export function relativo(de: number, a: number): string {
  const dx = xDe(a) - xDe(de);
  const dy = yDe(a) - yDe(de);
  const l = ([[dx, 'a la izquierda', 'a la derecha'], [dy, 'arriba', 'abajo']] as const).filter(([n]) => n).map(([n, menos, mas]) => [Math.abs(n), n < 0 ? menos : mas] as const);
  if (!l.length) return 'tu casilla';
  return l.map(([n, hacia], i) => `${CIFRAS[n] ?? n}${i ? '' : n === 1 ? ' casilla' : ' casillas'} ${hacia}`).join(' y ');
}

/** Qué te alumbra ahora mismo; vacío si estás a oscuras. */
export function queIlumina(j: Juego): string {
  if (!j.oscuro()) {
    const { nivel: n, jug } = j;
    if (jug.farol > 0) return 'tu farol';
    const llega = (p: number, r: number) => disco(p, r).includes(jug.p) && hayLinea(n, p, jug.p);
    if (j.tiene(jug, 'quemado')) return 'las llamas que te queman';
    if (n.rasgos.some((r) => r.tipo === 'fanal' && r.usado && llega(r.p, 4))) return 'un fanal';
    const de = (v: number, r: number) => n.superficie.some((x, p) => x === v && llega(p, r));
    if (de(S.fuego, 2)) return 'el fuego';
    if (de(S.resplandor, 1)) return 'un resplandor';
    return j.g.seres.some((s) => s.estados.some((e) => e.e === 'quemado') && llega(s.p, 1)) ? 'alguien que arde' : 'una luz cercana';
  }
  return '';
}

export interface FichaCasilla {
  titulo: string;
  lineas: string[];
  ser?: Ser;
  legible?: boolean;
  /** Suelo, muro o niebla sin nada que contar: no merece quitar otra ficha. */
  banal?: boolean;
}
/** Todo lo que se sabe de una casilla, sin revelar lo que no se ve. */
export function fichaCasilla(j: Juego, p: number): FichaCasilla {
  const n = j.nivel;
  if (!n.explorado[p] || n.terreno[p] === T.vacio) return { titulo: 'Sin explorar', lineas: [], banal: true };
  const lineas: string[] = [];
  const s = j.serEn(p);
  const visto = s ? j.ve(s) : 0;
  const r = n.rasgos[j.rasgoEn(p)];
  const suelo = n.suelo.filter((x) => x.p === p);
  for (const x of suelo) lineas.push(x.tipo === 'objeto' ? `En el suelo: ${objeto(x.id).nombre}.` : x.tipo === 'aceite' ? `Aceite: +${x.n} de luz.` : x.tipo === 'pagina' ? 'Una página del cuaderno de guardia. Pasa por encima para leerla.' : `${plural(x.n, 'perla')}.`);
  if (r) lineas.push(r.usado ? deRasgo(r).usado : deRasgo(r).texto);
  const [t, tt] = TERRENOS[n.terreno[p]!] ?? ['Suelo', ''];
  const avisos: string[] = [];
  if (n.terreno[p] === T.escalera && j.jefeVivo()) avisos.push('Sellada mientras viva el jefe.');
  else if (tt) avisos.push(tt);
  if (n.terreno[p] === T.vapor) {
    const k = [1, 2, 3, 4, 5, 6].find((q) => Juego.vaporEn(p, n.turnosAqui + q))!;
    avisos.push(k === 1 ? 'Soltará vapor al acabar este turno.' : `Soltará vapor en ${k} turnos.`);
  }
  const sup = nombreSuperficie(n.superficie[p]!);
  if (sup) avisos.push(`${SUPERFICIES[sup][0]}${n.supTurnos[p]! < 200 ? ` (${plural(n.supTurnos[p]!, 'turno')})` : ''}: ${SUPERFICIES[sup][1]}`);
  if (s && visto === 2) return { titulo: `${esCria(s) ? 'Cría de ' : ''}${defSer(s.def).nombre}${s.elite ? ' de élite' : ''}`, lineas: [...lineas, ...avisos], ser: s, legible: true };
  if (s && visto === 1) return { titulo: 'Un bulto en la oscuridad', lineas: [`${PRESAGIO[presagio(j, s)]} Ilumínalo para saber qué es y qué hará.`], ser: s, legible: false };
  if (p === j.jug.p) lineas.unshift('Estás aquí.');
  return { titulo: r ? (r.tipo === 'fanal' && r.usado ? 'Fanal encendido' : deRasgo(r).nombre) : t, lineas: r ? lineas : [...lineas, ...avisos], banal: !r && !sup && !suelo.length && BANALES.has(n.terreno[p]!) };
}
const BANALES: ReadonlySet<number> = new Set([T.suelo, T.muro, T.puerta, T.columna, T.cristal]);

/** Lo que deja al partirse quien se divide: ya no se parte más. */
export const esCria = (s: Ser): boolean => s.turnos === -2;
export function estadosTexto(j: { estados: { e: Estado; turnos: number; pot: number }[] }): string {
  return j.estados.map((e) => `${ESTADOS[e.e].nombre.toLowerCase()} ${e.turnos}`).join(', ');
}

/** Lectura completa del entorno para quien no ve el tablero. */
export function leeEntorno(j: Juego): string {
  const { jug, nivel: n } = j;
  const f: string[] = [];
  f.push(`Vida ${jug.vida} de ${j.vidaMax()}. Luz ${num(jug.luz)} de ${j.luzMax()}, farol ${NOMBRE_FAROL[jug.farol]}${j.oscuro() ? ', a oscuras' : ''}.`);
  if (jug.estados.length) f.push(`Tienes ${estadosTexto(jug)}.`);
  const vis = j.enemigos().filter((s) => j.ve(s) > 0).sort((a, b) => distancia(a.p, jug.p) - distancia(b.p, jug.p));
  if (!vis.length) f.push('Ningún enemigo a la vista.');
  for (const s of vis) {
    if (j.ve(s) === 1) {
      f.push(`Un bulto, ${rumbo(jug.p, s.p)}. ${PRESAGIO[presagio(j, s)]}`);
      continue;
    }
    const it = s.intencion;
    const fijada = it.tipo === 'habilidad' && j.habsDe(s)[it.hab]?.modo === 'fijado' && it.casillas.includes(jug.p);
    f.push(`${defSer(s.def).nombre}${s.elite ? ` de élite${s.extra ? ` (${NOMBRE_RASGO_ENEMIGO[s.extra]})` : ''}` : ''}, ${rumbo(jug.p, s.p)}, vida ${s.vida} de ${s.vidaMax}${s.estados.length ? `, ${estadosTexto(s)}` : ''}. ${describeIntencion(j, s)}${fijada ? ' Estás en la zona marcada: apártate.' : ''}`);
  }
  const amenazas = zonaAmenazada(j);
  if (amenazas.has(jug.p) && !vis.some((s) => j.ve(s) === 2 && zonaVista(j, s).includes(jug.p))) f.push('Estás en la zona marcada de un jefe que no ves: apártate.');
  const libres = (['norte', 'este', 'sur', 'oeste'] as const).filter((_, i) => {
    const q = jug.p + [-21, 1, 21, -1][i]!;
    return j.libre(q) && !amenazas.has(q);
  });
  f.push(libres.length ? `Paso libre: ${libres.join(', ')}.` : 'No hay ningún paso libre y sin amenaza.');
  const v = j.vision().ve;
  const cosas = [
    ...n.rasgos.filter((r) => !r.usado && n.explorado[r.p]).map((r) => ({ p: r.p, t: deRasgo(r).nombre })),
    ...n.suelo.filter((x) => v[x.p]).map((x) => ({ p: x.p, t: nombreSuelto(x) })),
  ].sort((a, b) => distancia(a.p, jug.p) - distancia(b.p, jug.p));
  if (cosas.length) f.push(cosas.slice(0, 5).map((c) => `${c.t}, ${rumbo(jug.p, c.p)}.`).join(' '));
  if (n.explorado[n.salida]) f.push(`Escalera, ${rumbo(jug.p, n.salida)}${j.jefeVivo() ? ', sellada' : ''}.`);
  const m = n.marea - n.turnosAqui;
  f.push(m > 0 ? `La marea llega en ${plural(m, 'turno')}.` : 'La marea está subiendo.');
  return f.join(' ');
}
/** Casillas fijadas que se saben, incluidas las iluminadas de un jefe que no se ve. */
export function zonaAmenazada(j: Juego): Set<number> {
  const z = new Set<number>();
  for (const s of j.enemigos()) {
    for (const p of zonaVista(j, s)) z.add(p);
  }
  return z;
}
/** ¿Te notaría este enemigo si dieras un paso ahora? */
export const cercaDeNotarte = (j: Juego, s: Ser): boolean => s.alerta < 2 && distancia(s.p, j.jug.p) <= deteccion(j, s) + 1;

const SERES: ReadonlySet<string> = new Set([...ENEMIGOS, ...JEFES, ...ALIADOS].map((x) => x.nombre));
export type Tono = 'normal' | 'malo' | 'bueno' | 'luz' | 'aviso';
export interface Linea {
  texto: string;
  tono: Tono;
}
/**
 * Resume una acción en pocas frases, sumando el daño repetido.
 * `nombre` resuelve ids de seres que quizá ya no existan. `previos` son los
 * estados que ya tenías: renovarlos no es noticia.
 */
export function narra(sucesos: readonly Suceso[], j: Juego, nombre: (id: number) => string, previos: ReadonlySet<Estado> = new Set()): Linea[] {
  const r: Linea[] = [];
  const el = (id: number) => mayus(nombre(id));
  const pl = (id: number, uno: string, varios: string) => (enPlural(nombre(id)) ? varios : uno);
  const di = (texto: string, tono: Tono = 'normal') => r.push({ texto, tono });
  const dano = new Map<number, { n: number; critico: boolean; abs: number }>();
  const muertos = new Set<number>();
  let luz = 0;
  let cura = 0;
  let perlas = 0;
  let atacante = '';
  let espinas = ''; // a quién has golpeado, por si pincha
  let pinchado = '';
  let ultimo: { id: number; def: string } | null = null;
  const partidos = new Set<number>();
  let cierre: (() => void) | null = null;
  const recibidos = new Map<string, { n: number; abs: number }>();
  const dichos = new Set(previos);
  for (const s of sucesos) {
    switch (s.t) {
      case 'golpe':
        atacante = s.de >= 0 ? nombre(s.de) : '';
        espinas = s.de === -1 ? (j.serEn(s.a)?.def ?? '') : '';
        if (espinas) pinchado = nombre(j.serEn(s.a)!.id);
        break;
      case 'dano':
        if (s.id === -1) {
          // Las causas en minúscula son del terreno o de un estado; las demás, de un ser que quizá no se ve.
          const q = s.causa && /^\p{Ll}/u.test(s.causa) ? s.causa : atacante || (espinas && defSer(espinas).nombre === s.causa ? pinchado : s.causa ? (SERES.has(s.causa) ? conArticulo(s.causa) : s.causa) : '');
          const d = recibidos.get(q) ?? { n: 0, abs: 0 };
          d.n += s.n;
          d.abs += s.absorbido ?? 0;
          recibidos.set(q, d);
        } else {
          const d = dano.get(s.id) ?? { n: 0, critico: false, abs: 0 };
          d.n += s.n;
          d.abs += s.absorbido ?? 0;
          d.critico ||= s.critico ?? false;
          dano.set(s.id, d);
        }
        break;
      case 'esquiva':
        di(s.id === -1 ? 'Esquivas el golpe.' : `${el(s.id)} lo ${pl(s.id, 'esquiva', 'esquivan')}.`, 'bueno');
        break;
      case 'falla':
        // De quien lucha a tu lado no es noticia para ti.
        if (j.ser(s.id)?.bando !== 'aliado') di(`${el(s.id)} ya no te ${pl(s.id, 'alcanza', 'alcanzan')}.`, 'bueno');
        break;
      case 'cura':
        if (s.id === -1) cura += s.n;
        else if (s.n > 2) di(`${el(s.id)} ${pl(s.id, 'recupera', 'recuperan')} ${s.n} de vida.`);
        break;
      case 'resiste':
        di(`${el(s.id)} ${pl(s.id, 'resiste', 'resisten')}: aguantará ${s.turnos} ${s.turnos === 1 ? 'turno' : 'turnos'} más.`);
        break;
      case 'escudo':
        if (s.id === -1) di(`Ganas ${s.n} de escudo.`, 'bueno');
        break;
      case 'luz':
        luz += s.n;
        break;
      case 'perlas':
        perlas += s.n;
        break;
      case 'estado':
        if (s.id === -1 && !dichos.has(s.e)) di(TE_PASA[s.e], esMalo(s.e) ? 'malo' : 'bueno');
        if (s.id === -1) dichos.add(s.e);
        break;
      case 'muere':
        muertos.add(s.id);
        ultimo = s;
        break;
      case 'aparece':
        // Lo que sale de quien se divide se cuenta con su caída.
        if (ultimo?.def === s.def && defSer(s.def).rasgos?.includes('divide')) {
          partidos.add(ultimo.id);
          break;
        }
        // Lo que aparece fuera de la luz no tiene nombre todavía.
        di(j.ser(s.id) && j.ve(j.ser(s.id)!) === 2 ? `Aparece ${conArticulo(defSer(s.def).nombre)}.` : 'Algo se mueve en la oscuridad.', 'aviso');
        break;
      case 'habilidad':
        di(`Usas ${habilidad(s.id).nombre}.`);
        break;
      case 'consumible':
        di(`Usas ${objeto(s.id).nombre}.`);
        break;
      case 'farol':
        di(`Farol ${NOMBRE_FAROL[s.modo]}.`, 'luz');
        break;
      case 'alerta': {
        const x = j.ser(s.id);
        if (x && j.ve(x) === 2) di(`${el(s.id)} te ${pl(s.id, 'ha', 'han')} descubierto.`, 'aviso');
        break;
      }
      case 'cofre':
        di('Abres el cofre.');
        break;
      case 'fanal':
        di('El fanal prende.', 'luz');
        break;
      case 'objeto':
        di(`Consigues ${objeto(s.id).nombre}.`, 'bueno');
        break;
      case 'camara':
        di(textoCamara(s.tipo), 'aviso');
        break;
      case 'pagina':
        di(`Recoges una página. ${textoPagina(s.n)}`, 'aviso');
        break;
      case 'fase':
        di(`${el(s.id)}: ${s.nombre}.`, 'aviso');
        break;
      case 'marea':
        if (s.inicio) di('El faro cruje. La marea empieza a subir: busca la escalera.', 'malo');
        break;
      case 'cauteriza':
        di(`Cauterizas las heridas con ${s.n} de luz.`, 'luz');
        break;
      case 'baja':
        di(`Planta ${s.piso + 1}. ${NOMBRE_BIOMA[j.nivel.bioma]}.`, 'aviso');
        if (j.nivel.esJefe) di(`${mayus(nombreJefe(j))} guarda la escalera.`, 'malo');
        break;
      case 'fin':
        // Lo último que se lee, aunque el golpe traiga más señales detrás.
        cierre = () => void di(s.resultado === 'victoria' ? finalDe(j).linea : `Has caído. Causa: ${conPunto(j.g.causa)}`, s.resultado === 'victoria' ? 'bueno' : 'malo');
        break;
    }
  }
  for (const [id, d] of dano) {
    if (muertos.has(id)) di(`${el(id)} ${pl(id, 'cae', 'caen')}${d.critico ? ' de un golpe crítico' : ''}${partidos.has(id) ? ` y se ${pl(id, 'parte', 'parten')} en dos` : ''}.`, 'bueno');
    else if (d.n > 0) di(`${el(id)} ${pl(id, 'pierde', 'pierden')} ${d.n} de vida${d.abs ? ` y ${d.abs} de escudo` : ''}${d.critico ? ' (crítico)' : ''}.`);
    else if (d.abs > 0) di(`El escudo ${de(nombre(id))} lo para.`);
  }
  for (const [q, d] of recibidos) {
    if (d.n > 0) di(q ? `${mayus(q)} te ${enPlural(q) ? 'quitan' : 'quita'} ${d.n}${d.abs ? `; tu escudo para ${d.abs} más` : ''}.` : `Pierdes ${d.n} de vida.`, 'malo');
    else if (d.abs > 0) di(q ? `Tu escudo para el golpe ${de(q)}.` : 'Tu escudo lo para.');
  }
  if (cura) di(`Recuperas ${cura} de vida.`, 'bueno');
  if (luz >= 1) di(`+${num(luz)} de luz.`, 'luz');
  else if (luz <= -1) di(`Pierdes ${num(-luz)} de luz.`, 'malo');
  if (perlas > 0) di(`${plural(perlas, 'perla')}.`);
  (cierre as (() => void) | null)?.();
  return r;
}
function nombreJefe(j: Juego): string {
  const s = j.g.seres.find((x) => esJefe(defSer(x.def)));
  return s ? conArticulo(defSer(s.def).nombre) : 'alguien';
}

// Convierte estado y sucesos en frases: bitácora, lector de pantalla y fichas.
import { camara } from '../datos/camaras.ts';
import { defSer, esJefe, habilidad, objeto } from '../datos/catalogo.ts';
import { PAGINAS } from '../datos/cuaderno.ts';
import { describeIntencion } from '../datos/textos.ts';
import { deteccion } from '../nucleo/ia.ts';
import { EQ } from '../nucleo/equilibrio.ts';
import { esMalo, Juego } from '../nucleo/motor.ts';
import { distancia, xDe, yDe } from '../nucleo/rejilla.ts';
import { S, T, type Bioma, type Estado, type NombreSuperficie, type Ser, type Suceso, type EnSuelo, type Rasgo, type TipoRasgo } from '../nucleo/tipos.ts';
import { finalDe } from './finales.ts';
import { PRESAGIO, presagio } from './prevision.ts';
import { num, plural } from './texto.ts';

export const NOMBRE_BIOMA: Record<Bioma, string> = { galeria: 'Galería de la Linterna', viviendas: 'Viviendas Anegadas', maquinas: 'Sala de Máquinas', coral: 'Cimientos de Coral', fosa: 'Fosa Abisal' };
export const NOMBRE_FAROL = ['apagado', 'tenue', 'pleno'] as const;
export const ESTADOS: Record<Estado, { nombre: string; texto: (pot: number) => string }> = {
  quemado: { nombre: 'Quemado', texto: (n) => `Pierde ${n} de vida por turno y da luz.` },
  veneno: { nombre: 'Envenenado', texto: (n) => `Pierde ${n} de vida por turno sin que la armadura ayude.` },
  sangrado: { nombre: 'Sangrado', texto: (n) => `Pierde ${n} de vida al moverse.` },
  mojado: { nombre: 'Mojado', texto: () => 'El rayo le hace un 50 % más y el fuego la mitad.' },
  aturdido: { nombre: 'Aturdido', texto: () => 'Pierde el turno.' },
  raices: { nombre: 'Sujeto', texto: () => 'No puede moverse.' },
  lento: { nombre: 'Lento', texto: () => 'No puede moverse dos turnos seguidos; los enemigos actúan un turno de cada dos.' },
  cegado: { nombre: 'Cegado', texto: () => 'Solo ve lo que tiene pegado.' },
  marcado: { nombre: 'Marcado', texto: (n) => `Recibe un ${n} % más de daño.` },
  debil: { nombre: 'Débil', texto: () => 'Hace un 30 % menos de daño.' },
  fragil: { nombre: 'Frágil', texto: () => 'Su armadura no cuenta.' },
  miedo: { nombre: 'Aterrado', texto: () => 'Huye.' },
  furia: { nombre: 'Furia', texto: (n) => `+${n} de ataque.` },
  coraza: { nombre: 'Coraza', texto: (n) => `+${n} de armadura.` },
  regenera: { nombre: 'Regeneración', texto: (n) => `Recupera ${n} de vida por turno.` },
  oculto: { nombre: 'Oculto', texto: () => 'Los enemigos no lo detectan. Atacar lo delata.' },
  velado: { nombre: 'Velado', texto: () => 'Invisible fuera de la luz.' },
  espejo: { nombre: 'Espejo', texto: () => 'Devuelve el próximo golpe.' },
};
export const RASGOS: Record<TipoRasgo, { nombre: string; texto: string; usado: string }> = {
  cofre: { nombre: 'Cofre', texto: 'Avanza hacia él para abrirlo. Si estás a oscuras, eliges entre dos objetos mejores.', usado: 'Ya está vacío.' },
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
  for (const x of suelo) lineas.push(x.tipo === 'objeto' ? `Hay algo: ${objeto(x.id).nombre}.` : x.tipo === 'aceite' ? `Aceite: +${x.n} de luz.` : x.tipo === 'pagina' ? 'Una página del cuaderno de guardia. Pasa por encima para leerla.' : `${plural(x.n, 'perla')}.`);
  if (r) lineas.push(r.usado ? deRasgo(r).usado : deRasgo(r).texto);
  const [t, tt] = TERRENOS[n.terreno[p]!] ?? ['Suelo', ''];
  const avisos: string[] = [];
  if (n.terreno[p] === T.escalera && j.jefeVivo()) avisos.push('Sellada mientras viva el jefe.');
  else if (tt) avisos.push(tt);
  if (n.terreno[p] === T.vapor) {
    const k = [1, 2, 3, 4, 5, 6].find((q) => Juego.vaporEn(p, n.turnosAqui + q))!;
    avisos.push(k === 1 ? 'Saltará al acabar este turno.' : `Saltará en ${k} turnos.`);
  }
  const sup = nombreSuperficie(n.superficie[p]!);
  if (sup) avisos.push(`${SUPERFICIES[sup][0]} (${plural(n.supTurnos[p]!, 'turno')}): ${SUPERFICIES[sup][1]}`);
  if (s && visto === 2) return { titulo: `${defSer(s.def).nombre}${s.elite ? ' de élite' : ''}`, lineas: [...lineas, ...avisos], ser: s, legible: true };
  if (s && visto === 1) return { titulo: 'Un bulto en la oscuridad', lineas: [`${PRESAGIO[presagio(j, s)]} Ilumínalo para saber qué es y qué hará.`], ser: s, legible: false };
  if (p === j.jug.p) lineas.unshift('Estás aquí.');
  return { titulo: r ? (r.tipo === 'fanal' && r.usado ? 'Fanal encendido' : deRasgo(r).nombre) : t, lineas: r ? lineas : [...lineas, ...avisos], banal: !r && !sup && !suelo.length && BANALES.has(n.terreno[p]!) };
}
const BANALES: ReadonlySet<number> = new Set([T.suelo, T.muro, T.puerta, T.columna, T.cristal]);

export const ALERTA = ['Dormido: aún no sabe que estás aquí.', 'Patrulla: aún no te ha visto.', ''] as const;
export function estadosTexto(j: { estados: { e: Estado; turnos: number; pot: number }[] }): string {
  return j.estados.map((e) => `${ESTADOS[e.e].nombre.toLowerCase()} ${e.turnos}`).join(', ');
}

/** Lectura completa del entorno para quien no ve el tablero. */
export function leeEntorno(j: Juego): string {
  const { jug, nivel: n } = j;
  const f: string[] = [];
  f.push(`Vida ${jug.vida} de ${j.vidaMax()}. Luz ${num(jug.luz)} de ${j.luzMax()}, farol ${NOMBRE_FAROL[jug.farol]}${j.oscuro() ? ', a oscuras' : ''}.`);
  if (jug.estados.length) f.push(`Estás: ${estadosTexto(jug)}.`);
  const vis = j.enemigos().filter((s) => j.ve(s) > 0).sort((a, b) => distancia(a.p, jug.p) - distancia(b.p, jug.p));
  if (!vis.length) f.push('Ningún enemigo a la vista.');
  for (const s of vis) {
    if (j.ve(s) === 1) {
      f.push(`Un bulto, ${rumbo(jug.p, s.p)}. ${PRESAGIO[presagio(j, s)]}`);
      continue;
    }
    const it = s.intencion;
    const fijada = it.tipo === 'habilidad' && j.habsDe(s)[it.hab]?.modo === 'fijado' && it.casillas.includes(jug.p);
    f.push(`${defSer(s.def).nombre}${s.elite ? ` de élite (${s.extra ?? 'sin rasgo'})` : ''}, ${rumbo(jug.p, s.p)}, vida ${s.vida} de ${s.vidaMax}${s.estados.length ? `, ${estadosTexto(s)}` : ''}. ${s.alerta < 2 ? ALERTA[s.alerta] : describeIntencion(j, s)}${fijada ? ' Estás en la zona marcada: apártate.' : ''}`);
  }
  const amenazas = zonaAmenazada(j);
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
/** Casillas fijadas por enemigos legibles que caen en la próxima fase o la siguiente. */
export function zonaAmenazada(j: Juego): Set<number> {
  const z = new Set<number>();
  for (const s of j.enemigos()) {
    if (j.ve(s) !== 2 || s.intencion.tipo !== 'habilidad') continue;
    if (j.habsDe(s)[s.intencion.hab]?.modo === 'fijado') for (const p of s.intencion.casillas) z.add(p);
  }
  return z;
}
/** ¿Te notaría este enemigo si dieras un paso ahora? */
export const cercaDeNotarte = (j: Juego, s: Ser): boolean => s.alerta < 2 && distancia(s.p, j.jug.p) <= deteccion(j, s) + 1;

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
  const di = (texto: string, tono: Tono = 'normal') => r.push({ texto, tono });
  const dano = new Map<number, { n: number; critico: boolean; abs: number }>();
  const muertos = new Set<number>();
  let luz = 0;
  let cura = 0;
  let perlas = 0;
  let atacante = '';
  let cierre: (() => void) | null = null;
  const recibidos = new Map<string, { n: number; abs: number }>();
  const dichos = new Set(previos);
  for (const s of sucesos) {
    switch (s.t) {
      case 'golpe':
        atacante = s.de >= 0 ? nombre(s.de) : '';
        break;
      case 'dano':
        if (s.id === -1) {
          // Las causas en minúscula son del terreno o de un estado; las demás, de un ser que quizá no se ve.
          const q = s.causa && /^\p{Ll}/u.test(s.causa) ? s.causa : atacante || s.causa || '';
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
        di(s.id === -1 ? 'Esquivas el golpe.' : `${nombre(s.id)} lo esquiva.`, 'bueno');
        break;
      case 'falla':
        di(`${nombre(s.id)} ya no te alcanza.`, 'bueno');
        break;
      case 'cura':
        if (s.id === -1) cura += s.n;
        else if (s.n > 2) di(`${nombre(s.id)} recupera ${s.n} de vida.`);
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
        if (s.id === -1 && !dichos.has(s.e)) di(`${esMalo(s.e) ? 'Sufres' : 'Ganas'}: ${ESTADOS[s.e].nombre.toLowerCase()}.`, esMalo(s.e) ? 'malo' : 'bueno');
        if (s.id === -1) dichos.add(s.e);
        break;
      case 'muere':
        muertos.add(s.id);
        break;
      case 'aparece':
        di(`Aparece ${defSer(s.def).nombre}.`, 'aviso');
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
        if (x && j.ve(x) === 2) di(`${nombre(s.id)} te ha visto.`, 'aviso');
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
        di(`${nombre(s.id)}: ${s.nombre}.`, 'aviso');
        break;
      case 'marea':
        if (s.inicio) di('El faro cruje. La marea empieza a subir: busca la escalera.', 'malo');
        break;
      case 'cauteriza':
        di(`Cauterizas las heridas con ${s.n} de luz.`, 'luz');
        break;
      case 'baja':
        di(`Planta ${s.piso + 1}. ${NOMBRE_BIOMA[j.nivel.bioma]}.`, 'aviso');
        if (j.nivel.esJefe) di(`${nombreJefe(j)} guarda la escalera.`, 'malo');
        break;
      case 'fin':
        // Lo último que se lee, aunque el golpe traiga más señales detrás.
        cierre = () => void di(s.resultado === 'victoria' ? finalDe(j).linea : `Has caído. Causa: ${j.g.causa}.`, s.resultado === 'victoria' ? 'bueno' : 'malo');
        break;
    }
  }
  for (const [id, d] of dano) {
    if (muertos.has(id)) di(`${nombre(id)} cae${d.critico ? ' de un golpe crítico' : ''}.`, 'bueno');
    else if (d.n > 0) di(`${nombre(id)} pierde ${d.n} de vida${d.critico ? ' (crítico)' : ''}.`);
    else if (d.abs > 0) di(`El escudo de ${nombre(id)} lo para.`);
  }
  for (const [q, d] of recibidos) {
    if (d.n > 0) di(q ? `${q.charAt(0).toUpperCase()}${q.slice(1)} te ${/^(las|los) /.test(q) ? 'quitan' : 'quita'} ${d.n}.` : `Pierdes ${d.n} de vida.`, 'malo');
    else if (d.abs > 0) di(q ? `Tu escudo para el golpe ${q.startsWith('el ') ? `del ${q.slice(3)}` : `de ${q}`}.` : 'Tu escudo lo para.');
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
  return s ? defSer(s.def).nombre : 'Alguien';
}

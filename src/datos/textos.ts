// Textos de reglas generados desde los datos: la descripción no puede
// contradecir al motor. Los `switch` son exhaustivos: si se añade un efecto,
// condición o estadística sin texto, no compila.
import { habilidadNivel, type Juego } from '../nucleo/motor.ts';
import type { Clase, Condicion, Destino, Efecto, Estado, Forma, Gatillo, HabEnemigo, Mods, ModsSi, Momento, NombreSuperficie, RasgoEnemigo, Ser, Stat, TipoDano, Conducta } from '../nucleo/tipos.ts';
import { clase, defSer, esJefe, objeto, pacto } from './catalogo.ts';

function nunca(x: never): never {
  throw new Error(`Falta el texto de ${JSON.stringify(x)}`);
}
const pl = (n: number, uno: string, varios: string): string => `${n} ${n === 1 ? uno : varios}`;
const turnos = (n: number): string => pl(n, 'turno', 'turnos');
const casillas = (n: number): string => pl(n, 'casilla', 'casillas');
const num = (n: number): string => String(Math.round(n * 100) / 100).replace('.', ',');
const pct = (n: number): string => `${num(n)} %`;
const signo = (n: number): string => (n < 0 ? `−${num(-n)}` : `+${num(n)}`);
const mayus = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
const minus = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1);
const lista = (l: string[]): string => {
  if (l.length < 2) return l[0] ?? '';
  const u = l.at(-1)!;
  return `${l.slice(0, -1).join(', ')} ${/^h?i(?!e)/i.test(u) ? 'e' : 'y'} ${u}`;
};

// ───────────────────────── Artículos ─────────────────────────

/** Acaban en -a y son masculinos, o al revés. Lo demás se deduce de la primera palabra. */
const MASCULINOS: ReadonlySet<string> = new Set(['Vigía', 'Autómata']);
const FEMENINOS: ReadonlySet<string> = new Set(['Humedad', 'Gran']);
function genero(nombre: string): 'm' | 'f' | 'fp' {
  const p = nombre.split(' ')[0]!;
  if (p === 'Manos') return 'fp';
  return FEMENINOS.has(p) || (p.endsWith('a') && !MASCULINOS.has(p)) ? 'f' : 'm';
}
/** «el Fogonero», «la Bobina», «las Manos del pecio». Los nombres propios y «Algo» van solos. */
export function conArticulo(nombre: string): string {
  if (nombre === 'Algo') return 'algo';
  if (nombre === 'Madreperla') return nombre;
  if (/^(El|La|Los|Las) /.test(nombre)) return minus(nombre);
  if (nombre.startsWith('Ánima')) return `el ${nombre}`;
  return `${{ m: 'el', f: 'la', fp: 'las' }[genero(nombre)]} ${nombre}`;
}
const conIndefinido = (nombre: string): string => `${nombre.startsWith('Ánima') ? 'un' : { m: 'un', f: 'una', fp: 'unas' }[genero(nombre)]} ${nombre}`;
/** Contrae la preposición con el artículo: «del Fogonero». */
export const de = (x: string): string => (x.startsWith('el ') ? `del ${x.slice(3)}` : `de ${x}`);
export const enPlural = (x: string): boolean => /^(las|los) /.test(x);

// ───────────────────────── Nombres ─────────────────────────

export const NOMBRE_ESTADO: Record<Estado, string> = {
  quemado: 'quemadura', veneno: 'veneno', sangrado: 'sangrado', mojado: 'humedad', aturdido: 'aturdimiento', raices: 'raíces',
  lento: 'lentitud', cegado: 'ceguera', marcado: 'marca', debil: 'debilidad', fragil: 'fragilidad', miedo: 'miedo', furia: 'furia',
  coraza: 'coraza', regenera: 'regeneración', oculto: 'ocultación', velado: 'velo', espejo: 'espejo',
};
export const EXPLICA_ESTADO: Record<Estado, string> = {
  quemado: 'Sufre daño de fuego cada turno e ilumina a quien arde. El agua la apaga.',
  veneno: 'Sufre daño cada turno, sin que cuente la armadura.',
  sangrado: 'Sufre daño cada vez que camina. Cauterizar lo corta.',
  mojado: 'Recibe un 50 % más de daño de rayo y un 50 % menos de fuego.',
  aturdido: 'Pierde el turno.',
  raices: 'No puede moverse, pero sí actuar.',
  lento: 'Los enemigos actúan un turno de cada dos. Tú no puedes moverte dos turnos seguidos.',
  cegado: 'Los enemigos solo golpean a quien tienen pegado. Tú solo ves las casillas contiguas.',
  marcado: 'Recibe más daño de cualquier fuente.',
  debil: 'Hace un 30 % menos de daño.',
  fragil: 'Su armadura no cuenta.',
  miedo: 'Huye en lugar de atacar.',
  furia: 'Aumenta el ataque.',
  coraza: 'Aumenta la armadura.',
  regenera: 'Recupera vida cada turno.',
  oculto: 'Los enemigos no detectan a quien lo tiene. Termina al atacar.',
  velado: 'No se ve si no lo alcanza la luz.',
  espejo: 'Devuelve el próximo golpe a quien lo da, sin sufrirlo.',
};
export const NOMBRE_STAT: Record<Stat, string> = {
  vidaMax: 'vida máxima', luzMax: 'luz máxima', ataque: 'ataque', armadura: 'armadura', alcance: 'alcance del golpe', critico: 'probabilidad de crítico',
  danoCritico: 'daño crítico', esquiva: 'esquiva', potencia: 'potencia', radio: 'radio del farol', consumo: 'gasto del farol', costeLuz: 'coste de los talentos',
  costeGolpe: 'coste del golpe', recarga: 'tiempo de recarga', cura: 'curación recibida', sigilo: 'sigilo', botin: 'calidad del botín', perlas: 'perlas obtenidas',
  espinas: 'espinas', resElemental: 'resistencia elemental', danoSuperficies: 'daño del terreno', aliados: 'fuerza de los aliados',
};
const TIPO: Record<TipoDano, string> = { fisico: 'físico', fuego: 'de fuego', rayo: 'de rayo', frio: 'de frío', veneno: 'de veneno', sombra: 'de sombra', luz: 'de luz' };
export const NOMBRE_DANO: Record<TipoDano, string> = { fisico: 'físico', fuego: 'fuego', rayo: 'rayo', frio: 'frío', veneno: 'veneno', sombra: 'sombra', luz: 'luz' };
const SUPERFICIE: Record<NombreSuperficie, string> = {
  fuego: 'fuego (daña y prende)', aceite: 'aceite (arde con cualquier llama)', resplandor: 'resplandor (ilumina sin gastar)',
  tinta: 'tinta (tapa la vista)', esporas: 'esporas (envenenan)', sal: 'sal (daña a los enemigos que la pisan)',
};

/** Una estadística modificada, como frase corta. */
export function textoMod(s: Stat, v: number): string {
  const masMenos = v < 0 ? 'menos' : 'más';
  const a = Math.abs(v);
  switch (s) {
    case 'vidaMax': return `${signo(v)} de vida máxima`;
    case 'luzMax': return `${signo(v)} de luz máxima`;
    case 'ataque': return `${signo(v)} de ataque`;
    case 'armadura': return `${signo(v)} de armadura`;
    case 'alcance': return `${signo(v)} de alcance del golpe`;
    case 'critico': return `${signo(v)} % de probabilidad de crítico`;
    case 'danoCritico': return `${signo(v)} % de daño crítico`;
    case 'esquiva': return `${signo(v)} % de esquiva`;
    case 'potencia': return `${signo(v)} % de daño con talentos y consumibles`;
    case 'radio': return `${signo(v)} al radio del farol`;
    case 'consumo': return `el farol gasta un ${pct(a)} ${masMenos}`;
    case 'costeLuz': return `los talentos cuestan un ${pct(a)} ${masMenos}`;
    case 'costeGolpe': return `cada golpe básico cuesta ${num(a)} de luz ${masMenos}`;
    case 'recarga': return `los talentos tardan ${turnos(a)} ${masMenos} en recargarse`;
    case 'cura': return `${signo(v)} % de curación recibida`;
    case 'sigilo': return v < 0 ? `los enemigos te detectan desde ${casillas(a)} más lejos` : `los enemigos te detectan desde ${casillas(a)} más cerca`;
    case 'botin': return `${signo(v)} % de calidad del botín`;
    case 'perlas': return `${signo(v)} % de perlas`;
    case 'espinas': return `devuelves ${num(v)} de daño a quien te golpea de cerca`;
    case 'resElemental': return v < 0 ? `recibes un ${pct(a)} más de daño no físico` : `recibes un ${pct(a)} menos de daño no físico`;
    case 'danoSuperficies': return `el terreno y las superficies te hacen un ${pct(a)} ${masMenos} de daño`;
    case 'aliados': return `${signo(v)} % de vida y daño de tus aliados`;
    default: return nunca(s);
  }
}
export function describeMods(m: Mods): string {
  return lista((Object.entries(m) as [Stat, number][]).filter(([, v]) => v !== 0).map(([k, v]) => textoMod(k, v)));
}

/** Cláusula en indicativo: vale tras «si» y tras «mientras». */
export function textoCondicion(c: Condicion): string {
  switch (c) {
    case 'oscuro': return 'estás a oscuras';
    case 'iluminado': return 'te alcanza la luz';
    case 'plena': return 'llevas el farol pleno';
    case 'vidaBaja': return 'tienes menos del 35 % de la vida';
    case 'vidaAlta': return 'tienes más del 80 % de la vida';
    case 'luzBaja': return 'tienes menos del 25 % de la luz';
    case 'luzAlta': return 'tienes más del 75 % de la luz';
    case 'enAgua': return 'estás en el agua';
    case 'rodeado': return 'tienes dos o más enemigos pegados';
    case 'sinPegados': return 'no tienes enemigos pegados';
    case 'quieto': return 'llevas al menos un turno sin moverte';
    case 'acabaDeMoverse': return 'acabas de moverte';
    case 'escudado': return 'tienes escudo';
    case 'conAliado': return 'tienes algún aliado vivo';
    case 'objQuemado': return 'el objetivo está ardiendo';
    case 'objMojado': return 'el objetivo está mojado';
    case 'objEnvenenado': return 'el objetivo está envenenado';
    case 'objControlado': return 'el objetivo está aturdido, sujeto, lento, cegado o asustado';
    case 'objMarcado': return 'el objetivo está marcado';
    case 'objHerido': return 'al objetivo le queda menos del 40 % de la vida';
    case 'objIleso': return 'el objetivo conserva toda la vida';
    case 'objDesprevenido': return 'el objetivo no te ha descubierto';
    case 'objLejos': return 'el objetivo está a 3 casillas o más';
    case 'objJefe': return 'el objetivo es un jefe';
    case 'objIluminado': return 'el objetivo está iluminado';
    default: return nunca(c);
  }
}

function textoMomento(m: Momento): [cuando: string, plural: string] {
  switch (m) {
    case 'golpear': return ['Al dar un golpe básico', 'golpes básicos'];
    case 'critico': return ['Al dar un golpe crítico', 'golpes críticos'];
    case 'matar': return ['Al acabar con un enemigo', 'enemigos abatidos'];
    case 'recibir': return ['Cuando un golpe te quita vida', 'golpes que te quitan vida'];
    case 'esquivar': return ['Al esquivar', 'esquivas'];
    case 'turno': return ['Cada turno', 'turnos'];
    case 'bajar': return ['Al llegar a una planta', 'plantas'];
    case 'habilidad': return ['Al usar un talento', 'talentos usados'];
    case 'cauterizar': return ['Al cauterizar', 'veces que cauterizas'];
    case 'mover': return ['Al moverte', 'pasos'];
    case 'cofre': return ['Al abrir un cofre', 'cofres abiertos'];
    case 'fanal': return ['Al encender un fanal', 'fanales encendidos'];
    case 'consumir': return ['Al usar un consumible', 'consumibles usados'];
    case 'morir': return ['Cuando vas a morir', 'muertes evitadas'];
    case 'encender': return ['Al poner el farol pleno', 'veces que pones el farol pleno'];
    default: return nunca(m);
  }
}

// ───────────────────────── Efectos ─────────────────────────

/** Quién describe el efecto cambia a quién se refiere «tú». */
type Voz = 'habilidad' | 'gatillo' | 'enemigo';

function aQuien(a: Destino | undefined, voz: Voz): string {
  if (voz === 'enemigo') {
    switch (a) {
      case 'yo': return ' a sí mismo';
      case 'adyacentes': return ' a quien tenga pegado';
      case 'visibles': return ' a todos los que tenga a la vista';
      case 'azar': return ' a un rival cercano al azar';
      default: return '';
    }
  }
  switch (a) {
    case 'yo': return ' a ti';
    case 'adyacentes': return ' a los enemigos pegados a ti';
    case 'visibles': return ' a los enemigos a la vista';
    case 'azar': return ' a un enemigo cercano que ya te haya visto, al azar';
    default: return voz === 'gatillo' ? ' a ese enemigo' : '';
  }
}

function potencia(e: Estado, pot: number): string {
  switch (e) {
    case 'quemado':
    case 'veneno': return ` de ${pot} de daño por turno`;
    case 'sangrado': return ` de ${pot} de daño por paso`;
    case 'marcado': return ` (${pct(pot)} más de daño recibido)`;
    case 'furia': return ` (${signo(pot)} de ataque)`;
    case 'coraza': return ` (${signo(pot)} de armadura)`;
    case 'regenera': return ` de ${pot} de vida por turno`;
    default: return '';
  }
}

/** Traduce a cifra el daño de un efecto con lo que se lleva puesto. */
export type CifraDano = (e: EfectoDano) => number;
/** Lo que te pones al actuar empieza a gastarse en ese mismo turno. */
const conEste = (n: number): string => (n === 1 ? 'este turno' : `${turnos(n)}, contando este`);
/** Vida y ataque con los que llega un aliado. */
export type CifraAliado = (id: string) => { vida: number; ataque: number };
type EfectoDano = Extract<Efecto, { t: 'dano' }>;

function cantidadDano(e: EfectoDano, voz: Voz): string {
  const partes: string[] = [];
  if (e.base) partes.push(num(e.base));
  if (e.esc) partes.push(`el ${pct(e.esc * 100)} de ${voz === 'enemigo' ? 'su' : 'tu'} ataque`);
  return partes.join(' más ') || '0';
}

/** Un efecto como frase sin punto final y en minúscula. */
export function textoEfecto(e: Efecto, voz: Voz = 'habilidad', cifra?: CifraDano, aliado?: CifraAliado): string {
  const enemigo = voz === 'enemigo';
  const si = 'si' in e && e.si ? `, si ${textoCondicion(e.si)}` : '';
  switch (e.t) {
    case 'dano': {
      const extra = [e.perfora ? 'ignora la armadura' : '', e.robo ? (enemigo ? `se cura el ${pct(e.robo)} del daño` : `recuperas como vida el ${pct(e.robo)} del daño`) : ''].filter(Boolean);
      return `hace daño ${TIPO[e.tipo ?? 'fisico']}${aQuien(e.a, voz)}: ${cifra ? cifra(e) : cantidadDano(e, voz)}${cifra && e.esc ? ` (${cantidadDano(e, voz)})` : ''}${extra.length ? `, ${lista(extra)}` : ''}${si}`;
    }
    case 'estado': {
      const prob = e.prob !== undefined ? `con un ${pct(e.prob * 100)} de probabilidad, ` : '';
      const que = `${NOMBRE_ESTADO[e.e]}${potencia(e.e, e.pot ?? 0)} durante ${e.a === 'yo' && voz === 'habilidad' ? conEste(e.turnos) : turnos(e.turnos)}`;
      if (e.a === 'yo') return `${prob}${enemigo ? 'gana' : MALO_PROPIO.has(e.e) ? 'sufres' : 'ganas'} ${que}${si}`;
      return `${prob}aplica ${que}${aQuien(e.a, voz)}${si}`;
    }
    case 'quita': {
      const que = e.e === 'malos' ? 'todos los estados negativos' : `cualquier ${NOMBRE_ESTADO[e.e]}`;
      return e.a === 'yo' ? (enemigo ? `se libra de ${que}` : `te libras de ${que}`) : `quita ${que}${aQuien(e.a, voz)}`;
    }
    case 'cura': return (enemigo ? `cura ${num(e.n)} de vida` : e.a && e.a !== 'yo' ? `cura ${num(e.n)} de vida ${amigos(e.a)}` : `recuperas ${num(e.n)} de vida`) + si;
    case 'escudo': return (enemigo ? `da ${num(e.n)} de escudo` : e.a && e.a !== 'yo' ? `da ${num(e.n)} de escudo ${amigos(e.a)}` : `ganas ${num(e.n)} de escudo${e.tope ? `, hasta un máximo de ${num(e.tope)}` : ''}`) + si;
    case 'luz': return (e.n < 0 ? `pierdes ${num(-e.n)} de luz` : `recuperas ${num(e.n)} de luz`) + si;
    case 'apagaLuz': return `te quita ${num(e.n)} de luz`;
    case 'perlas': return e.n < 0 ? `pierdes ${pl(-e.n, 'perla', 'perlas')}` : `ganas ${pl(e.n, 'perla', 'perlas')}`;
    case 'empuja': return `empuja ${casillas(e.n)}${aQuien(e.a, voz)}; chocar hace daño`;
    case 'atrae': return `atrae hasta ${casillas(e.n)}${aQuien(e.a, voz)}`;
    case 'teleporta': return enemigo ? 'salta a esa casilla' : 'saltas a la casilla elegida';
    case 'embiste': return enemigo ? 'se lanza en línea recta hasta quedar pegado' : 'te lanzas en línea recta hasta quedar junto al objetivo';
    case 'retrocede': return enemigo ? `retrocede ${casillas(e.n)}` : `retrocedes ${casillas(e.n)}`;
    case 'intercambia': return enemigo ? 'cambia su sitio por el tuyo' : 'cambias tu sitio por el del objetivo';
    case 'superficie': {
      const donde = e.en === 'yo' ? (enemigo ? ' a su alrededor' : ' donde estás') : voz === 'gatillo' ? ' en esa casilla' : '';
      return `deja ${SUPERFICIE[e.s]}${donde}${e.radio ? `, con radio ${e.radio},` : ''} durante ${turnos(e.turnos)}`;
    }
    case 'invoca': {
      const d = defSer(e.id);
      const ya = aliado?.(e.id);
      const quien = e.n === 1 ? conIndefinido(d.nombre) : `${d.nombre} ×${e.n}`;
      return `${enemigo ? 'llama' : 'llamas'} a ${quien}${e.turnos !== undefined && e.turnos > 0 ? ` durante ${turnos(e.turnos)}` : ''}${enemigo ? '' : ya ? ` (${ya.vida} de vida y ${ya.ataque} de ataque)` : ` (${d.vida} de vida y ${d.dano} de ataque en la primera planta; crece al bajar)`}`;
    }
    case 'recarga': return `tus talentos en recarga avanzan ${turnos(e.n)}`;
    case 'mejoraGolpe': return `tu próximo golpe básico hace un ${pct(e.pct)} más de daño`;
    case 'revela': return 'descubres el mapa de la planta';
    case 'duerme': return `los enemigos a ${casillas(e.radio)} o menos, salvo los jefes, se duermen`;
    case 'turnoExtra': return voz === 'gatillo' ? 'esa acción no gasta turno' : 'no gasta turno';
    default: return nunca(e);
  }
}
const MALO_PROPIO: ReadonlySet<Estado> = new Set(['quemado', 'veneno', 'sangrado', 'mojado', 'aturdido', 'raices', 'lento', 'cegado', 'marcado', 'debil', 'fragil', 'miedo']);
const amigos = (a: Destino): string => (a === 'adyacentes' ? 'a los aliados pegados' : a === 'azar' ? 'a un aliado al azar' : 'a tus aliados');

const frase = (e: Efecto, voz: Voz, cifra?: CifraDano, aliado?: CifraAliado): string => `${mayus(textoEfecto(e, voz, cifra, aliado))}.`;

function textoForma(f: Forma, alcance: number, radio: number): string {
  switch (f) {
    case 'yo': return 'Sobre ti.';
    case 'ser': return alcance === 1 ? 'Apunta a un enemigo pegado.' : `Apunta a un enemigo a ${casillas(alcance)} o menos.`;
    case 'casilla': return `Apunta a una casilla libre a ${casillas(alcance)} o menos.`;
    case 'linea': return `Línea recta de ${casillas(alcance)}.`;
    case 'cono': return `Cono de ${casillas(alcance)} de fondo.`;
    case 'area': return `Zona de radio ${radio}, a ${casillas(alcance)} o menos.`;
    case 'nova': return radio === 1 ? 'Alcanza las casillas contiguas a ti.' : `Alcanza todo a ${casillas(radio)} o menos de ti.`;
    default: return nunca(f);
  }
}

/** Momentos que ocurren mientras actúas: lo que te ponen gasta ya ese turno. */
const EN_TU_ACCION: ReadonlySet<Momento> = new Set(['golpear', 'critico', 'matar', 'habilidad', 'cauterizar', 'mover', 'cofre', 'fanal', 'consumir', 'encender']);
export function textoGatillo(g: Gatillo): string {
  const [cuando, plural] = textoMomento(g.cuando);
  const cabeza = [
    g.cada && g.cada > 1 ? `Cada ${g.cada} ${plural}` : cuando,
    g.si ? `si ${textoCondicion(g.si)}` : '',
    g.prob !== undefined ? `con un ${pct(g.prob * 100)} de probabilidad` : '',
  ].filter(Boolean).join(', ');
  const limites = [
    g.porPlanta !== undefined ? `${pl(g.porPlanta, 'vez', 'veces')} por planta como máximo` : '',
    g.usos !== undefined ? (g.usos === 1 ? 'una sola vez por partida' : `${g.usos} veces por partida`) : '',
  ].filter(Boolean);
  return `${cabeza}: ${g.efectos.map((e) => textoEfecto(e, e.t === 'estado' && e.a === 'yo' && EN_TU_ACCION.has(g.cuando) ? 'habilidad' : 'gatillo')).join('; ')}${limites.length ? ` (${lista(limites)})` : ''}.`;
}
const textoModsSi = (m: ModsSi): string => `${m.si === 'acabaDeMoverse' ? 'Si' : 'Mientras'} ${textoCondicion(m.si)}: ${describeMods(m.mods)}.`;

function pasivos(x: { mods?: Mods; modsSi?: ModsSi[]; gatillos?: Gatillo[] }): string[] {
  const l: string[] = [];
  if (x.mods) l.push(`${mayus(describeMods(x.mods))}.`);
  if (x.modsSi) l.push(...x.modsSi.map(textoModsSi));
  if (x.gatillos) l.push(...x.gatillos.map(textoGatillo));
  return l;
}

// ───────────────────────── Fichas ─────────────────────────

/** Frases cortas con las reglas exactas, sin el texto de ambiente. `real`: coste, recarga y daño ya con el equipo. */
export function describeHabilidad(id: string, nivel = 1, real?: { luz: number; recarga: number; dano?: CifraDano; aliado?: CifraAliado }): string[] {
  const h = { ...habilidadNivel(id, nivel), ...(real ? { luz: real.luz, recarga: real.recarga } : {}) };
  if (h.tipo === 'pasiva') return ['Pasivo.', ...pasivos(h)];
  const coste = h.luz ? `Cuesta ${h.luz} de luz` : 'No cuesta luz';
  const l = [`${coste}${h.recarga ? ` y tarda ${turnos(h.recarga)} en recargarse` : ''}.`];
  if (h.porPlanta) l.push(h.porPlanta === 1 ? 'Una vez por planta.' : `Hasta ${num(h.porPlanta)} veces por planta.`);
  if (h.forma && h.forma !== 'yo') l.push(textoForma(h.forma, h.alcance ?? 1, h.radio ?? 1));
  l.push(...(h.efectos ?? []).map((e) => frase(e, 'habilidad', real?.dano, real?.aliado)), ...pasivos(h));
  return l;
}

export function describeObjeto(id: string, cifra?: CifraDano, aliado?: CifraAliado): string[] {
  const o = objeto(id);
  const l: string[] = [];
  if (o.tipoGolpe) l.push(`Tu golpe básico hace daño ${TIPO[o.tipoGolpe]}.`);
  if (o.barrido === 'cruz') l.push('El golpe alcanza también a los enemigos contiguos al objetivo.');
  if (o.barrido === 'linea') l.push('El golpe alcanza a todos los enemigos de la línea.');
  if (o.alGolpe) l.push(...o.alGolpe.map((e) => `Cada golpe básico: ${textoEfecto(e)}.`));
  if (o.forma && o.forma !== 'yo') l.push(textoForma(o.forma, o.alcance ?? 1, o.radio ?? 1));
  if (o.efectos) l.push(...o.efectos.map((e) => frase(e, 'habilidad', cifra, aliado)));
  l.push(...pasivos(o));
  if (o.hueco === 'consumible') l.push('Un solo uso.');
  return l;
}

/** ¿Se usa sin gastar el turno? */
export const esGratis = (x: { efectos?: Efecto[] }): boolean => (x.efectos ?? []).some((e) => e.t === 'turnoExtra');

export const describePacto = (id: string): string[] => [...pasivos(pacto(id)), 'Dura hasta el final de la partida.'];

export interface LineaComparada {
  texto: string;
  cambia: boolean;
}
/** Junta dos versiones de una ficha: «Ganas 9 → 12 de escudo». */
export function comparaLineas(antes: readonly string[], despues: readonly string[]): LineaComparada[] {
  return despues.map((d, i) => {
    if (antes.includes(d)) return { texto: d, cambia: false };
    const x = antes.length === despues.length ? antes[i]!.split(' ') : [];
    const y = d.split(' ');
    if (x.length !== y.length) return { texto: d, cambia: true };
    const texto = y.map((p, k) => (p === x[k] ? p : `${x[k]!.replace(/[.,;:)]+$/, '')} → ${p.replace(/^\(/, '')}`)).join(' ');
    return { texto, cambia: true };
  });
}

/** Efectos que acompañan al daño de un golpe enemigo. */
function secundarios(h: HabEnemigo): string {
  const l = h.efectos.filter((e) => e.t !== 'dano').map((e) => textoEfecto(e, 'enemigo'));
  return l.length ? ` También ${l.join('; ')}.` : '';
}
const cuandoCae = (n: number): string => (n <= 1 ? 'próximo turno' : `dentro de ${turnos(n)}`);

/** Turnos que faltan de verdad para que haga lo anunciado: quien va lento solo actúa uno de cada dos. */
export function turnosHasta(j: Juego, s: Ser): number {
  let quedan = Math.max(1, s.intencion.en);
  const lento = s.estados.find((e) => e.e === 'lento');
  const dura = lento ? lento.turnos + (lento.nuevo ? 1 : 0) : 0;
  for (let k = 1; ; k++) if (!(k <= dura && (j.g.turno + k + s.id) % 2 === 0) && --quedan === 0) return k;
}
/** Hasta dónde llega un golpe que te sigue. */
function siSigues(h: HabEnemigo): string {
  const r = h.radio ?? 1;
  switch (h.forma) {
    case 'linea': return ` si sigues en línea recta, a ${casillas(h.alcance)} o menos`;
    case 'cono': return ` si sigues dentro de su cono, de ${casillas(h.alcance)} de fondo`;
    case 'nova': return r === 1 ? ' si sigues a su lado' : ` si sigues a ${casillas(r)} o menos`;
    default: {
      const n = h.alcance + (h.forma === 'area' ? r : 0);
      return n === 1 ? ' si sigues a su lado' : ` si sigues a la vista, a ${casillas(n)} o menos`;
    }
  }
}

/** Quien aún no te ha descubierto: duerme, acecha quieto o ronda. */
export function textoAlerta(s: Pick<Ser, 'def' | 'alerta'>): string {
  if (s.alerta === 0) return 'Duerme: aún no sabe que estás aquí.';
  return QUIETOS.has(defSer(s.def).conducta) ? 'Acecha sin moverse: aún no te ha descubierto.' : 'Patrulla: aún no te ha descubierto.';
}
const QUIETOS: ReadonlySet<Conducta> = new Set(['emboscada', 'estatico']);

/** Qué va a hacer un ser que se ve bien, con su daño real. */
export function describeIntencion(j: Juego, s: Ser): string {
  if (j.ve(s) < 2) return 'Está a oscuras: no se distingue qué prepara.';
  const def = defSer(s.def);
  const i = s.intencion;
  if (s.bando === 'enemigo' && s.alerta < 2) return textoAlerta(s);
  if (j.tiene(s, 'aturdido')) return 'Perderá el turno por el aturdimiento.';
  if (i.tipo === 'nada') return 'No prepara nada.';
  if (i.tipo === 'mover') {
    if (j.tiene(s, 'miedo') || (def.conducta === 'cobarde' && s.vida < s.vidaMax * 0.4)) return 'Va a huir.';
    if (s.bando === 'aliado') return 'Te acompaña.';
    return j.tiene(s, 'raices') ? 'Quiere moverse, pero algo lo sujeta.' : 'Va a moverse.';
  }
  const h = j.habsDe(s)[i.hab];
  if (!h) return 'No prepara nada.';
  const cuando = cuandoCae(turnosHasta(j, s));
  if (h.uso === 'propia') return `«${h.nombre}», ${cuando}: ${h.efectos.map((e) => textoEfecto(e, 'enemigo')).join('; ')}.`;
  const otro = i.objetivo >= 0 ? j.ser(i.objetivo) : undefined;
  if (h.uso === 'ayudar') return `«${h.nombre}» para ${otro ? conArticulo(defSer(otro.def).nombre) : 'un compañero'}, ${cuando}: ${h.efectos.map((e) => textoEfecto(e, 'enemigo')).join('; ')}.`;
  if (s.bando === 'aliado') return `Va a usar «${h.nombre}»${otro ? ` contra ${conArticulo(defSer(otro.def).nombre)}` : ''}.`;
  const n = j.danoIntencion(s);
  const dano = n > 0 ? `${n} de daño` : 'sin daño';
  if (h.modo === 'fijado') return `«${h.nombre}», ${cuando}: ${dano} en ${casillas(i.casillas.length)}.${secundarios(h)} No te sigue: sal de la zona marcada.`;
  const donde = otro ? ` contra ${conArticulo(defSer(otro.def).nombre)}` : siSigues(h);
  return `«${h.nombre}», ${cuando}: ${dano}${donde}.${secundarios(h)}`;
}

function textoConducta(c: Conducta): string {
  switch (c) {
    case 'cuerpo': return 'Va directo a por ti.';
    case 'distancia': return 'Guarda la distancia y busca línea de tiro.';
    case 'emboscada': return 'Espera inmóvil hasta que te acercas a 3 casillas.';
    case 'apoyo': return 'Se queda detrás y ayuda a los suyos.';
    case 'cobarde': return 'Huye cuando le queda menos del 40 % de la vida.';
    case 'erratico': return 'La mitad de sus pasos son al azar.';
    case 'estatico': return 'No se mueve del sitio.';
    default: return nunca(c);
  }
}
/** Para nombrarlo de pasada: «de élite (rápido)». */
export const NOMBRE_RASGO_ENEMIGO: Record<RasgoEnemigo, string> = {
  vuela: 'vuela', nada: 'nada', temeLuz: 'teme la luz', buscaLuz: 'busca la luz', comeLuz: 'come luz', rapido: 'rápido', pesado: 'pesado',
  espinoso: 'espinoso', explota: 'explota al morir', divide: 'se divide', regenera: 'se regenera', acorazado: 'acorazado', velado: 'velado',
};
export function textoRasgo(r: RasgoEnemigo): string {
  switch (r) {
    case 'vuela': return 'Vuela: ignora el agua, las simas, el coral y las superficies.';
    case 'nada': return 'Nada: en el agua es más rápido y se cura.';
    case 'temeLuz': return 'Teme la luz: no entra por voluntad propia en lo que ilumina el farol pleno.';
    case 'buscaLuz': return 'Busca la luz: detecta el farol encendido al doble de distancia.';
    case 'comeLuz': return 'Come luz: apaga fanales, te quita luz al herirte y se cura si te hiere a oscuras.';
    case 'rapido': return 'Rápido: da dos pasos por turno.';
    case 'pesado': return 'Pesado: no se le puede empujar y se resiste a que lo aturdan.';
    case 'espinoso': return 'Espinoso: te hiere si lo golpeas de cerca.';
    case 'explota': return 'Explota al morir y daña todo lo contiguo.';
    case 'divide': return 'Al morir deja dos crías.';
    case 'regenera': return 'Recupera vida cada turno, salvo que arda.';
    case 'acorazado': return 'Acorazado: recibe un 40 % menos de daño si no se movió en su último turno.';
    case 'velado': return 'Velado: es invisible fuera de la luz.';
    default: return nunca(r);
  }
}
function textoHabEnemigo(h: HabEnemigo, cifra?: (h: HabEnemigo, e: EfectoDano) => number, sinCuenta = false): string {
  const donde = h.uso === 'propia' ? 'sobre sí mismo' : h.uso === 'ayudar' ? `sobre un compañero a ${casillas(h.alcance)} o menos` : minus(textoForma(h.forma, h.alcance, h.radio ?? 1)).replace(/\.$/, '').replace('apunta a un enemigo pegado', 'cuerpo a cuerpo').replace('apunta a un enemigo a', 'a').replace('apunta a una casilla libre a', 'a').replace('contiguas a ti', 'contiguas').replace(' o menos de ti', ' o menos');
  const esquiva = (h.uso ?? 'atacar') !== 'atacar' ? '' : h.modo === 'fijado' ? '; se esquiva saliendo de las casillas marcadas' : '';
  const aviso = h.carga === 2 ? '; avisa con dos turnos' : '';
  return `${h.nombre} (${donde}${esquiva}${aviso}): ${h.efectos.map((e) => textoEfecto(e, 'enemigo', cifra && ((x) => cifra(h, x)))).join('; ')}.`.replace(sinCuenta ? / \([^()]*de su ataque\)/g : /$^/, '');
}

/** Conducta, rasgos, resistencias y ataques de un enemigo. */
export const describeEnemigo = (id: string): string[] => [...describeCaracter(id), ...describeAtaques(id)];
/** Cómo pelea quien está de tu lado, en cifras, y qué pasa con él al bajar. */
export function describeAliado(j: Juego, s: Ser): string[] {
  const d = defSer(s.def);
  const ataque = Math.max(1, s.ataque + j.pot(s, 'furia'));
  const cifra = (_: HabEnemigo, e: EfectoDano) => Math.max(1, Math.round(((e.base ?? 0) + (e.esc ?? 0) * ataque) * (j.tiene(s, 'debil') ? 0.7 : 1)));
  const fiel = clase(j.jug.clase as Clase).aliado === s.def && s.turnos === -1;
  return [
    textoConductaAliado(d.conducta),
    ...d.habilidades.map((h) => textoHabEnemigo(h, cifra, true)),
    ...(d.rasgos ?? []).map(textoRasgo),
    ...describeResistencias(s.def),
    fiel ? 'Baja contigo. Si cae, vuelve con toda su vida en la planta siguiente.' : s.turnos > 0 ? 'No baja contigo a la planta siguiente.' : 'Baja contigo mientras siga en pie.',
  ];
}
function textoConductaAliado(c: Conducta): string {
  switch (c) {
    case 'cuerpo': return 'Te sigue y golpea al enemigo que tenga más cerca.';
    case 'distancia': return 'Te sigue y dispara desde lejos.';
    case 'apoyo': return 'Se queda detrás y te ayuda.';
    case 'estatico': return 'No se mueve del sitio y ataca a quien se acerca.';
    default: return 'Lucha a tu lado.';
  }
}
/** Cómo se comporta y qué resiste. Una cría no vuelve a dividirse. */
export function describeCaracter(id: string, cria = false): string[] {
  const d = defSer(id);
  return [textoConducta(d.conducta), ...(d.rasgos ?? []).filter((r) => !cria || r !== 'divide').map(textoRasgo), ...describeResistencias(id)];
}
function describeResistencias(id: string): string[] {
  const d = defSer(id);
  const l: string[] = [];
  const r = Object.entries(d.resiste ?? {}) as [TipoDano, number][];
  const inmune = r.filter(([, v]) => v >= 100).map(([k]) => NOMBRE_DANO[k]);
  const fuerte = r.filter(([, v]) => v > 0 && v < 100).map(([k, v]) => `${NOMBRE_DANO[k]} (${pct(v)} menos)`);
  const debil = r.filter(([, v]) => v < 0).map(([k, v]) => `${NOMBRE_DANO[k]} (${pct(-v)} más)`);
  if (inmune.length) l.push(`Casi inmune a: ${lista(inmune)}.`);
  if (fuerte.length) l.push(`Resiste: ${lista(fuerte)}.`);
  if (debil.length) l.push(`Débil ante: ${lista(debil)}.`);
  return l;
}
/** Sus ataques, uno por línea; `cifra` da el daño real contra ti. */
export function describeAtaques(id: string, cifra?: (h: HabEnemigo, e: EfectoDano) => number): string[] {
  const d = defSer(id);
  const uno = (h: HabEnemigo) => textoHabEnemigo(h, cifra);
  const l = d.habilidades.map(uno);
  if (esJefe(d)) for (const f of d.fases) l.push(`Por debajo del ${pct(f.hasta * 100)} de vida, ${f.nombre}: ${f.habilidades.map(uno).join(' ')}`);
  return l;
}

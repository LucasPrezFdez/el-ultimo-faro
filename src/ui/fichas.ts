// Fragmentos visuales reutilizados: fichas de objeto, talento y enemigo.
import { clase, defSer, esJefe, habilidad, objeto, pacto } from '../datos/catalogo.ts';
import { comparaLineas, describeAliado, describeAtaques, describeCaracter, textoRasgo, describeHabilidad, describeIntencion, describeObjeto, describePacto, esGratis, type CifraAliado, type CifraDano } from '../datos/textos.ts';
import { habilidadNivel, Juego } from '../nucleo/motor.ts';
import type { Clase, Habilidad, Hueco, Opcion, Rareza, Ser } from '../nucleo/tipos.ts';
import { dibujo, h, mete } from './dom.ts';
import { esCria, ESTADOS, type FichaCasilla } from './narrador.ts';
import type { Cifras } from './prevision.ts';
import { pintaClase, pintaIcono, pintaSer } from './sprites/indice.ts';
import { plural } from './texto.ts';

const RAREZA: Record<Rareza, [string, string]> = { comun: ['común', 'común'], raro: ['raro', 'rara'], epico: ['épico', 'épica'], abisal: ['abisal', 'abisal'] };
/** «Reliquia, rara»: la rareza concuerda con el tipo. */
export const tipoObjeto = (o: { hueco: Hueco; rareza: Rareza }): string => `${NOMBRE_HUECO[o.hueco]}, ${RAREZA[o.rareza][o.hueco === 'arma' || o.hueco === 'reliquia' ? 1 : 0]}`;
const enTurnos = (x: Parameters<typeof esGratis>[0]): string => (esGratis(x) ? 'gratis' : '1 turno');
export const NOMBRE_HUECO: Record<Hueco, string> = { arma: 'Arma', abrigo: 'Abrigo', farol: 'Farol', reliquia: 'Reliquia', consumible: 'Consumible' };
export const COLOR_RAREZA: Record<Rareza, string> = { comun: '#cfc6b0', raro: '#7cc0d8', epico: '#f0b84a', abisal: '#c79bf0' };
const minus = (t: string): string => t.charAt(0).toLowerCase() + t.slice(1);
const COLOR_TALENTO = '#f3d9a0';

export const iconoObjeto = (id: string, tam = 32) => dibujo(tam, (c, t) => pintaIcono(c, objeto(id).icono, t, COLOR_RAREZA[objeto(id).rareza]));
export const iconoHabilidad = (id: string, tam = 32) => dibujo(tam, (c, t) => pintaIcono(c, habilidad(id).icono, t, COLOR_TALENTO));
export const retratoSer = (id: string, tam = 56, silueta?: string) =>
  dibujo(tam, (c, t) => pintaSer(c, defSer(id).aspecto, t, { jefe: esJefe(defSer(id)), ...(silueta ? { silueta } : {}) }));
export const retratoClase = (id: Clase, tam = 96) => dibujo(tam, (c, t) => pintaClase(c, id, t, { farol: 2 }), 'retrato');

// El tipo ya figura en la cabecera de cada ficha.
const sinTipo = (l: readonly string[]) => l.filter((x) => !/^(Pasivo|Un solo uso)\.$/.test(x));
const reglas = (l: readonly string[]) => sinTipo(l).map((x) => h('li', { texto: x }));

export function fichaHabilidad(id: string, nivel: number, extra?: string, real?: Cifras): HTMLElement {
  const d = habilidadNivel(id, nivel);
  const b = habilidad(id);
  return h(
    'article',
    { clase: 'ficha-cosa' },
    h('div', { clase: 'ficha-titulo' }, iconoHabilidad(id, 36), h('div', {}, h('h3', { texto: b.nombre }), h('p', { clase: 'ficha-tipo', texto: `Talento ${d.tipo === 'activa' ? 'activo' : 'pasivo'}, nivel ${nivel}${d.tipo === 'activa' ? ` · ${enTurnos(d)}` : ''}` }))),
    h('ul', { clase: 'reglas' }, ...reglas(describeHabilidad(id, nivel, real))),
    extra ? h('p', { clase: 'ficha-extra', texto: extra }) : null,
    b.sabor ? h('p', { clase: 'sabor', texto: b.sabor }) : null,
  );
}
export function fichaObjeto(id: string, cifra?: CifraDano, aliado?: CifraAliado): HTMLElement {
  const o = objeto(id);
  return h(
    'article',
    { clase: `ficha-cosa rareza-${o.rareza}` },
    h('div', { clase: 'ficha-titulo' }, iconoObjeto(id, 36), h('div', {}, h('h3', { texto: o.nombre }), h('p', { clase: 'ficha-tipo', texto: `${tipoObjeto(o)}${o.hueco === 'consumible' ? ` · ${enTurnos(o)}` : ''}` }))),
    h('ul', { clase: 'reglas' }, ...reglas(describeObjeto(id, cifra, aliado))),
    o.sabor ? h('p', { clase: 'sabor', texto: o.sabor }) : null,
  );
}
export function fichaPacto(id: string): HTMLElement {
  const p = pacto(id);
  return h('article', { clase: 'ficha-cosa' }, h('h3', { texto: p.nombre }), h('ul', { clase: 'reglas' }, ...reglas(describePacto(id))), h('p', { clase: 'sabor', texto: p.sabor }));
}
export function barraVida(vida: number, max: number, clase = 'barra-enemigo'): HTMLElement {
  const b = h('div', { clase, 'aria-hidden': 'true' }, h('i'));
  (b.firstElementChild as HTMLElement).style.width = `${Math.max(0, Math.min(100, (vida / max) * 100))}%`;
  return b;
}
export function estadosEl(l: readonly { e: Ser['estados'][number]['e']; turnos: number; pot: number }[]): HTMLElement | null {
  if (!l.length) return null;
  return h('ul', { clase: 'estados', 'aria-label': 'Estados' }, ...l.map((e) => h('li', { clase: `estado estado-${e.e}`, title: ESTADOS[e.e].texto(e.pot) }, `${ESTADOS[e.e].nombre} `, h('b', { texto: String(e.turnos) }))));
}
/** La ficha se rehace a cada turno: recuerda si estaba desplegada. */
let ataquesAbiertos = false;
/** Ficha de lo que hay en una casilla. */
export function fichaDeCasilla(j: Juego, f: FichaCasilla): HTMLElement {
  const el = h('article', { clase: 'ficha-cosa' });
  const s = f.ser;
  if (!s) {
    mete(el, h('h3', { texto: f.titulo }), f.lineas.length ? h('ul', { clase: 'reglas' }, ...reglas(f.lineas)) : null);
    return el;
  }
  if (!f.legible) {
    mete(el, h('div', { clase: 'ficha-titulo' }, retratoSer(s.def, 48, '#33505a'), h('h3', { texto: f.titulo })), h('p', { texto: f.lineas[0] ?? '' }));
    return el;
  }
  const d = defSer(s.def);
  const enemigo = s.bando === 'enemigo';
  // Contra ti y en cifras.
  const ataques = enemigo ? describeAtaques(s.def, (hab, e) => j.danoHab(s, { ...hab, efectos: [e] })) : [];
  const aguanta = enemigo ? (j.jug.cont[`aguante:${s.id}`] ?? 0) - j.g.turno : 0;
  mete(
    el,
    h('div', { clase: 'ficha-titulo' }, retratoSer(s.def, 56), h('div', {}, h('h3', { texto: f.titulo }), h('p', { clase: 'ficha-tipo', texto: `Vida ${s.vida} de ${s.vidaMax}${s.armadura ? ` · armadura ${s.armadura}` : ''}${s.escudo ? ` · escudo ${s.escudo}` : ''}` }), barraVida(s.vida, s.vidaMax))),
    esJefe(d) ? h('p', { clase: 'sabor ficha-consejo', texto: d.sabor }) : null,
    enemigo ? h('p', { clase: s.alerta < 2 || s.intencion.tipo !== 'habilidad' ? 'intencion intencion-tranquila' : 'intencion', texto: describeIntencion(j, s) }) : h('p', { clase: 'intencion intencion-tranquila', texto: `${s.turnos > 0 ? `Lucha a tu lado ${plural(s.turnos, 'turno')} más.` : 'Lucha a tu lado.'} ${describeIntencion(j, s)}` }),
    estadosEl(s.estados),
    aguanta > 0 ? h('p', { clase: 'ficha-tipo', texto: `Resiste aturdimiento, miedo y raíces ${plural(aguanta, 'turno')} más.` }) : null,
    h('ul', { clase: 'reglas reglas-menores' }, ...(s.extra ? [h('li', { clase: 'regla-elite', texto: `De élite. ${textoRasgo(s.extra)}` })] : []), ...reglas(enemigo ? describeCaracter(s.def, esCria(s)) : describeAliado(j, s)), ...(esJefe(d) ? [] : reglas(ataques))),
    esJefe(d) ? h('details', { clase: 'ficha-ataques', open: ataquesAbiertos, ontoggle: (e: Event) => (ataquesAbiertos = (e.target as HTMLDetailsElement).open) }, h('summary', { texto: 'Todos sus ataques' }), h('ul', { clase: 'reglas reglas-menores' }, ...reglas(ataques))) : null,
    d.sabor && !esJefe(d) ? h('p', { clase: 'sabor', texto: d.sabor }) : null,
    s.estados.length ? h('ul', { clase: 'reglas reglas-menores' }, ...reglas(s.estados.map((e) => `${ESTADOS[e.e].nombre}: ${minus(ESTADOS[e.e].texto(e.pot))}`))) : null,
    f.lineas.length ? h('ul', { clase: 'reglas reglas-menores' }, ...reglas(f.lineas)) : null,
  );
  return el;
}
/** Botón de una elección (talento, botín, compra…). */
export function botonOpcion(o: Opcion, i: number, alElegir: () => void, real?: (h: Habilidad) => Cifras, cifra?: CifraDano, aliado?: CifraAliado): HTMLButtonElement {
  const r = o.ref;
  const hab = r?.tipo === 'habilidad' ? habilidadNivel(r.id, r.nivel ?? 1) : null;
  const ahora = r && hab ? describeHabilidad(r.id, r.nivel ?? 1, real?.(hab)) : r?.tipo === 'objeto' ? describeObjeto(r.id, cifra, aliado) : r?.tipo === 'pacto' ? describePacto(r.id) : [];
  // Una mejora se cuenta comparada con lo que ya tienes.
  const nivel = r?.nivel ?? 1;
  const previa = r && hab && o.accion.t === 'mejorar' && nivel > 1 ? sinTipo(describeHabilidad(r.id, nivel - 1, real?.(habilidadNivel(r.id, nivel - 1)))) : null;
  const lineas = previa ? comparaLineas(previa, sinTipo(ahora)) : sinTipo(ahora).map((texto) => ({ texto, cambia: false }));
  const sabor = r?.tipo === 'habilidad' ? habilidad(r.id).sabor : r?.tipo === 'objeto' ? objeto(r.id).sabor : '';
  const icono = r?.tipo === 'habilidad' ? iconoHabilidad(r.id, 44) : r?.tipo === 'objeto' ? iconoObjeto(r.id, 44) : null;
  const obj = r?.tipo === 'objeto' ? objeto(r.id) : null;
  const datos = hab ? `${o.detalle ? `${o.detalle.replace(/^Nueva$/, 'Nuevo')} · ` : ''}${hab.tipo === 'activa' ? 'talento activo' : 'talento pasivo'}` : obj ? `${tipoObjeto(obj)}${obj.hueco === 'consumible' ? ` · ${enTurnos(obj)}` : ''}` : '';
  return h(
    'button',
    { clase: `opcion ${obj ? `rareza-${obj.rareza}` : ''} ${r ? '' : 'opcion-llana'}`, type: 'button', disabled: !o.disponible, onclick: alElegir },
    h(
      'span',
      { clase: 'opcion-texto' },
      i < 9 ? h('kbd', { 'aria-hidden': 'true', texto: String(i + 1) }) : null,
      icono ? h('span', { clase: 'opcion-icono' }, icono) : null,
      h('strong', { texto: o.texto }),
      datos ? h('span', { clase: 'opcion-datos', texto: datos }) : null,
      ...lineas.map((l) => h('span', { clase: `opcion-regla ${l.cambia ? 'regla-cambia' : ''}`, texto: l.texto })),
      o.detalle && !hab ? h('span', { clase: 'opcion-detalle', texto: o.detalle }) : null,
      sabor ? h('span', { clase: 'sabor', texto: sabor }) : null,
    ),
  );
}
/** Para orientar a quien elige: lo que cuesta manejarla y cómo pelea. */
export const ESTILO: Record<Clase, { dificultad: string; estilo: string }> = {
  farero: { dificultad: 'Para empezar', estilo: 'Cuerpo a cuerpo, farol pleno' },
  arponera: { dificultad: 'Difícil', estilo: 'A distancia, no parar quieta' },
  buzo: { dificultad: 'Para empezar', estilo: 'Aguante y empujones' },
  pirotecnica: { dificultad: 'Media', estilo: 'Fuego sobre el terreno' },
  contrabandista: { dificultad: 'Difícil', estilo: 'Sigilo y golpes a oscuras' },
  medium: { dificultad: 'Media', estilo: 'Aliados y estados' },
};
export function resumenClase(id: Clase): HTMLElement {
  const c = clase(id);
  return h(
    'div',
    { clase: 'clase-detalle' },
    h('dl', { clase: 'clase-datos' }, ...cifrasClase(c.id).map(([k, v]) => h('div', {}, h('dt', { texto: k }), h('dd', { texto: String(v) })))),
    h('p', { clase: 'clase-estilo' }, h('b', { texto: ESTILO[id].dificultad }), ` ${ESTILO[id].estilo}`),
    h('p', { clase: 'clase-rasgo', texto: c.rasgo }),
    ...c.habilidades.map((x) => fichaHabilidad(x, 1)),
  );
}

/** Lo que se verá al empezar: sale de una partida de verdad, con arma y ajustes incluidos. */
export function cifrasClase(id: Clase): [string, number][] {
  const j = Juego.nueva(1, id);
  return [['Vida', j.vidaMax()], ['Luz', j.luzMax()], ['Ataque', j.ataque()], ['Armadura', j.armadura()]];
}

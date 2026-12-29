// Fragmentos visuales reutilizados: fichas de objeto, talento y enemigo.
import { clase, defSer, esJefe, habilidad, objeto, pacto } from '../datos/catalogo.ts';
import { describeEnemigo, describeHabilidad, describeIntencion, describeObjeto, describePacto } from '../datos/textos.ts';
import { habilidadNivel, type Juego } from '../nucleo/motor.ts';
import type { Clase, Habilidad, Hueco, Opcion, Rareza, Ser } from '../nucleo/tipos.ts';
import { dibujo, h, mete } from './dom.ts';
import { ALERTA, ESTADOS, type FichaCasilla } from './narrador.ts';
import type { Cifras } from './prevision.ts';
import { pintaClase, pintaIcono, pintaSer } from './sprites/indice.ts';
import { plural } from './texto.ts';

export const NOMBRE_RAREZA: Record<Rareza, string> = { comun: 'común', raro: 'raro', epico: 'épico', abisal: 'abisal' };
export const NOMBRE_HUECO: Record<Hueco, string> = { arma: 'Arma', abrigo: 'Abrigo', farol: 'Farol', reliquia: 'Reliquia', consumible: 'Consumible' };
export const COLOR_RAREZA: Record<Rareza, string> = { comun: '#cfc6b0', raro: '#7cc0d8', epico: '#f0b84a', abisal: '#c79bf0' };
const COLOR_TALENTO = '#f3d9a0';

export const iconoObjeto = (id: string, tam = 32) => dibujo(tam, (c, t) => pintaIcono(c, objeto(id).icono, t, COLOR_RAREZA[objeto(id).rareza]));
export const iconoHabilidad = (id: string, tam = 32) => dibujo(tam, (c, t) => pintaIcono(c, habilidad(id).icono, t, COLOR_TALENTO));
export const retratoSer = (id: string, tam = 56, silueta?: string) =>
  dibujo(tam, (c, t) => pintaSer(c, defSer(id).aspecto, t, { jefe: esJefe(defSer(id)), ...(silueta ? { silueta } : {}) }));
export const retratoClase = (id: Clase, tam = 96) => dibujo(tam, (c, t) => pintaClase(c, id, t, { farol: 2 }), 'retrato');

// El tipo ya figura en la cabecera de cada ficha.
const sinTipo = (l: readonly string[]) => l.filter((x) => !/^(Pasiva|Pasivo|Un solo uso)\.$/.test(x));
const reglas = (l: readonly string[]) => sinTipo(l).map((x) => h('li', { texto: x }));

export function fichaHabilidad(id: string, nivel: number, extra?: string, real?: Cifras): HTMLElement {
  const d = habilidadNivel(id, nivel);
  const b = habilidad(id);
  return h(
    'article',
    { clase: 'ficha-cosa' },
    h('div', { clase: 'ficha-titulo' }, iconoHabilidad(id, 36), h('div', {}, h('h3', { texto: b.nombre }), h('p', { clase: 'ficha-tipo', texto: `Talento ${d.tipo === 'activa' ? 'activo' : 'pasivo'}, nivel ${nivel}` }))),
    h('ul', { clase: 'reglas' }, ...reglas(describeHabilidad(id, nivel, real))),
    extra ? h('p', { clase: 'ficha-extra', texto: extra }) : null,
    b.sabor ? h('p', { clase: 'sabor', texto: b.sabor }) : null,
  );
}
export function fichaObjeto(id: string): HTMLElement {
  const o = objeto(id);
  return h(
    'article',
    { clase: `ficha-cosa rareza-${o.rareza}` },
    h('div', { clase: 'ficha-titulo' }, iconoObjeto(id, 36), h('div', {}, h('h3', { texto: o.nombre }), h('p', { clase: 'ficha-tipo', texto: `${NOMBRE_HUECO[o.hueco]}, ${NOMBRE_RAREZA[o.rareza]}` }))),
    h('ul', { clase: 'reglas' }, ...reglas(describeObjeto(id))),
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
  mete(
    el,
    h('div', { clase: 'ficha-titulo' }, retratoSer(s.def, 56), h('div', {}, h('h3', { texto: f.titulo }), h('p', { clase: 'ficha-tipo', texto: `Vida ${s.vida} de ${s.vidaMax}${s.armadura ? ` · armadura ${s.armadura}` : ''}${s.escudo ? ` · escudo ${s.escudo}` : ''}` }), barraVida(s.vida, s.vidaMax))),
    s.bando === 'enemigo' ? h('p', { clase: s.alerta < 2 || s.intencion.tipo !== 'habilidad' ? 'intencion intencion-tranquila' : 'intencion', texto: s.alerta < 2 ? ALERTA[s.alerta] : describeIntencion(j, s) }) : h('p', { clase: 'intencion intencion-tranquila', texto: s.turnos > 0 ? `Lucha a tu lado ${plural(s.turnos, 'turno')} más.` : 'Lucha a tu lado.' }),
    estadosEl(s.estados),
    h('ul', { clase: 'reglas reglas-menores' }, ...reglas(describeEnemigo(s.def))),
    d.sabor ? h('p', { clase: 'sabor', texto: d.sabor }) : null,
    f.lineas.length ? h('ul', { clase: 'reglas reglas-menores' }, ...reglas(f.lineas)) : null,
  );
  return el;
}
/** Botón de una elección (talento, botín, compra…). */
export function botonOpcion(o: Opcion, i: number, alElegir: () => void, real?: (h: Habilidad) => Cifras): HTMLButtonElement {
  const r = o.ref;
  const hab = r?.tipo === 'habilidad' ? habilidadNivel(r.id, r.nivel ?? 1) : null;
  const lineas = r && hab ? describeHabilidad(r.id, r.nivel ?? 1, real?.(hab)) : r?.tipo === 'objeto' ? describeObjeto(r.id) : r?.tipo === 'pacto' ? describePacto(r.id) : [];
  const sabor = r?.tipo === 'habilidad' ? habilidad(r.id).sabor : r?.tipo === 'objeto' ? objeto(r.id).sabor : '';
  const icono = r?.tipo === 'habilidad' ? iconoHabilidad(r.id, 44) : r?.tipo === 'objeto' ? iconoObjeto(r.id, 44) : null;
  const obj = r?.tipo === 'objeto' ? objeto(r.id) : null;
  const datos = hab ? `${o.detalle ? `${o.detalle} · ` : ''}${hab.tipo === 'activa' ? 'talento activo' : 'talento pasivo'}` : obj ? `${NOMBRE_HUECO[obj.hueco]}, ${NOMBRE_RAREZA[obj.rareza]}` : '';
  return h(
    'button',
    { clase: `opcion ${obj ? `rareza-${obj.rareza}` : ''} ${r ? '' : 'opcion-llana'}`, type: 'button', disabled: !o.disponible, onclick: alElegir },
    icono ? h('span', { clase: 'opcion-icono' }, icono) : null,
    h(
      'span',
      { clase: 'opcion-texto' },
      h('strong', { texto: o.texto }),
      datos ? h('span', { clase: 'opcion-datos', texto: datos }) : null,
      ...sinTipo(lineas).map((l) => h('span', { clase: 'opcion-regla', texto: l })),
      o.detalle && !hab ? h('span', { clase: 'opcion-detalle', texto: o.detalle }) : null,
      sabor ? h('span', { clase: 'sabor', texto: sabor }) : null,
    ),
    i < 9 ? h('kbd', { 'aria-hidden': 'true', texto: String(i + 1) }) : null,
  );
}
export function resumenClase(id: Clase): HTMLElement {
  const c = clase(id);
  return h(
    'div',
    { clase: 'clase-detalle' },
    h('dl', { clase: 'clase-datos' }, ...([['Vida', c.vida], ['Luz', c.luz], ['Ataque', c.ataque]] as const).map(([k, v]) => h('div', {}, h('dt', { texto: k }), h('dd', { texto: String(v) })))),
    h('p', { clase: 'clase-rasgo', texto: c.rasgo }),
    ...c.habilidades.map((x) => fichaHabilidad(x, 1)),
  );
}

// Pantallas fuera del tablero: menú, clase, códice, opciones, ayuda y final.
import { CLASES, clase, defSer, ENEMIGOS, esJefe, HABILIDADES, habilidad, JEFES, objeto, OBJETOS } from '../datos/catalogo.ts';
import { PAGINAS } from '../datos/cuaderno.ts';
import { semillaDeTexto } from '../nucleo/azar.ts';
import { GUARDIAS, MAX_GUARDIA } from '../nucleo/guardias.ts';
import { BIOMAS } from '../nucleo/mapa.ts';
import type { Juego } from '../nucleo/motor.ts';
import { PLANTAS, type Clase, type Hueco, type Partida } from '../nucleo/tipos.ts';
import { describeAtaques, describeCaracter } from '../datos/textos.ts';
import { EQ } from '../nucleo/equilibrio.ts';
import { AJUSTES_BASE, type Ajustes } from './ajustes.ts';
import type { App } from './app.ts';
import { abreDialogo, cedeTeclado, confirma } from './dialogo.ts';
import { diaDe, faroDelDia, fechaLarga, fechaLocal, marcaDe, resumenDia, textoCompartir } from './dia.ts';
import { dibujo, h } from './dom.ts';
import { fichaHabilidad, ESTILO, fichaObjeto, iconoHabilidad, iconoObjeto, NOMBRE_HUECO, resumenClase, retratoClase, retratoSer, tipoObjeto } from './fichas.ts';
import { finalDe } from './finales.ts';
import { cargaPartida, guardaPartida, importa } from './guardado.ts';
import { textoHerida, type Herida } from './historial.ts';
import { ESTADOS, NOMBRE_BIOMA } from './narrador.ts';
import { abreGuardia, LOGROS } from './progreso.ts';
import { pintaPagina } from './tablero/rasgos.ts';
import { asigna, ORDENES, rotulo, teclaDe, teclaPara } from './teclas.ts';
import { plural } from './texto.ts';
import { torre } from './torre.ts';

export interface Navega {
  menu: () => void;
  clases: () => void;
  /** `dia`: fecha del faro del día, si es uno. */
  empieza: (c: Clase, semilla: number, guardia?: number, dia?: string) => void;
  continua: (g: Partida) => void;
  tutorial: () => void;
}
const boton = (t: string, f: () => void, clase = '', extra: Record<string, unknown> = {}) => h('button', { type: 'button', clase: `boton ${clase}`, onclick: f, ...extra }, t);

export function pantallaMenu(app: App, nav: Navega): HTMLElement {
  const { partida, aviso } = cargaPartida(app.almacen);
  if (aviso) setTimeout(() => app.avisa(aviso, 'aviso-malo', 7000), 300);
  const nuevo = !app.progreso.tutorial && !Object.keys(app.progreso.clases).length && !partida;
  const puedo = async () => !partida || (await confirma('Empezar de cero', `Tienes una partida en la planta ${partida.nivel.piso + 1}. Si empiezas otra, se pierde.`, 'Empezar otra'));
  const empezar = async () => void ((await puedo()) && nav.clases());
  const hoy = fechaLocal();
  const dia = app.progreso.dias[hoy];
  const entrada = (t: string, sub: string, f: () => void, clase = '', inicial = false) => h('li', {}, h('button', { type: 'button', clase: `entrada ${clase}`, 'data-inicial': inicial, onclick: () => (app.sonido.interfaz('elegir'), f()) }, h('span', { texto: t }), sub ? h('small', { texto: sub }) : null));
  return h(
    'main',
    { clase: 'menu' },
    h('div', { clase: 'menu-torre' }, torre(partida ? partida.nivel.piso : -1)),
    h(
      'div',
      { clase: 'menu-hoja' },
      h('h1', {}, 'El Último Faro'),
      h('p', { clase: 'menu-lema', texto: 'La torre baja hacia el fondo y se hunde. Queda una lámpara por encender y el aceite que te quepa en el farol.' }),
      h(
        'ul',
        { clase: 'menu-lista' },
        partida ? entrada('Continuar', `${clase(partida.jugador.clase).nombre}, planta ${partida.nivel.piso + 1}`, () => nav.continua(partida), 'entrada-principal', true) : null,
        nuevo ? entrada('Aprender el oficio', 'Una planta guiada, cinco minutos', nav.tutorial, 'entrada-principal', true) : null,
        entrada('Nueva guardia', partida || nuevo ? '' : 'Elegir quién hace la guardia', () => void empezar(), partida || nuevo ? '' : 'entrada-principal', !partida && !nuevo),
        entrada('Faro del día', dia ? resumenDia(dia) : clase(faroDelDia(hoy).clase).nombre, () => abreDia(app, nav, puedo)),
        nuevo ? null : entrada('Aprender el oficio', '', nav.tutorial),
        entrada('Códice', '', () => abreCodice(app)),
        entrada('Hoja de servicio', '', () => abreEstadisticas(app)),
        entrada('Opciones', '', () => abreOpciones(app)),
        entrada('Ayuda', '', () => abreAyuda(app)),
        entrada('Importar una partida', '', () => abreImportar(app, nav)),
      ),
    ),
  );
}

/** El de hoy, con la mejor marca de este navegador. */
function abreDia(app: App, nav: Navega, puedo: () => Promise<boolean>): void {
  const hoy = fechaLocal();
  const d = faroDelDia(hoy);
  const m = app.progreso.dias[hoy];
  const dlg = abreDialogo({
    titulo: 'Faro del día',
    clase: 'papel dialogo-corto',
    contenido: [
      h('div', { clase: 'dia' }, retratoClase(d.clase, 84), h('div', {}, h('p', { clase: 'dia-fecha', texto: fechaLarga(hoy) }), h('h3', { texto: clase(d.clase).nombre }), h('p', { texto: resumenDia(m) }))),
      h('p', { texto: 'La misma torre y la misma clase para quien juegue hoy, sin reglas de guardia. Puedes repetirlo; se guarda tu mejor marca.' }),
    ],
    pie: [
      m ? boton('Copiar resultado', () => void copiaTexto(app, textoCompartir(hoy, m), 'Resultado copiado.'), 'boton-tinta') : null,
      boton(m ? 'Repetirlo' : 'Empezar a bajar', () => void puedo().then((si) => {
        if (!si) return;
        dlg.cierra();
        nav.empieza(d.clase, d.semilla, 0, hoy);
      }), 'boton-tinta-principal', { 'data-inicial': true }),
    ],
  });
}
const nombreGuardia = (n: number): string => (n ? `Guardia ${n}: ${GUARDIAS[n - 1]!.nombre}` : 'Guardia ordinaria');

export function pantallaClases(app: App, nav: Navega): HTMLElement {
  let elegida: Clase = (Object.entries(app.progreso.clases).sort((a, b) => b[1].partidas - a[1].partidas)[0]?.[0] as Clase) ?? 'farero';
  const detalle = h('div', { clase: 'clases-detalle', 'aria-live': 'polite' });
  const semilla = h('input', { type: 'text', id: 'semilla', maxlength: '40', autocomplete: 'off', spellcheck: 'false', placeholder: 'Al azar' });
  const radios = CLASES.map((c) => {
    const r = h('input', { type: 'radio', name: 'clase', id: `c-${c.id}`, value: c.id, checked: c.id === elegida, 'data-inicial': c.id === elegida, onchange: () => pon(c.id) });
    const m = app.progreso.clases[c.id];
    return h('div', { clase: 'clase' }, r, h('label', { for: `c-${c.id}` }, retratoClase(c.id, 84), h('span', { clase: 'clase-nombre', texto: c.nombre }), h('small', { clase: 'clase-dificultad', texto: ESTILO[c.id].dificultad }), h('small', { texto: m ? `${plural(m.victorias, 'victoria')} de ${m.partidas}` : 'Sin estrenar' })));
  });
  let guardia = 0;
  const reglas = h('div', { id: 'guardia-reglas', 'aria-live': 'polite' });
  const zona = h('section', { clase: 'clases-guardia' });
  const pintaReglas = (abiertas: number) => {
    const sigue = GUARDIAS[abiertas];
    reglas.replaceChildren(
      h('ul', { clase: 'reglas' }, ...(guardia ? GUARDIAS.slice(0, guardia).map((x) => h('li', {}, x.texto)) : [h('li', { texto: 'La torre tal como es, sin reglas añadidas.' })])),
      h('p', { clase: 'pista', texto: sigue ? `${app.ajustes.ayuda < 1 ? 'En modo sereno no se abren guardias. ' : ''}Gana en ${abiertas ? `la guardia ${abiertas}` : 'la ordinaria'} para abrir «${sigue.nombre}».` : 'Tienes todas las guardias abiertas.' }),
    );
  };
  const pintaGuardia = (c: Clase) => {
    const m = app.progreso.clases[c];
    const abiertas = m?.guardia ?? 0;
    guardia = m?.elegida ?? 0;
    const s = h('select', { id: 'guardia', 'aria-describedby': 'guardia-reglas', onchange: () => ((guardia = s.selectedIndex), pintaReglas(abiertas)) }, ...Array.from({ length: abiertas + 1 }, (_, i) => h('option', { value: String(i), selected: i === guardia }, nombreGuardia(i))));
    zona.replaceChildren(
      ...(abiertas
        ? [h('label', { for: 'guardia', texto: 'Guardia con esta clase' }), s, reglas]
        : [h('p', { clase: 'pista', texto: app.ajustes.ayuda < 1 ? 'En modo sereno no se abren guardias más duras.' : `Gana una vez con esta clase y se abre la primera de ${MAX_GUARDIA} guardias, cada una con una regla más dura.` })]),
    );
    pintaReglas(abiertas);
  };
  const pon = (c: Clase) => {
    elegida = c;
    pintaGuardia(c);
    detalle.replaceChildren(h('h2', { texto: clase(c).nombre }), h('p', { clase: 'sabor', texto: clase(c).sabor }), resumenClase(c));
  };
  pon(elegida);
  const baja = () => {
    const t = semilla.value.trim();
    const n = t === '' ? Math.floor(Math.random() * 1e9) : /^\d{1,10}$/.test(t) ? Number(t) >>> 0 : semillaDeTexto(t.toLowerCase());
    app.sonido.interfaz('elegir');
    nav.empieza(elegida, n, guardia);
  };
  return h(
    'main',
    { clase: 'clases' },
    h('header', { clase: 'pantalla-cabeza' }, boton('Volver', nav.menu, 'boton-menor'), h('h1', { texto: '¿Quién hace la guardia?' }), boton('Ayuda', () => abreAyuda(app), 'boton-menor')),
    h('form', { clase: 'clases-cuerpo', onsubmit: (e: Event) => (e.preventDefault(), baja()) },
      h('fieldset', { clase: 'clases-lista' }, h('legend', { clase: 'solo-lector', texto: 'Clase' }), ...radios),
      zona,
      detalle,
      h('div', { clase: 'clases-pie' }, h('label', { for: 'semilla' }, 'Semilla ', semilla), app.ajustes.ayuda < 1 ? h('p', { clase: 'pista', texto: `Modo sereno: recibes el ${app.ajustes.ayuda * 100} % del daño.` }) : null, h('button', { clase: 'boton boton-principal', type: 'submit' }, 'Empezar a bajar')),
    ),
  );
}

export function pantallaFinal(app: App, j: Juego, nav: Navega, heridas: readonly Herida[] = []): HTMLElement {
  const g = j.g;
  const m = g.marcas;
  const gana = g.estado === 'victoria';
  const final = gana ? finalDe(j) : null;
  const guardia = g.guardia ?? 0;
  const dia = diaDe(g, Object.keys(app.progreso.dias));
  const repite = dia ? () => nav.empieza(g.jugador.clase, g.semilla, 0, dia) : () => nav.empieza(g.jugador.clase, Math.floor(Math.random() * 1e9), guardia);
  const favorita = Object.entries(m.usos).sort((a, b) => b[1] - a[1])[0];
  const nombre = (id: string) => (HABILIDADES.some((x) => x.id === id) ? habilidad(id).nombre : objeto(id).nombre);
  const datos: [string, string][] = [
    ['Planta', `${g.nivel.piso + 1} de ${PLANTAS}, ${NOMBRE_BIOMA[g.nivel.bioma]}`],
    ...(gana ? [] : ([['Causa', heridas.length ? heridas.at(-1)!.de : g.causa]] as [string, string][])),
    ['Turnos', String(g.turno)],
    ['Enemigos vencidos', String(m.bajas)],
    ['Jefes', m.jefes.map((x) => defSer(x).nombre).join(', ') || 'Ninguno'],
    ['Daño hecho', String(Math.round(m.danoHecho))],
    ['Daño recibido', String(Math.round(m.danoRecibido))],
    ['Luz gastada', String(Math.round(m.luzGastada))],
    ['Turnos a oscuras', String(m.turnosOscuro)],
    ...(favorita ? ([['Lo más usado', `${nombre(favorita[0])} (${favorita[1]})`]] as [string, string][]) : []),
    ...(guardia ? ([['Guardia', `${guardia}, ${GUARDIAS[guardia - 1]!.nombre}`]] as [string, string][]) : []),
    ...(dia ? ([['Faro del día', fechaLarga(dia)], ['Mejor marca del día', resumenDia(app.progreso.dias[dia])]] as [string, string][]) : ([['Semilla', String(g.semilla)]] as [string, string][])),
    ...(g.ayuda < 1 ? ([['Modo sereno', `daño recibido al ${g.ayuda * 100} %`]] as [string, string][]) : []),
  ];
  return h(
    'main',
    { clase: `final ${gana ? 'final-victoria' : 'final-derrota'}` },
    h('div', { clase: 'menu-torre' }, torre(final?.id === 'tenue' ? -1 : g.nivel.piso, final?.id)),
    h(
      'div',
      { clase: 'final-hoja papel' },
      h('p', { clase: 'final-clase', texto: clase(g.jugador.clase).nombre }),
      h('h1', { texto: final?.titulo ?? (g.jugador.luz > 0 ? 'Aquí acaba tu guardia' : 'Se apagó el farol') }),
      h('p', { clase: 'final-texto', texto: final?.texto ?? 'La torre sigue hundiéndose. Mañana habrá otra guardia.' }),
      abreGuardia(g) && h('p', { clase: 'final-guardia' }, h('b', { texto: `Tienes abierta la guardia ${guardia + 1}, «${GUARDIAS[guardia]!.nombre}». ` }), GUARDIAS[guardia]!.texto),
      heridas.length && !gana ? h('section', { clase: 'final-golpes' }, h('h2', { texto: heridas.length > 1 ? 'Los últimos golpes' : 'El último golpe' }), h('ol', {}, ...heridas.map((x) => h('li', {}, `Turno ${x.turno}. ${textoHerida(x)}.`)))) : null,
      h('dl', { clase: 'final-datos' }, ...datos.map(([k, v]) => h('div', {}, h('dt', { texto: k }), h('dd', { texto: v })))),
      h('div', { clase: 'final-equipo' }, ...[g.jugador.arma, g.jugador.abrigo, g.jugador.farolObj, ...g.jugador.reliquias].filter((x): x is string => !!x).map((id) => h('span', { clase: `hueco rareza-${objeto(id).rareza}`, title: objeto(id).nombre, role: 'img', 'aria-label': objeto(id).nombre }, iconoObjeto(id, 30))), ...g.jugador.habilidades.map((x) => h('span', { clase: 'hueco', title: `${habilidad(x.id).nombre}, nivel ${x.nivel}`, role: 'img', 'aria-label': habilidad(x.id).nombre }, iconoHabilidad(x.id, 30)))),
      h('div', { clase: 'final-botones' }, abreGuardia(g) && boton(`Subir a la guardia ${guardia + 1}`, () => nav.empieza(g.jugador.clase, Math.floor(Math.random() * 1e9), guardia + 1), 'boton-tinta-principal', { 'data-inicial': true }), boton(dia ? 'Repetir este faro' : guardia ? `Repetir la guardia ${guardia}` : 'Repetir con la misma clase', repite, abreGuardia(g) ? 'boton-tinta' : 'boton-tinta-principal', { 'data-inicial': !abreGuardia(g) }), dia && boton('Copiar resultado', () => void copiaTexto(app, textoCompartir(dia, marcaDe(g)), 'Resultado copiado.'), 'boton-tinta'), boton('Otra clase', nav.clases, 'boton-tinta'), boton('Menú', nav.menu, 'boton-tinta'), boton('Ayuda', () => abreAyuda(app), 'boton-tinta')),
    ),
  );
}

// ───────────── Códice ─────────────

export function abreCodice(app: App): void {
  const p = app.progreso;
  const detalle = h('div', { clase: 'codice-detalle', 'aria-live': 'polite' }, h('p', { clase: 'pista', texto: 'Elige una entrada. Las que faltan se completan jugando.' }));
  const lista = h('div', { clase: 'codice-lista' });
  const casilla = (visto: boolean, etiqueta: string, dib: () => HTMLElement, ficha: () => HTMLElement, falta = 'Sin descubrir') =>
    h('button', { type: 'button', clase: `codice-casilla ${visto ? '' : 'por-ver'}`, 'aria-label': visto ? etiqueta : falta, title: visto ? etiqueta : falta, onclick: () => detalle.replaceChildren(ficha()) }, dib());
  const SOMBRA = '#8f7a4c';
  /** Se conoce por etapas: verlo, vencerlo y vencerlo cinco veces (a un jefe basta con una). */
  const fichaSer = (id: string) => {
    const d = defSer(id);
    const jefe = esJefe(d);
    const n = p.enemigos[id];
    const donde = h('p', { clase: 'ficha-tipo', texto: `${NOMBRE_BIOMA[d.bioma]}${n === undefined ? '' : n ? ` · vencido ${plural(n, 'vez', 'veces')}` : ' · sin vencer'}` });
    if (n === undefined) return h('article', { clase: 'ficha-cosa' }, h('div', { clase: 'ficha-titulo' }, retratoSer(id, 88, '#33505a'), h('div', {}, h('h3', { texto: jefe ? 'Un jefe sin nombre' : 'Alguien por conocer' }), donde)), h('p', { texto: jefe ? 'Guarda la última escalera de su zona.' : 'Alúmbralo una vez y tendrá nombre.' }));
    const sabe = n >= (jefe ? 1 : 5);
    return h('article', { clase: 'ficha-cosa' },
      h('div', { clase: 'ficha-titulo' }, retratoSer(id, 88), h('div', {}, h('h3', { texto: d.nombre }), jefe ? h('p', { clase: 'ficha-tipo', texto: d.titulo }) : null, donde)),
      h('p', { clase: 'sabor', texto: d.sabor }),
      n > 0 ? h('ul', { clase: 'reglas' }, ...[...describeCaracter(id), ...(sabe ? describeAtaques(id) : [])].map((x) => h('li', { texto: x }))) : null,
      sabe ? null : h('p', { clase: 'pista', texto: n ? `Véncelo ${plural(5 - n, 'vez', 'veces')} más para anotar sus ataques.` : 'Véncelo para anotar cómo se comporta.' }),
    );
  };
  const oculto = (titulo: string, tipo: string, pista: string) => h('article', { clase: 'ficha-cosa' }, h('h3', { texto: titulo }), h('p', { clase: 'ficha-tipo', texto: tipo }), h('p', { texto: pista }));
  const grupo = (t: string, n: number, total: number, l: HTMLElement[]) => h('section', {}, h('h3', { clase: 'grupo-titulo' }, `${t} `, h('small', { texto: `${n} de ${total}` })), h('div', { clase: 'codice-rejilla' }, ...l));
  const vistas: Record<string, () => HTMLElement[]> = {
    Criaturas: () =>
      BIOMAS.map((b) => {
        const l = [...ENEMIGOS, ...JEFES].filter((e) => e.bioma === b);
        return grupo(NOMBRE_BIOMA[b], l.filter((e) => e.id in p.enemigos).length, l.length, l.map((e) => casilla(e.id in p.enemigos, e.nombre, () => retratoSer(e.id, 48, e.id in p.enemigos ? undefined : SOMBRA), () => fichaSer(e.id))));
      }),
    Objetos: () =>
      (Object.keys(NOMBRE_HUECO) as Hueco[]).map((k) => {
        const l = OBJETOS.filter((o) => o.hueco === k);
        return grupo(`${NOMBRE_HUECO[k]}${k === 'farol' ? 'es' : 's'}`, l.filter((o) => p.objetos.includes(o.id)).length, l.length, l.map((o) => casilla(p.objetos.includes(o.id), o.nombre, () => iconoObjeto(o.id, 36), () => (p.objetos.includes(o.id) ? fichaObjeto(o.id) : oculto('Por encontrar', tipoObjeto(o), o.rareza === 'abisal' ? 'Lo abisal solo asoma a quien busca a oscuras.' : 'Puede salir en cofres, en el puesto del buhonero o al vencer a un jefe.')))));
      }),
    Talentos: () =>
      [...CLASES.map((c) => [c.id, c.nombre] as const), ['comun', 'Comunes'] as const].map(([k, t]) => {
        const l = HABILIDADES.filter((x) => x.clase === k);
        return grupo(t, l.filter((x) => p.habilidades.includes(x.id)).length, l.length, l.map((x) => casilla(p.habilidades.includes(x.id), x.nombre, () => iconoHabilidad(x.id, 36), () => (p.habilidades.includes(x.id) ? fichaHabilidad(x.id, 1) : oculto('Por aprender', `Talento ${x.tipo === 'activa' ? 'activo' : 'pasivo'}`, 'Se ofrece al bajar de planta.')))));
      }),
  };
  vistas.Cuaderno = () =>
    BIOMAS.map((b) => {
      const l = PAGINAS.map((x, n) => ({ ...x, n, si: p.paginas.includes(n) })).filter((x) => x.bioma === b);
      return grupo(NOMBRE_BIOMA[b], l.filter((x) => x.si).length, l.length, l.map((x) => casilla(x.si, x.firma, () => dibujo(44, pintaPagina), () => (x.si ? h('article', { clase: 'ficha-cosa' }, h('h3', { texto: x.firma }), h('p', { clase: 'ficha-tipo', texto: NOMBRE_BIOMA[b] }), h('p', { clase: 'pagina-texto', texto: x.texto })) : oculto('Una página perdida', NOMBRE_BIOMA[b], 'Está en el suelo de alguna planta de esta zona.')), `Página sin encontrar, ${NOMBRE_BIOMA[b]}`)));
    });
  const pestanas = Object.keys(vistas).map((t, i) => h('button', { type: 'button', clase: 'pestana', 'aria-pressed': String(i === 0), 'data-inicial': i === 0, onclick: () => pon(t) }, t));
  const pon = (t: string) => {
    for (const b of pestanas) b.setAttribute('aria-pressed', String(b.textContent === t));
    lista.replaceChildren(...vistas[t]!());
    lista.scrollTop = 0;
  };
  pon('Criaturas');
  abreDialogo({ titulo: 'Códice', clase: 'papel dialogo-ancho codice', contenido: [h('div', { clase: 'pestanas' }, ...pestanas), h('div', { clase: 'codice-cuerpo' }, lista, detalle)] });
}

export function abreEstadisticas(app: App): void {
  const p = app.progreso;
  const hechos = LOGROS.filter((l) => p.logros[l.id]).length;
  const n = (x: number) => x.toLocaleString('es-ES');
  abreDialogo({
    titulo: 'Hoja de servicio',
    clase: 'papel dialogo-ancho',
    contenido: [
      h('table', { clase: 'tabla' }, h('thead', {}, h('tr', {}, ...['Clase', 'Partidas', 'Victorias', 'Mejor planta'].map((t) => h('th', { scope: 'col', texto: t })))), h('tbody', {}, ...CLASES.map((c) => { const m = p.clases[c.id]; return h('tr', {}, h('th', { scope: 'row' }, c.nombre, m?.guardia ? h('small', { texto: `Guardia ${m.guardia} abierta` }) : null), ...[m?.partidas ?? 0, m?.victorias ?? 0, m?.mejorPlanta ?? '—'].map((v) => h('td', { texto: String(v) }))); }))),
      h('p', { clase: 'totales', texto: `En total: ${n(p.totales.bajas)} enemigos vencidos, ${n(p.totales.cofres)} cofres abiertos, ${n(p.totales.turnos)} turnos y ${n(p.totales.luz)} de luz gastada.${p.totales.victoriaRapida ? ` Victoria más rápida: ${n(p.totales.victoriaRapida)} turnos.` : ''}` }),
      h('h3', { clase: 'grupo-titulo' }, 'Logros ', h('small', { texto: `${hechos} de ${LOGROS.length}` })),
      h('ul', { clase: 'logros', tabindex: '0', 'aria-label': 'Logros' }, ...LOGROS.map((l) => { const [v, meta] = l.mide(p, null); const si = !!p.logros[l.id]; return h('li', { clase: si ? 'logro logro-hecho' : 'logro' }, h('strong', { texto: l.nombre }), h('span', { texto: l.texto }), h('small', { texto: si ? 'Conseguido' : meta > 1 && v > 0 ? `${n(Math.min(v, meta))} de ${n(meta)}` : 'Pendiente' })); })),
    ],
  });
}

// ───────────── Opciones ─────────────

export interface EnPartida {
  alCambiar?: () => void;
  /** Daño que se recibe en la partida abierta. */
  ayuda?: number;
  /** Se llama solo al tocar ese selector; false = se deja como estaba. */
  alAyuda?: (v: Ajustes['ayuda']) => Promise<boolean>;
}
export function abreOpciones(app: App, { alCambiar, ayuda, alAyuda }: EnPartida = {}): void {
  const a = app.ajustes;
  const guarda = () => {
    app.guardaAjustes();
    alCambiar?.();
  };
  let id = 0;
  const rango = (t: string, k: 'volumenEfectos' | 'volumenMusica' | 'escalaTexto', min: number, max: number, paso: number) => {
    const i = `op${++id}`;
    const v = h('output', { for: i, texto: `${Math.round(a[k] * 100)} %` });
    return h('div', { clase: 'opcion-fila' }, h('label', { for: i, texto: t }), h('input', { id: i, type: 'range', min, max, step: paso, value: a[k], oninput: (e: Event) => { a[k] = Number((e.target as HTMLInputElement).value); v.textContent = `${Math.round(a[k] * 100)} %`; guarda(); if (k === 'volumenEfectos') app.sonido.interfaz('elegir'); } }), v);
  };
  const casilla = (t: string, k: 'altoContraste' | 'movimientoReducido' | 'subtitulos' | 'consejos', nota = '') => {
    const i = `op${++id}`;
    return h('div', { clase: 'opcion-fila opcion-casilla' }, h('input', { id: i, type: 'checkbox', checked: a[k], onchange: (e: Event) => { a[k] = (e.target as HTMLInputElement).checked; if (k === 'movimientoReducido') a.movimientoElegido = true; guarda(); } }), h('label', { for: i }, t, nota ? h('small', { texto: nota }) : null));
  };
  const lista = <V extends string | number>(t: string, valor: V, ops: [V, string][], pon: (v: V) => void, nota = '', permite?: (v: V) => Promise<boolean>) => {
    const i = `op${++id}`;
    const s = h('select', { id: i, onchange: async () => {
      const v = ops[s.selectedIndex]![0];
      if (permite && !(await permite(v))) return void (s.value = String(valor));
      valor = v;
      pon(v);
      guarda();
    } }, ...ops.map(([v, x]) => h('option', { value: String(v), selected: v === valor }, x)));
    return h('div', { clase: `opcion-fila ${nota ? 'opcion-ancha' : ''}` }, h('label', { for: i }, t, nota ? h('small', { texto: nota }) : null), s);
  };
  const teclas = h('div', { clase: 'teclas' });
  let esperando: string | null = null;
  const pintaTeclas = (foco?: string) => {
    teclas.replaceChildren(
      ...ORDENES.map((o) =>
        h('button', { type: 'button', clase: 'tecla-fila', 'data-orden': o.id, 'aria-label': `${o.nombre}: ${rotulo(teclaPara(a.teclas, o.id))}. Pulsa para cambiarla`, onclick: () => { esperando = o.id; pintaTeclas(o.id); app.anuncia(`Pulsa la nueva tecla para ${o.nombre}. Escape cancela.`); } }, h('span', { texto: o.nombre }), h('kbd', { texto: esperando === o.id ? 'Pulsa una tecla' : rotulo(teclaPara(a.teclas, o.id)) })),
      ),
    );
    if (foco) teclas.querySelector<HTMLElement>(`[data-orden="${foco}"]`)?.focus();
  };
  pintaTeclas();
  const captura = (e: KeyboardEvent): boolean => {
    if (!esperando) return false;
    if (['Shift', 'Control', 'Alt', 'Meta', 'Tab'].includes(e.key)) return true;
    e.preventDefault();
    const o = esperando as (typeof ORDENES)[number]['id'];
    esperando = null;
    if (e.key !== 'Escape') {
      const r = asigna(a.teclas, o, teclaDe(e));
      if ('error' in r) app.avisa(r.error);
      else {
        a.teclas = r.mapa;
        guarda();
        const otra = r.cambiada && ORDENES.find((x) => x.id === r.cambiada);
        app.avisa(otra ? `Cambiada. ${otra.nombre} pasa a ${rotulo(teclaPara(a.teclas, otra.id))}.` : 'Tecla cambiada.');
      }
    }
    pintaTeclas(o);
    return true;
  };
  cedeTeclado(captura);
  let recibes = (ayuda as Ajustes['ayuda'] | undefined) ?? a.ayuda;
  const controles = () => {
    id = 0;
    return [
      h('fieldset', {}, h('legend', { texto: 'Sonido' }), rango('Efectos', 'volumenEfectos', 0, 1, 0.05), rango('Música', 'volumenMusica', 0, 1, 0.05), casilla('Subtítulos de sonido', 'subtitulos', 'Escribe en el tablero los sonidos importantes.')),
      h('fieldset', {}, h('legend', { texto: 'Vista' }), rango('Tamaño del texto', 'escalaTexto', 0.85, 1.5, 0.05), casilla('Alto contraste', 'altoContraste'), lista('Daltonismo', a.paleta, [['normal', 'Ninguno'], ['rojoverde', 'Para rojo y verde'], ['azulamarillo', 'Para azul y amarillo']], (v) => (a.paleta = v)), casilla('Reducir movimiento', 'movimientoReducido', 'Quita desplazamientos, vaivenes y destellos.'), lista('Velocidad de animación', a.velocidad, [[1, 'Normal'], [2, 'Doble'], [4, 'Cuádruple']], (v) => (a.velocidad = v))),
      h('fieldset', {}, h('legend', { texto: 'Juego' }), casilla('Consejos durante la partida', 'consejos'), lista<Ajustes['ayuda']>('Daño que recibes', recibes, [[1, 'Normal'], [0.75, 'Sereno: tres cuartos'], [0.5, 'Muy sereno: la mitad']], (v) => (recibes = a.ayuda = v), 'El modo sereno consta en el resumen final. Dentro de una partida solo puede bajarse.', alAyuda), boton('Volver a enseñar los consejos', () => { app.progreso.consejos = []; app.guardaProgreso(); app.avisa('Los consejos volverán a salir.'); }, 'boton-menor')),
    ];
  };
  const cols = h('div', { clase: 'opciones-cols' }, ...controles());
  /** Vuelve a montar los controles con los valores de ahora. */
  const repinta = () => {
    const foco = document.activeElement?.id;
    cols.replaceChildren(...controles());
    pintaTeclas();
    if (foco) document.getElementById(foco)?.focus();
  };
  app.alCambiarSistema = repinta;
  abreDialogo({
    titulo: 'Opciones',
    clase: 'dialogo-ancho opciones-dlg',
    contenido: [
      cols,
      h('details', { clase: 'bloque-teclas' }, h('summary', { texto: 'Teclas' }), h('p', { clase: 'pista', texto: 'Las flechas siempre mueven. Si eliges una tecla ocupada, las dos órdenes la intercambian.' }), teclas, boton('Restaurar teclas', () => { a.teclas = {}; guarda(); pintaTeclas(); app.avisa('Teclas restauradas.'); }, 'boton-menor')),
    ],
    pie: [
      boton('Restaurar todo', () => { Object.assign(a, { ...AJUSTES_BASE, movimientoReducido: matchMedia('(prefers-reduced-motion: reduce)').matches, teclas: {} }); recibes = a.ayuda; guarda(); repinta(); app.avisa('Opciones restauradas.'); }, 'boton-menor'),
    ],
    alCerrar: () => {
      cedeTeclado(null);
      app.alCambiarSistema = null;
    },
  });
}
let ayudaAbierta = false;
/** Se puede abrir encima de otro diálogo; al cerrarla se vuelve a él. */
export function abreAyuda(app: App): void {
  if (ayudaAbierta) return;
  ayudaAbierta = true;
  const t = (o: (typeof ORDENES)[number]['id']) => app.tecla(o);
  const gasto = (k: 1 | 2) => EQ.farolGasto[k]!.toLocaleString('es-ES');
  const bloque = (titulo: string, ...p: string[]) => h('section', {}, h('h3', { texto: titulo }), ...p.map((x) => h('p', { texto: x })));
  abreDialogo({
    titulo: 'Manual del torrero',
    alCerrar: () => (ayudaAbierta = false),
    clase: 'papel dialogo-ancho ayuda',
    contenido: [
      h('div', { clase: 'ayuda-cuerpo', tabindex: '0', 'data-inicial': true },
        bloque('A qué se juega', `Baja quince plantas y enciende la lámpara del fondo. Cada tres plantas un jefe guarda la escalera. Al bajar eliges un talento.`),
        bloque('La luz', 'Ver, golpear, usar talentos y curarte gastan el mismo depósito. Golpear cuesta 1. Sin luz puedes seguir golpeando, con la mitad de fuerza.', `Farol pleno: alcance ${EQ.farolRadio[2]}, gasta ${gasto(2)} por turno. Tenue: alcance ${EQ.farolRadio[1]}, gasta ${gasto(1)}. Apagado: no gasta. Subir el farol cuesta 1; bajarlo es gratis, y ninguna de las dos cosas consume turno.`, 'La recuperas con ascuas de enemigos, aceite, fanales, al bajar de planta y fundiendo objetos.'),
        bloque('Las intenciones', 'Un enemigo iluminado enseña lo que hará en su próximo turno. Los golpes seguidos aciertan si sigues a su alcance. Los golpes fijados caen en las casillas marcadas, estés o no, y también hieren a otros enemigos.'),
        bloque('A oscuras', `Estás a oscuras si ninguna luz toca tu casilla. No ves intenciones y recibes un ${Math.round((EQ.danoOscuro - 1) * 100)} % más de daño, y si te quedas mucho acuden enemigos. A cambio te detectan más tarde, desde el turno siguiente tu golpe a un desprevenido hace el doble (si alcanza a varios, no) y los cofres dan a elegir entre dos objetos mejores, pero al abrirlos acude alguien. Si acabas de avivar el farol, no puedes apagarlo hasta el turno siguiente.`),
        bloque('Cámaras, páginas y guardias', 'Algunas plantas esconden una cámara: una sala pequeña con premio y con su propio peligro. Al entrar se dice cuál es. El cofre con espinas y un ojo da a elegir como si llevaras rato a oscuras.', 'En el suelo puede haber páginas del cuaderno de guardia. Se leen al pasar y quedan en el códice.', 'Al ganar con una clase se le abre una guardia más dura, que se elige antes de empezar.'),
        bloque('La marea', 'Pasado un tiempo el agua cubre la planta, de lo más lejano hacia la escalera. Hiere cada turno.'),
        h('section', {}, h('h3', { texto: 'Estados' }), h('dl', { clase: 'ayuda-estados' }, ...Object.values(ESTADOS).map((e) => h('div', {}, h('dt', { texto: e.nombre }), h('dd', { texto: e.texto(0).replace(/Pierde 0 de vida/, 'Pierde vida').replace(/Recupera 0 de vida/, 'Recupera vida').replace(/\+0 de/, 'Más').replace(/un 0 % más/, 'más') }))))),
        h('section', {}, h('h3', { texto: 'Teclas' }), h('dl', { clase: 'ayuda-teclas' }, ...ORDENES.filter((o) => !/^(hab|con)[2-6]$/.test(o.id)).map((o) => h('div', {}, h('dt', {}, h('kbd', { texto: o.id === 'hab1' ? `${t('hab1')} a ${t('hab6')}` : o.id === 'con1' ? `${t('con1')} a ${t('con6')}` : t(o.id) })), h('dd', { texto: o.id === 'hab1' ? 'Talentos; repite para confirmar' : o.id === 'con1' ? 'Consumibles' : o.nombre }))))),
        bloque('Con el dedo', 'Toca para moverte, golpear o usar algo. Mantén el dedo sobre una casilla, un talento o un objeto para ver su ficha. Al apuntar, el primer toque enseña la zona y el segundo confirma. En las plantas de jefe, si las casillas son muy pequeñas, también se confirma cada paso con un segundo toque.'),
      ),
    ],
  });
}

function abreImportar(app: App, nav: Navega): void {
  const caja = h('textarea', { id: 'traer', rows: '6', spellcheck: 'false', autocomplete: 'off', 'data-inicial': true });
  const error = h('p', { clase: 'error', role: 'alert' });
  const d = abreDialogo({
    titulo: 'Importar una partida',
    intro: 'Pega el texto que copiaste en el menú de pausa.',
    contenido: [h('label', { for: 'traer', texto: 'Texto de la partida' }), caja, error],
    pie: [
      boton('Importar', () => void importa(caja.value).then(async (r) => {
        if ('error' in r) {
          error.textContent = r.error;
          return;
        }
        const antes = cargaPartida(app.almacen).partida;
        if (antes && !(await confirma('Sustituir la partida', `Tienes una partida en la planta ${antes.nivel.piso + 1}. Se perderá y seguirás la importada, en la planta ${r.partida.nivel.piso + 1}.`, 'Sustituir'))) return;
        if (!guardaPartida(app.almacen, r.partida, true)) {
          error.textContent = 'No hay sitio en el navegador para guardarla. La partida de antes sigue como estaba.';
          return;
        }
        d.cierra();
        nav.menu();
        app.avisa('Partida recuperada.');
      }), 'boton-principal'),
    ],
  });
}
/** Copia al portapapeles y lo avisa con `hecho`; si no se puede, enseña el texto para copiarlo a mano. */
export async function copiaTexto(app: App, t: string, hecho: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(t);
    app.avisa(hecho);
  } catch {
    abreDialogo({ titulo: 'Copia este texto', contenido: [h('textarea', { rows: '8', readonly: true, 'data-inicial': true, 'aria-label': 'Texto para copiar' }, t)] });
  }
}

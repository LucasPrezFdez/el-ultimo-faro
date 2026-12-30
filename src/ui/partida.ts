// Pantalla de juego: une motor, lienzo, sonido, entrada y paneles.
import { defSer, esJefe, habilidad, objeto } from '../datos/catalogo.ts';
import { GUARDIAS } from '../nucleo/guardias.ts';
import { conArticulo, describeHabilidad, describeIntencion, describeObjeto, esGratis, NOMBRE_ESTADO } from '../datos/textos.ts';
import { EQ } from '../nucleo/equilibrio.ts';
import { esPisoJefe } from '../nucleo/mapa.ts';
import { MAX_CONSUMIBLES, MAX_RELIQUIAS, type Juego } from '../nucleo/motor.ts';
import { dirDominante, distancia, esSolido, hayLinea, paso, VECINOS, xDe, yDe } from '../nucleo/rejilla.ts';
import { LADO, PLANTAS, T, type Accion, type Forma, type Habilidad, type Objeto, type Ser, type Suceso } from '../nucleo/tipos.ts';
import { alternaSilencio, type Ajustes } from './ajustes.ts';
import type { App } from './app.ts';
import { abreAyuda, abreOpciones, copiaTexto } from './menus.ts';
import { consejoPara } from './consejos.ts';
import { abreDialogo, confirma, hayDialogo, type Dialogo } from './dialogo.ts';
import { diaDe, fechaLarga, fechaLocal } from './dia.ts';
import { h, rellena } from './dom.ts';
import { avisoReservas, caminoHasta, enCombate, enemigosALaVista, quedaPorDescubrir, recogido, reservas, Ronda } from './exploracion.ts';
import { botonOpcion, estadosEl, fichaDeCasilla, fichaHabilidad, fichaObjeto, fichaPacto, iconoHabilidad, iconoObjeto, NOMBRE_HUECO } from './fichas.ts';
import { borraPartida, exporta, guardaPartida } from './guardado.ts';
import { anotaHeridas, type Herida } from './historial.ts';
import { Lienzo, type CapaPunteria } from './lienzo.ts';
import { fichaCasilla, leeEntorno, narra, NOMBRE_BIOMA, NOMBRE_FAROL, queIlumina, relativo, textoCamara, textoPagina, type FichaCasilla, type Linea } from './narrador.ts';
import { afectaSinApuntar, aliadoReal, amenazas, cifrasReales, danoLimpio, despertara, ordenaApuntado, porQue, preve, preveGolpe, previsionGolpe, protagonista, riesgo, soloHiere, textoDespertara, textoPrevision, urgencia, zonaPrevista, type Apuntable, type Prevision } from './prevision.ts';
import { abandona, anota, nuevosLogros } from './progreso.ts';
import { ordenDe, teclaDe, type Orden } from './teclas.ts';
import { conPunto, mayus, num, plural } from './texto.ts';
import { avanza, memoriaNueva, PASOS, recuerda } from './tutorial.ts';

type Punteria = { que: 'habilidad' | 'consumible'; i: number; def: Apuntable; nombre: string; validas: number[]; cursor: number; /** Casilla en la que ya se avisó de que no alcanza a nadie. */ avisado?: number };
type Modo = { t: 'normal' } | { t: 'punteria'; p: Punteria } | { t: 'examinar'; cursor: number };
/** Por debajo de este lado, en píxeles CSS, un toque en combate se confirma con otro. */
const RUMBO = new Map([[1, 'al este'], [-1, 'al oeste'], [LADO, 'al sur'], [-LADO, 'al norte']]);
const CASILLA_FINA = 30;
/** Turnos que se recuerda por dónde rondaba una patrulla que ya no se ve. */
const RECUERDO_RONDA = 8;
const DIR: Partial<Record<Orden, number>> = { arriba: -21, derecha: 1, abajo: 21, izquierda: -1 };
const espera = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export interface Salidas {
  menu: () => void;
  fin: (j: Juego, heridas: readonly Herida[]) => void;
  finTutorial: (a?: 'clases') => void;
}

export class PantallaPartida {
  el: HTMLElement;
  j: Juego;
  private app: App;
  private salidas: Salidas;
  private lienzo: Lienzo;
  private modo: Modo = { t: 'normal' };
  private encima = -1;
  private bitacora: Linea[] = [];
  private auto = 0; // cambia para cancelar un paseo automático
  private dialogo: Dialogo | null = null;
  private limpieza: (() => void)[] = [];
  private nombres = new Map<number, string>();
  private cerrada = false;
  private defs = new Map<number, string>();
  private heridas: Herida[] = [];
  /** Rasgos junto a los que ya se paró al explorar. */
  private dejados = new Set<number>();
  private ultimaVez = new Map<number, { p: number; nombre: string; alerta: number; turno: number }>();
  /** Consumibles por hueco: cada clase conserva el suyo aunque se gasten los de delante. */
  private bolsa: string[] = [];
  /** Casilla tocada que espera el segundo toque. */
  private marcada = -1;
  private piso = -1;
  private avisadoMuerte = false;
  private insiste = '';
  private tutorial: { i: number; m: ReturnType<typeof memoriaNueva> } | null;
  private ultimoMov = 0;
  private abierta = false;

  private canvas = h('canvas', { clase: 'tablero-lienzo', tabindex: '0', role: 'application', 'aria-label': 'Tablero. Usa las flechas para moverte y L para leer el entorno.', 'data-inicial': true });
  private z = {
    luz: h('div', { clase: 'luz' }),
    tanque: h('i', { clase: 'tanque-aceite' }),
    luzN: h('b', { clase: 'luz-numero' }),
    luzMax: h('span', { clase: 'luz-max' }),
    llama: h('span', { clase: 'llama' }),
    farol: h('div', { clase: 'farol-modos', role: 'group', 'aria-label': 'Farol' }),
    brillo: h('p', { clase: 'brillo' }),
    vida: h('div', { clase: 'vida' }),
    estados: h('div', { clase: 'zona-estados' }),
    cauterizar: h('div', { clase: 'zona-cauterizar' }),
    equipo: h('div', { clase: 'equipo' }),
    planta: h('div', { clase: 'planta' }),
    ficha: h('div', { clase: 'ficha' }),
    bitacora: h('div', { clase: 'bitacora' }),
    habs: h('div', { clase: 'habs', role: 'toolbar', 'aria-label': 'Talentos activos' }),
    cons: h('div', { clase: 'cons', role: 'toolbar', 'aria-label': 'Consumibles' }),
    previa: h('p', { clase: 'previa', 'aria-hidden': 'true' }),
    diario: h('button', { type: 'button', clase: 'ver-bitacora', 'aria-label': 'Bitácora', onclick: () => (this.para(), this.abreBitacora()) }, h('i', { 'aria-hidden': 'true' }), h('span', { 'aria-hidden': 'true', texto: 'Bitácora' })),
    ordenes: h('div', { clase: 'ordenes', role: 'toolbar', 'aria-label': 'Órdenes' }),
    jefe: h('div', { clase: 'jefe' }),
    guia: h('div', { clase: 'guia' }),
    subtitulos: h('div', { clase: 'subtitulos', 'aria-hidden': 'true' }),
    marco: h('div', { clase: 'ojo' }),
  };

  get esTutorial(): boolean {
    return !!this.tutorial;
  }
  constructor(app: App, j: Juego, salidas: Salidas, esTutorial = false) {
    this.app = app;
    this.j = j;
    this.salidas = salidas;
    this.tutorial = esTutorial ? { i: 0, m: memoriaNueva() } : null;
    const z = this.z;
    z.luz.append(
      h('div', { clase: 'tanque', 'aria-hidden': 'true' }, h('span', { clase: 'tanque-asa' }), h('span', { clase: 'tanque-tapa' }), h('div', { clase: 'tanque-vidrio' }, z.tanque, z.llama), h('span', { clase: 'tanque-base' })),
      h('div', { clase: 'luz-cifra' }, z.luzN, z.luzMax),
    );
    z.marco.append(this.canvas, z.subtitulos, z.diario);
    this.el = h(
      'main',
      { clase: `partida ${esTutorial ? 'partida-tutorial' : ''}` },
      h('h1', { clase: 'solo-lector', texto: 'Partida' }),
      h('p', { clase: 'gira', texto: 'Gira el móvil: el faro se juega de pie.' }),
      h('section', { clase: 'lado lado-izq', 'aria-label': 'Farol y estado' }, z.luz, z.farol, z.brillo, z.vida, z.cauterizar, z.estados, z.equipo),
      h('section', { clase: 'centro', 'aria-label': 'Planta' }, z.guia, z.jefe, h('div', { clase: 'hueco-tablero' }, z.marco)),
      h('section', { clase: 'mando', 'aria-label': 'Acciones' }, z.habs, z.cons, z.previa, z.ordenes),
      h('section', { clase: 'lado lado-der', 'aria-label': 'Planta y bitácora' }, z.planta, z.ficha, z.bitacora),
    );
    // Con el ratón el foco se queda en el tablero: si no, Intro repetiría el botón recién pulsado.
    this.el.addEventListener('mousedown', (e) => {
      if (!(e.target as Element).closest('button')) return;
      e.preventDefault();
      this.canvas.focus({ preventScroll: true });
    });
    this.lienzo = new Lienzo(this.canvas, app.ajustes);
    this.entrada();
  }

  /** Se llama cuando el elemento ya está en el documento. */
  empieza(): void {
    this.lienzo.redimensiona();
    let marco = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(marco);
      marco = requestAnimationFrame(() => {
        this.lienzo.redimensiona();
        this.pinta();
        this.mideHueco();
        this.marcaMas();
      });
    });
    ro.observe(this.z.marco);
    ro.observe(this.z.marco.parentElement!);
    this.mideHueco();
    for (const x of this.desplazables()) x.addEventListener('scroll', this.marcaMas, { passive: true });
    this.limpieza.push(() => {
      ro.disconnect();
      cancelAnimationFrame(marco);
    });
    this.recuerdaNombres();
    this.recuerdaVistos();
    const guardia = this.j.g.guardia ?? 0;
    this.apunta([
      { texto: `Planta ${this.j.nivel.piso + 1}. ${NOMBRE_BIOMA[this.j.nivel.bioma]}.`, tono: 'aviso' },
      ...(guardia ? [{ texto: `Guardia ${guardia}. ${reglasDe(guardia).join(' ')}`, tono: 'aviso' as const }] : []),
    ]);
    this.refresca();
    this.musica();
    if (this.j.eleccion) this.abreEleccion();
    if (this.tutorial) this.app.anuncia(this.textoGuia());
  }
  /** En vertical suele sobrar sitio bajo el círculo: ahí caben los avisos sin tapar el tablero. */
  private mideHueco(): void {
    const hueco = this.z.marco.parentElement!.getBoundingClientRect();
    this.el.dataset.hueco = hueco.bottom - this.z.marco.getBoundingClientRect().bottom >= 72 ? 'si' : 'no';
    document.documentElement.style.setProperty('--sobre-mando', `${Math.round(innerHeight - hueco.bottom)}px`);
  }
  private desplazables = (): HTMLElement[] => [this.z.ficha, ...this.el.querySelectorAll<HTMLElement>('.lado')];
  private porMarcar = 0;
  /** Sombra al pie de lo que sigue más abajo. */
  private marcaMas = (): void => {
    cancelAnimationFrame(this.porMarcar);
    this.porMarcar = requestAnimationFrame(() => {
      for (const x of this.desplazables()) x.classList.toggle('hay-mas', x.scrollHeight - x.scrollTop - x.clientHeight > 6);
    });
  };
  cierra(): void {
    this.cerrada = true;
    this.auto++;
    this.dialogo?.cierra();
    for (const f of this.limpieza) f();
    this.lienzo.destruye();
  }

  // ───────────── Acciones ─────────────

  private recuerdaNombres(): void {
    for (const s of this.j.g.seres) {
      this.defs.set(s.id, s.def);
      // Lo que el tablero oculta, la bitácora tampoco lo nombra.
      this.nombres.set(s.id, s.bando === 'enemigo' && this.j.ve(s) < 2 ? 'algo' : conArticulo(defSer(s.def).nombre));
    }
  }
  /** Dónde se vio por última vez a cada enemigo que ha salido de la vista. */
  private recuerdaVistos(): void {
    const j = this.j;
    if (this.piso !== j.nivel.piso) {
      this.piso = j.nivel.piso;
      this.ultimaVez.clear();
      this.dejados.clear();
    }
    const { ve } = j.vision();
    for (const s of j.enemigos()) if (j.ve(s)) this.ultimaVez.set(s.id, { p: s.p, nombre: j.ve(s) === 2 ? conArticulo(defSer(s.def).nombre) : (this.ultimaVez.get(s.id)?.nombre ?? 'algo'), alerta: s.alerta, turno: j.g.turno });
    for (const [id, u] of this.ultimaVez) {
      const s = j.ser(id);
      if (!s || (!j.ve(s) && ve[u.p])) this.ultimaVez.delete(id);
    }
    this.lienzo.recuerdos = [...this.recuerdos().keys()];
  }
  private recuerdos(): Map<number, string> {
    return new Map([...this.ultimaVez].filter(([id]) => !this.j.ve(this.j.ser(id)!)).map(([, u]) => [u.p, u.nombre]));
  }
  /** Dónde se vio a quienes no te habían descubierto y ya no se ven: los dormidos siguen ahí; las patrullas, un rato. */
  private dormidos(): number[] {
    const j = this.j;
    return [...this.ultimaVez].filter(([id, u]) => !j.ve(j.ser(id)!) && (u.alerta === 0 || (u.alerta === 1 && j.g.turno - u.turno < RECUERDO_RONDA))).map(([, u]) => u.p);
  }
  /** Lo que se sabe de una casilla, con lo que se recuerda de ella. */
  private ficha(p: number): FichaCasilla {
    const f = fichaCasilla(this.j, p);
    const quien = f.ser ? undefined : this.recuerdos().get(p);
    if (!quien) return f;
    return { ...f, banal: false, lineas: [`Aquí viste por última vez ${aQuien(quien)}.`, ...f.lineas] };
  }

  /** Punto único por el que pasan todas las jugadas. */
  actua(a: Accion): Suceso[] {
    const j = this.j;
    if (this.cerrada || j.g.estado !== 'jugando') return [];
    if (this.tutorial && a.t === 'bajar' && j.jug.p === j.nivel.salida) {
      this.tutorial.m.bajado = true;
      this.tutorial.i = avanza(this.tutorial.i, j, this.tutorial.m);
      if (this.tutorial.i < PASOS.length) {
        this.tutorial.m.bajado = false;
        this.app.avisa('Aún te queda algo por aprender aquí.');
        return [];
      }
      this.app.progreso.tutorial = true;
      this.app.celebra(nuevosLogros(this.app.progreso, null, hoy()));
      this.app.guardaProgreso();
      this.despideTutorial();
      return [];
    }
    this.app.cierraNota(this.el.dataset.hueco === 'no' && matchMedia('(max-width: 860px)').matches);
    this.recuerdaNombres();
    const previos = new Set(j.jug.estados.map((e) => e.e));
    this.modo = { t: 'normal' };
    if (this.marcada >= 0) this.marcada = this.encima = -1;
    this.cierraFicha();
    const vida = j.jug.vida;
    const desde = j.jug.p;
    const turno = j.g.turno + 1;
    const s = j.actua(a);
    const mal = s.find((x) => x.t === 'invalida');
    // Quedaba algo por elegir y su diálogo no está a la vista: se enseña ya.
    if (mal && j.eleccion && a.t !== 'elegir') {
      this.abreEleccion();
      return s;
    }
    if (mal && mal.t === 'invalida') {
      this.app.sonido.interfaz('error');
      // Chocar con un muro ya suena: no hace falta además un cartel.
      if (mal.motivo !== 'No se puede pasar') this.app.avisa(mal.motivo, '', 1800);
      else this.app.anuncia('No se puede pasar.');
      this.refresca();
      this.abreEleccion();
      return s;
    }
    for (const x of j.g.seres) {
      this.defs.set(x.id, x.def);
      if (x.bando === 'aliado' || j.ve(x) === 2) this.nombres.set(x.id, conArticulo(defSer(x.def).nombre));
    }
    anotaHeridas(this.heridas, s, vida, turno, (id) => this.defs.get(id));
    this.recuerdaVistos();
    const contado = narra(s, j, (id) => (id === -1 ? 'Tú' : (this.nombres.get(id) ?? 'algo')), previos);
    this.apunta(contado);
    // A quien no ve el tablero hay que decirle que el paso se ha dado y qué le espera.
    if (a.t === 'mover' && j.jug.p !== desde && !contado.length && this.auto % 2 === 0) this.app.anuncia(`Paso ${RUMBO.get(j.jug.p - desde) ?? 'dado'}.`);
    const amaga = j.g.estado === 'jugando' && j.g.turno >= turno ? riesgo(j) : null;
    if (amaga && amaga.pierde > 0 && !amaga.mata) this.app.anuncia(`Si te quedas aquí, pierdes ${amaga.pierde} de vida.`);
    const subt = this.app.sonido.sucesos(s, j);
    if (this.app.ajustes.subtitulos && subt.length) this.subtitula(subt);
    const animado = this.lienzo.anima(s, j).catch(() => undefined);
    if (this.tutorial) this.trasTutorial(s);
    else {
      this.app.celebra(anota(this.app.progreso, j.g, s, hoy()));
      this.app.guardaProgreso();
      if (j.g.estado === 'jugando') {
        if (!guardaPartida(this.app.almacen, j.g)) this.app.avisa('No hay sitio para guardar la partida. Expórtala desde el menú.', 'aviso-malo');
      } else borraPartida(this.app.almacen);
    }
    this.refresca(false);
    if (tactil()) this.lienzo.apunta(this.capa());
    // Tras gastar un consumible su hueco lo ocupa otro: el foco no puede quedarse ahí.
    if (a.t === 'consumir') this.fichaFija = null;
    if (a.t === 'consumir' && !hayDialogo()) this.canvas.focus({ preventScroll: true });
    this.musica();
    // Cast: `actua` ha podido cambiar el estado que TypeScript daba por fijo.
    if ((j.g.estado as string) !== 'jugando') {
      this.para();
      void animado.then(() => espera(700)).then(() => {
        if (this.cerrada) return;
        if (this.tutorial) this.repiteTutorial();
        else this.salidas.fin(j, this.heridas);
      });
    } else if (j.eleccion) {
      this.para();
      void Promise.race([animado, espera(900)]).then(() => !this.cerrada && this.abreEleccion());
    } else if (!this.rotulaHallazgo(s)) this.aconseja();
    return s;
  }

  /** Página o cámara: la bitácora ya lo cuenta al lector de pantalla; aquí solo se enseña. */
  private rotulaHallazgo(s: Suceso[]): boolean {
    for (const x of s) {
      if (x.t === 'pagina') this.app.rotula(textoPagina(x.n), 'aviso-pagina', 12000);
      else if (x.t === 'camara') this.app.rotula(textoCamara(x.tipo), 'aviso-camara', 6000);
      else continue;
      return true;
    }
    return false;
  }
  private trasTutorial(s: Suceso[]): void {
    const t = this.tutorial!;
    recuerda(t.m, s, this.j);
    const antes = t.i;
    t.i = avanza(t.i, this.j, t.m);
    if (t.m.sucesos.length) {
      const s2 = t.m.sucesos.splice(0);
      this.apunta(narra(s2, this.j, () => 'algo'));
      this.app.sonido.sucesos(s2, this.j);
      void this.lienzo.anima(s2, this.j).catch(() => undefined);
    }
    if (t.i !== antes) this.app.anuncia(this.textoGuia());
    else if (t.m.tocado && PASOS[t.i]?.id === 'esquivar') this.app.avisa('Te ha dado. Fíjate en el suelo: apártate de las casillas marcadas.');
  }
  private despideTutorial(): void {
    const sale = (a?: 'clases') => () => this.salidas.finTutorial(a);
    this.dialogo = abreDialogo({
      titulo: 'Ya conoces el oficio',
      intro: 'Lo que te llevas de esta planta:',
      cerrable: false,
      clase: 'papel dialogo-corto',
      contenido: [
        h('ul', { clase: 'reglas' }, ...['La luz sirve para ver, golpear y curarte. No la gastes toda en lo mismo.', 'Lee lo que va a hacer cada enemigo y sal de las casillas marcadas.', 'Apagar el farol deja sorprender, pero también te expone.', `Baja quince plantas y enciende la lámpara del fondo. El manual se abre ${tactil() ? 'desde el menú' : `con ${this.app.tecla('ayuda')}`} en cualquier momento.`].map((x) => h('li', { texto: x }))),
      ],
      pie: [h('button', { clase: 'boton boton-tinta', type: 'button', onclick: sale() }, 'Volver al menú'), h('button', { clase: 'boton boton-tinta-principal', type: 'button', 'data-inicial': true, onclick: sale('clases') }, 'Empezar una guardia')],
    });
  }
  private repiteTutorial(): void {
    this.dialogo = abreDialogo({ titulo: 'Se apaga la luz', intro: 'En una partida de verdad acabaría aquí. En el aprendizaje, no.', cerrable: false, contenido: [], pie: [h('button', { clase: 'boton boton-principal', type: 'button', 'data-inicial': true, onclick: () => this.salidas.finTutorial() }, 'Continuar')] });
  }
  private textoGuia(): string {
    const p = this.tutorial && PASOS[this.tutorial.i];
    return p ? `${p.titulo}. ${p.texto((o) => this.app.tecla(o as Orden), tactil())}` : '';
  }

  private aconseja(): void {
    if (!this.app.ajustes.consejos || this.tutorial) return;
    const c = consejoPara(this.j, this.app.progreso.consejos);
    if (!c) return;
    this.app.progreso.consejos.push(c.id);
    this.app.guardaProgreso();
    this.para();
    this.app.avisa(c.texto, 'aviso-consejo', 7000);
  }

  private musica(): void {
    this.app.sonido.ambiente(this.j.nivel.bioma, !!this.j.jefeVivo(), this.j.oscuro() ? 0 : Math.max(0.15, this.j.jug.luz / this.j.luzMax()));
  }
  private subtitula(l: string[]): void {
    this.z.subtitulos.textContent = l.slice(0, 3).join(' · ');
    const el = this.z.subtitulos;
    const t = el.textContent;
    setTimeout(() => el.textContent === t && (el.textContent = ''), 2200);
  }

  // ───────────── Elecciones ─────────────

  private abreEleccion(): void {
    const e = this.j.eleccion;
    if (!e || this.dialogo || this.cerrada) return;
    const elige = (i: number) => {
      const antes = this.dialogo;
      this.dialogo = null;
      antes?.cierra();
      this.app.sonido.interfaz('elegir');
      this.actua({ t: 'elegir', i });
      if (!this.dialogo && !this.j.eleccion) this.canvas.focus({ preventScroll: true });
    };
    // Al decidir qué se deja, lo nuevo va delante para poder comparar.
    const llega = this.loNuevo();
    const eq = !llega && (e.tipo === 'botin' || e.tipo === 'mercader') ? this.comparacion(e.opciones.flatMap((o) => (o.ref?.tipo === 'objeto' && o.disponible ? [o.ref.id] : []))) : null;
    // Dejar uno u otro de dos iguales es la misma decisión: sale una vez.
    const distintas = e.opciones.map((o, i) => ({ o, i })).filter(({ o, i }) => !llega || !o.ref || e.opciones.findIndex((x) => x.ref?.id === o.ref!.id) === i);
    const botones = distintas.map(({ o, i }, k) => botonOpcion(o, k, () => elige(i), (x) => cifrasReales(this.j, x), danoLimpio(this.j), aliadoReal(this.j)));
    // Irse sin más queda siempre a la vista, en el pie, y es lo que hace Escape.
    const sale = e.opciones.length > 1 && /^(nada|volver)$/.test(e.opciones.at(-1)!.accion.t);
    this.dialogo = abreDialogo({
      titulo: e.titulo,
      intro: e.texto.replace(/^(Póntelo|Quédatelo) o fúndelo/, 'Se puede guardar o fundir'),
      clase: `papel dialogo-eleccion eleccion-${e.tipo}`,
      cerrable: false,
      permanente: true,
      ...(sale ? { escape: () => elige(e.opciones.length - 1) } : {}),
      contenido: [llega ? h('section', { clase: 'lo-nuevo' }, h('h3', { clase: 'grupo-titulo', texto: 'Lo nuevo' }), fichaObjeto(llega, danoLimpio(this.j), aliadoReal(this.j))) : null, h('div', { clase: 'opciones' }, ...botones.slice(0, sale ? -1 : undefined)), eq],
      pie: [h('p', { clase: 'pista', texto: `Vida ${this.j.jug.vida}/${this.j.vidaMax()} · Luz ${num(this.j.jug.luz)}/${this.j.luzMax()} · ${plural(this.j.jug.perlas, 'perla')}` }), h('button', { type: 'button', clase: 'boton boton-menor', onclick: () => abreAyuda(this.app) }, 'Ayuda'), sale ? botones.at(-1)! : null],
    });
  }
  /** El objeto que entra cuando toca elegir cuál se deja. */
  private loNuevo(): string | undefined {
    const e = this.j.eleccion;
    for (const { accion: a } of e?.opciones ?? []) {
      if (a.t === 'equipar' && a.sustituye !== undefined) return a.id;
      if (a.t === 'comprar' && a.sustituye !== undefined && e!.rasgo !== undefined) return this.j.nivel.rasgos[e!.rasgo]?.venta?.[a.i]?.objeto;
    }
    return undefined;
  }
  /** Al cerrar un panel vuelve la elección que hubiera quedado pendiente detrás. */
  private alCerrarPanel = (): void => {
    this.dialogo = null;
    // Se espera a que acabe el clic: puede que además se salga al menú.
    queueMicrotask(() => this.abreEleccion());
  };
  /** Lo que llevas ahora en los huecos que cambiarían. */
  private comparacion(ids: string[]): HTMLElement | null {
    const j = this.j.jug;
    const huecos = new Set(ids.map((i) => objeto(i).hueco));
    const l = ([['arma', j.arma], ['abrigo', j.abrigo], ['farol', j.farolObj]] as const).filter(([k, v]) => huecos.has(k) && v).map(([, v]) => v!);
    if (huecos.has('reliquia') && j.reliquias.length >= MAX_RELIQUIAS) l.push(...j.reliquias);
    if (!l.length) return null;
    return h('details', { clase: 'llevas', open: l.length === 1 }, h('summary', { texto: 'Lo que llevas ahora' }), ...l.map((x) => fichaObjeto(x)));
  }

  // ───────────── Entrada ─────────────

  private entrada(): void {
    const tecla = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || hayDialogo()) return;
      this.pulsa(e);
    };
    window.addEventListener('keydown', tecla);
    this.limpieza.push(() => window.removeEventListener('keydown', tecla));

    const c = this.canvas;
    let largo = 0;
    let gastado = false;
    c.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      this.pasaPor(this.lienzo.casillaEn(e.clientX, e.clientY));
    });
    c.addEventListener('pointerleave', () => this.pasaPor(-1));
    c.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') {
        gastado = false;
        const p = this.lienzo.casillaEn(e.clientX, e.clientY);
        largo = window.setTimeout(() => {
          gastado = true;
          this.examinado(p);
          this.abreFicha(p);
        }, 420);
      }
    });
    const suelta = () => clearTimeout(largo);
    c.addEventListener('pointercancel', suelta);
    c.addEventListener('pointerup', (e) => {
      suelta();
      if (e.button > 0 || gastado) return;
      if (this.abierta) return this.cierraFicha();
      const p = this.lienzo.casillaEn(e.clientX, e.clientY);
      if (p >= 0) this.toca(p, e.pointerType === 'touch');
    });
    c.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      if (this.modo.t !== 'normal') this.sal();
    });
  }

  private pulsa(e: KeyboardEvent): void {
    const boton = document.activeElement instanceof HTMLButtonElement ? document.activeElement : null;
    const t = teclaDe(e);
    const m = this.modo;
    // Apuntando o examinando, Intro confirma aunque el foco esté en otro botón; en «Cancelar», cancela.
    if (boton && (t === ' ' || (t === 'enter' && (m.t === 'normal' || boton.dataset.foco === 'cancelar')))) return;
    if (t === 'escape') {
      e.preventDefault();
      if (this.abierta) this.cierraFicha();
      else if (m.t !== 'normal') this.sal();
      else if (this.auto % 2) this.auto++;
      else this.pausa();
      return;
    }
    if (t === 'enter') {
      if (m.t === 'punteria') {
        e.preventDefault();
        this.confirma();
      } else if (m.t === 'examinar') {
        e.preventDefault();
        if (previsionGolpe(this.j, m.cursor)) this.actua({ t: 'golpear', a: m.cursor });
        else this.sal();
      }
      return;
    }
    const o = ordenDe(this.app.ajustes.teclas, t);
    if (!o) return;
    e.preventDefault();
    const d = DIR[o];
    if (d !== undefined) {
      if (m.t === 'punteria') return this.mueveCursor(d);
      if (m.t === 'examinar') {
        const q = paso(m.cursor, d);
        if (q >= 0) this.examina(q);
        return;
      }
      this.para();
      if (e.repeat && (enCombate(this.j).length || performance.now() - this.ultimoMov < 110)) return;
      this.ultimoMov = performance.now();
      this.mueve(d);
      return;
    }
    if (e.repeat) return;
    this.orden(o);
  }

  orden(o: Orden): void {
    const j = this.j;
    if (o !== 'explorar') this.para();
    if (o.startsWith('hab')) return this.usaHabilidad(this.activas()[Number(o[3]) - 1] ?? -1);
    if (o.startsWith('con')) return this.usaConsumible(Number(o[3]) - 1);
    switch (o) {
      case 'esperar':
        this.actua({ t: 'esperar' });
        break;
      case 'golpear':
        this.golpea();
        break;
      case 'farol':
        this.actua({ t: 'farol', modo: j.jug.farol === 0 ? 2 : ((j.jug.farol - 1) as 0 | 1) });
        break;
      case 'cauterizar':
        this.actua({ t: 'cauterizar' });
        break;
      case 'bajar':
        if (j.jug.p === j.nivel.salida || !j.nivel.explorado[j.nivel.salida]) this.actua({ t: 'bajar' });
        else void this.paseaA(j.nivel.salida);
        break;
      case 'explorar':
        if (this.auto % 2) this.para();
        else void this.explora();
        break;
      case 'examinar':
        if (this.modo.t === 'examinar') this.sal();
        else {
          const cerca = protagonista(j) ?? j.enemigos().find((s) => j.ve(s) > 0);
          this.examina(cerca?.p ?? j.jug.p);
        }
        break;
      case 'leer': {
        const t = leeEntorno(j);
        // El foco va al texto: el lector de pantalla lo lee desde ahí, una vez.
        this.dialogo = abreDialogo({ titulo: 'A tu alrededor', contenido: [h('p', { clase: 'lectura', tabindex: '0', 'data-inicial': true, texto: t })], clase: 'dialogo-corto', alCerrar: this.alCerrarPanel });
        break;
      }
      case 'equipo':
        this.abreEquipo();
        break;
      case 'registro':
        this.abreBitacora();
        break;
      case 'ayuda':
        abreAyuda(this.app);
        break;
      case 'silencio': {
        const mudo = alternaSilencio(this.app.ajustes);
        this.app.guardaAjustes();
        this.app.avisa(mudo ? 'Sonido apagado' : 'Sonido encendido', '', 1200);
        break;
      }
    }
  }

  /** Primera pulsación: señala a quién alcanza el golpe básico. La segunda, o Intro, golpea. */
  private golpea(): void {
    const j = this.j;
    const m = this.modo;
    if (m.t === 'examinar' && previsionGolpe(j, m.cursor)) return void this.actua({ t: 'golpear', a: m.cursor });
    const l = j.golpeables();
    if (!l.length) {
      this.app.sonido.interfaz('error');
      const n = j.alcanceGolpe();
      this.app.avisa(n > 1 ? `Tu golpe no alcanza a nadie: llega a ${n} casillas, solo en línea recta.` : 'No hay enemigos pegados a ti.', '', 2200);
      return;
    }
    const manda = protagonista(j);
    const s = manda && l.includes(manda) && urgencia(j, manda) === 3 ? manda : [...l].sort((a, b) => urgencia(j, b) - urgencia(j, a) || a.vida - b.vida)[0]!;
    this.examina(s.p, `${tactil() ? 'Tu golpe' : 'Intro golpea'}: ${textoPrevision(preveGolpe(j, s.p)!)}.`);
  }
  private mueve(d: number): void {
    const p = paso(this.j.jug.p, d);
    if (p >= 0) void this.pisaCon(p);
  }
  /** Entrar a sabiendas en una sima se confirma: es una decisión grande. */
  private async pisaCon(p: number): Promise<void> {
    const j = this.j;
    if (j.nivel.terreno[p] === T.sima && j.nivel.explorado[p]) {
      this.para();
      const n = 8 + j.nivel.piso;
      if (!(await confirma('Saltar a la sima', `Caes a la planta siguiente: pierdes ${n} de vida y no eliges talento.`, 'Saltar', 'Quedarse'))) return;
    }
    this.actua({ t: 'mover', a: p });
  }

  /** Índices en `habilidades` de las activas, en el orden de la barra. */
  private activas(): number[] {
    return this.j.jug.habilidades.flatMap((x, i) => (habilidad(x.id).tipo === 'activa' ? [i] : []));
  }
  private usaHabilidad(i: number): void {
    if (i < 0) return;
    if (this.modo.t === 'punteria' && this.modo.p.que === 'habilidad' && this.modo.p.i === i) return this.confirma();
    const no = this.j.impedimento(i);
    const d: Habilidad = this.j.hab(i);
    if (no) {
      this.app.sonido.interfaz('error');
      this.app.avisa(`${d.nombre}: ${no.toLowerCase()}`, '', 1800);
      return;
    }
    this.prepara('habilidad', i, d);
  }
  /** Los iguales comparten hueco y nadie ocupa el que se vacía hasta que llega algo nuevo: repetir la tecla nunca gasta otra cosa. */
  private ordenaBolsa(): void {
    const lleva = this.j.jug.consumibles;
    this.bolsa = Array.from({ length: MAX_CONSUMIBLES }, (_, k) => (lleva.includes(this.bolsa[k]!) ? this.bolsa[k]! : ''));
    for (const id of new Set(lleva)) if (!this.bolsa.includes(id)) this.bolsa[this.bolsa.indexOf('')] = id;
  }
  private usaConsumible(hueco: number): void {
    const id = this.bolsa[hueco];
    if (!id) {
      this.app.sonido.interfaz('error');
      this.app.avisa('Ese hueco está vacío.', '', 1200);
      return;
    }
    const m = this.modo;
    if (m.t === 'punteria' && m.p.que === 'consumible' && this.j.jug.consumibles[m.p.i] === id) return this.confirma();
    this.prepara('consumible', this.j.jug.consumibles.indexOf(id), objeto(id));
  }
  private prepara(que: 'habilidad' | 'consumible', i: number, d: Habilidad | Objeto): void {
    const f: Forma = d.forma ?? 'yo';
    const validas = this.j.apuntables(d);
    // Lo que hiere sin apuntar también se enseña antes de gastarlo.
    if (f === 'yo' && !afectaSinApuntar(d)) {
      this.actua(que === 'habilidad' ? { t: 'habilidad', i, a: this.j.jug.p } : { t: 'consumir', i, a: this.j.jug.p });
      return;
    }
    if (!validas.length) {
      this.app.sonido.interfaz('error');
      this.app.avisa(f === 'ser' ? `${d.nombre}: no hay ningún enemigo a su alcance` : `${d.nombre}: no hay dónde usarlo`, '', 1800);
      return;
    }
    const cursor = ordenaApuntado(this.j, d, validas, que)[0]!;
    this.fichaFija = null; // la previsión manda sobre la ficha del botón pulsado
    this.modo = { t: 'punteria', p: { que, i, def: d, nombre: d.nombre, validas, cursor } };
    this.app.sonido.interfaz('elegir');
    this.app.anuncia(`${d.nombre}. ${this.describeApunte()}`);
    this.refresca();
  }
  private describeApunte(): string {
    if (this.modo.t !== 'punteria') return '';
    const { def, cursor, que } = this.modo.p;
    const zona = this.j.casillas(def, cursor);
    const d = preve(this.j, def, zona, que);
    const l = this.alcanzados(this.modo.p).map((s) => {
      const r = d.get(s.p);
      return `${this.j.ve(s) === 2 ? defSer(s.def).nombre : 'un bulto'}${r ? `, ${textoPrevision(r)}` : ''}`;
    });
    const donde = relativo(this.j.jug.p, cursor);
    const hacia = def.forma === 'linea' || def.forma === 'cono' ? `Hacia ${donde.replace(/^una casilla (a )?/, '')}` : `Apunta a ${donde}`;
    return `${hacia}. ${l.length ? `Alcanza: ${l.join('; ')}.` : 'No alcanza a nadie.'} ${textoDespertara(despertara(this.j, def, zona, que))}`.trim();
  }
  /** Enemigos a la vista dentro de lo que se apunta. */
  private alcanzados(p: Punteria): Ser[] {
    return zonaPrevista(this.j, p.def, this.j.casillas(p.def, p.cursor)).flatMap((q) => {
      const s = this.j.serEn(q);
      return s?.bando === 'enemigo' && this.j.ve(s) > 0 ? [s] : [];
    });
  }
  private mueveCursor(d: number): void {
    if (this.modo.t !== 'punteria') return;
    const p = this.modo.p;
    const f = p.def.forma;
    if (f === 'linea' || f === 'cono') {
      const q = paso(this.j.jug.p, d);
      if (p.validas.includes(q)) p.cursor = q;
    } else {
      // La válida más cercana en esa dirección, prefiriendo la que no se desvía.
      const [dx, dy] = [Math.sign(d % 21), Math.sign(d - (d % 21))];
      const mide = (q: number) => {
        const ax = xDe(q) - xDe(p.cursor);
        const ay = yDe(q) - yDe(p.cursor);
        const avance = ax * dx + ay * dy;
        return avance <= 0 ? Infinity : avance + 2.2 * Math.abs(dx ? ay : ax);
      };
      const mejor = p.validas.filter((q) => mide(q) < Infinity).sort((a, b) => mide(a) - mide(b))[0];
      if (mejor !== undefined) p.cursor = mejor;
    }
    this.app.sonido.interfaz('mover');
    this.app.anuncia(this.describeApunte());
    this.refresca();
  }
  private confirma(): void {
    if (this.modo.t !== 'punteria') return;
    const p = this.modo.p;
    const { que, i, cursor } = p;
    if (soloHiere(p.def) && p.avisado !== cursor && !this.alcanzados(p).length) {
      p.avisado = cursor;
      this.app.sonido.interfaz('error');
      this.app.avisa(`${p.nombre} no alcanza a nadie a la vista. Confirma otra vez para ${que === 'habilidad' ? 'usarlo' : 'gastarlo'} igualmente.`, '', 3200);
      return;
    }
    this.actua(que === 'habilidad' ? { t: 'habilidad', i, a: cursor } : { t: 'consumir', i, a: cursor });
  }
  /** Casilla válida a la que equivale apuntar con el puntero a p. */
  private objetivoDe(p: number): number {
    if (this.modo.t !== 'punteria') return -1;
    const { validas, def } = this.modo.p;
    if (def.forma === 'linea' || def.forma === 'cono') {
      if (p === this.j.jug.p) return -1;
      const q = paso(this.j.jug.p, dirDominante(this.j.jug.p, p));
      return validas.includes(q) ? q : -1;
    }
    if (def.forma === 'nova' || (def.forma ?? 'yo') === 'yo') return this.j.jug.p;
    return validas.includes(p) ? p : -1;
  }
  private sal(): void {
    this.app.anuncia(this.modo.t === 'punteria' ? 'Dejas de apuntar.' : 'Dejas de examinar.');
    this.modo = { t: 'normal' };
    this.app.sonido.interfaz('cancelar');
    this.refresca();
  }
  private examina(p: number, antes = ''): void {
    this.modo = { t: 'examinar', cursor: p };
    this.examinado(p);
    const f = this.ficha(p);
    this.app.anuncia([antes, relativo(this.j.jug.p, p), f.titulo, f.ser && f.legible ? `Vida ${f.ser.vida} de ${f.ser.vidaMax}. ${f.ser.bando === 'enemigo' && f.ser.alerta === 2 ? describeIntencion(this.j, f.ser) : ''}` : '', ...f.lineas].map((x) => mayus(conPunto(x.trim()))).filter(Boolean).join(' '));
    this.refresca();
  }
  /** El tutorial comprueba que se ha leído una intención. */
  private examinado(p: number): void {
    const t = this.tutorial;
    const s = p >= 0 ? this.j.serEn(p) : undefined;
    if (!t || !s || s.bando !== 'enemigo' || this.j.ve(s) !== 2 || s.alerta < 2 || PASOS[t.i]?.id !== 'intencion') return;
    t.m.examinado = true;
    const antes = t.i;
    t.i = avanza(t.i, this.j, t.m);
    if (t.i !== antes) {
      this.app.anuncia(this.textoGuia());
      this.pintaGuia();
    }
  }

  private pasaPor(p: number): void {
    if (p === this.encima) return;
    this.encima = p;
    if (this.modo.t === 'punteria') {
      const q = this.objetivoDe(p);
      if (q >= 0) this.modo.p.cursor = q;
    } else if (this.modo.t === 'examinar' && p >= 0) this.modo = { t: 'normal' };
    this.examinado(p);
    this.pinta();
    this.pintaFicha();
  }
  /** Clic o toque en el tablero. */
  private toca(p: number, dedo: boolean): void {
    const j = this.j;
    const paseando = this.auto % 2 === 1;
    this.para();
    if (j.eleccion) return this.abreEleccion();
    if (paseando) return;
    if (this.modo.t === 'punteria') {
      const q = this.objetivoDe(p);
      if (q < 0) return this.sal();
      if (dedo && q !== this.modo.p.cursor) {
        this.modo.p.cursor = q;
        this.app.anuncia(this.describeApunte());
        return this.refresca();
      }
      this.modo.p.cursor = q;
      return this.confirma();
    }
    this.modo = { t: 'normal' };
    // Con casillas más finas que la yema, en combate el primer toque señala y el segundo actúa.
    if (dedo && this.lienzo.ladoCss < CASILLA_FINA && this.marcada !== p && enCombate(j).length) {
      this.marcada = this.encima = p;
      this.examinado(p);
      this.app.anuncia(this.previa());
      return this.refresca();
    }
    if (p === j.jug.p) {
      this.actua(p === j.nivel.salida && !j.jefeVivo() ? { t: 'bajar' } : { t: 'esperar' });
      return;
    }
    const s = j.serEn(p);
    if (s?.bando === 'enemigo' && j.golpeables().includes(s)) {
      this.actua({ t: 'golpear', a: p });
      return;
    }
    // En diagonal el golpe a distancia no llega: se explica antes de acercarse.
    const clave = `${j.g.turno}:${p}`;
    if (s?.bando === 'enemigo' && this.enDiagonal(s) && this.insiste !== clave) {
      this.insiste = clave;
      this.app.avisa('Tu golpe solo llega en línea recta: colócate en su fila o en su columna. Púlsalo otra vez para acercarte.', '', 3600);
      return;
    }
    if (VECINOS[j.jug.p]!.includes(p)) {
      void this.pisaCon(p);
      return;
    }
    void this.paseaA(p);
  }

  /** A tiro por distancia, pero fuera de la fila y la columna. */
  private enDiagonal(s: Ser): boolean {
    const j = this.j;
    return j.ve(s) > 0 && j.alcanceGolpe() > 1 && distancia(s.p, j.jug.p) <= j.alcanceGolpe() && !j.golpeables().includes(s) && hayLinea(j.nivel, j.jug.p, s.p);
  }

  // ───────────── Paseos automáticos ─────────────
  // `auto` impar = hay un paseo en marcha; cualquier cambio lo cancela.

  private para(): void {
    if (this.auto % 2) this.auto++;
  }
  private async pasea(siguiente: () => number | string, explora = false): Promise<void> {
    if (this.auto % 2) this.auto++;
    const ficha = ++this.auto;
    this.modo = { t: 'normal' };
    const ms = this.app.ajustes.movimientoReducido ? 60 : 130 / this.app.ajustes.velocidad;
    let vistos = new Set(enemigosALaVista(this.j));
    let pelea = new Set(enCombate(this.j));
    for (let n = 0; this.auto === ficha && n < 300; n++) {
      const p = siguiente();
      if (typeof p === 'string') {
        if (p) this.app.avisa(p, '', Math.max(2200, p.length * 45));
        break;
      }
      const vida = this.j.jug.vida;
      const suelo = this.j.nivel.suelo;
      const antes = reservas(this.j);
      const piso = this.j.nivel.piso;
      const s = this.actua({ t: 'mover', a: p });
      const cosa = explora ? recogido(suelo, this.j, s) : '';
      // Una página o una cámara ya traen su propio rótulo.
      const hallazgo = s.some((x) => x.t === 'pagina' || x.t === 'camara');
      const aviso = explora && this.j.nivel.piso === piso ? avisoReservas(antes, this.j) : '';
      if ((cosa || aviso) && !hallazgo) this.app.avisa(`${cosa ? `Recoges ${cosa}. ` : ''}${aviso || 'Te detienes.'}`, '', aviso ? 4000 : 2200);
      if (this.auto !== ficha || cosa || aviso || hallazgo) break;
      if (!s.length || s.some((x) => x.t === 'invalida' || x.t === 'baja') || this.j.eleccion || this.j.g.estado !== 'jugando') break;
      if (s.some((x) => x.t === 'golpe' && x.de === -1)) break;
      const porque = this.j.jug.vida < vida ? 'Has perdido vida.' : s.some((x) => x.t === 'golpe') ? 'Hay pelea cerca.' : s.some((x) => x.t === 'marea' && x.inicio) ? 'La marea empieza a subir.' : '';
      if (porque) {
        // En plena pelea cada paso ya es cosa tuya: no hace falta explicarlo.
        if (!pelea.size) this.app.avisa(`${porque} Te detienes.`);
        break;
      }
      const ahora = new Set(enemigosALaVista(this.j));
      const nuevo = [...ahora].find((id) => !vistos.has(id));
      if (nuevo !== undefined) {
        this.app.avisa(`${this.presenta(this.j.ser(nuevo)!)} Te detienes.`);
        break;
      }
      vistos = ahora;
      const contra = new Set(enCombate(this.j));
      if ([...contra].some((id) => !pelea.has(id))) {
        this.app.avisa('Te han descubierto. Te detienes.');
        break;
      }
      pelea = contra;
      await espera(ms);
    }
    if (this.auto === ficha) this.auto++;
    if (!this.cerrada) this.refresca();
  }
  private presenta(s: Ser): string {
    if (this.j.ve(s) < 2) return s.alerta < 2 ? 'Hay un bulto en la oscuridad.' : 'Algo se mueve en la oscuridad.';
    const n = conArticulo(defSer(s.def).nombre);
    return s.alerta < 2 ? `Ves ${aQuien(n)}, y aún no te ha descubierto.` : `Aparece ${n}.`;
  }
  private paseaA(meta: number): Promise<void> {
    const c = caminoHasta(this.j, meta, true);
    if (!c?.length) {
      const n = this.j.nivel;
      const alcanzable = !esSolido(n.terreno[meta]!) || this.j.rasgoEn(meta) >= 0;
      this.app.avisa(!n.explorado[meta] ? 'Aún no conoces ese lugar.' : alcanzable && quedaPorDescubrir(this.j) ? `Aún no conoces el camino. Explora un poco más${tactil() ? '' : ` (${this.app.tecla('explorar')})`}.` : 'No hay camino hasta ahí.', '', 2600);
      return Promise.resolve();
    }
    const combate = enCombate(this.j).length > 0;
    let dados = 0;
    return this.pasea(() => {
      // Con enemigos delante, cada clic es un solo paso.
      if (this.j.jug.p === meta || (combate && dados > 0)) return '';
      const k = caminoHasta(this.j, meta, true);
      if (!k?.length || (this.j.rasgoEn(meta) >= 0 && this.j.nivel.rasgos[this.j.rasgoEn(meta)]!.usado && k.length === 1)) return '';
      if (this.j.nivel.terreno[k[0]!] === T.sima) return '';
      dados++;
      return k[0]!;
    });
  }
  private explora(): Promise<void> {
    const ronda = new Ronda();
    return this.pasea(() => {
      const e = ronda.siguiente(this.j, this.dejados, this.dormidos());
      if (!('alto' in e)) return e.paso;
      // Al insistir se sigue explorando sin volver a pararse aquí.
      if (e.rasgo !== undefined) this.dejados.add(e.rasgo);
      return e.alto;
    }, true);
  }

  // ───────────── Pintado de paneles ─────────────

  private capa(): CapaPunteria | undefined {
    const j = this.j;
    const m = this.modo;
    const senala = this.tutorial ? PASOS[this.tutorial.i]?.senala : undefined;
    if (m.t === 'punteria') {
      const zona = j.casillas(m.p.def, m.p.cursor);
      return { validas: m.p.validas, zona: zonaPrevista(j, m.p.def, zona), cursor: m.p.cursor, dano: cifras(preve(j, m.p.def, zona, m.p.que)) };
    }
    if (m.t === 'examinar') {
      const g = preveGolpe(j, m.cursor);
      return { validas: [], zona: g ? [m.cursor] : [], cursor: m.cursor, ...(g ? { dano: cifras(new Map([[m.cursor, g]])) } : {}) };
    }
    if (this.encima >= 0 && !j.eleccion) {
      const g = preveGolpe(j, this.encima);
      if (g) return { validas: [], zona: [this.encima], cursor: this.encima, dano: cifras(new Map([[this.encima, g]])) };
      const c = this.auto % 2 ? null : caminoHasta(j, this.encima, true);
      return { validas: senala !== undefined ? [senala] : [], zona: [], cursor: this.encima, ...(c ? { camino: c } : {}) };
    }
    // Con el dedo no se puede pasar por encima: lo que quitaría tu golpe va escrito sobre cada uno.
    const golpes = new Map<number, Prevision>();
    if (tactil() && !j.eleccion && j.g.estado === 'jugando')
      for (const s of j.golpeables()) {
        const g = j.ve(s) > 0 ? preveGolpe(j, s.p) : null;
        if (g) golpes.set(s.p, g);
      }
    if (golpes.size) return { validas: senala !== undefined ? [senala] : [], zona: [], cursor: -1, dano: cifras(golpes) };
    return senala !== undefined ? { validas: [senala], zona: [], cursor: -1 } : undefined;
  }
  /** Resumen de lo señalado para quien no tiene la ficha a la vista. */
  private previa(): string {
    const j = this.j;
    if (this.modo.t === 'punteria') {
      const { def, cursor, que } = this.modo.p;
      const zona = j.casillas(def, cursor);
      const d = preve(j, def, zona, que);
      const l = this.alcanzados(this.modo.p);
      const uno = l[0];
      const r = uno && d.get(uno.p);
      const estados = l.length ? (def.efectos ?? []).flatMap((e) => (e.t === 'estado' && e.a !== 'yo' ? [`${NOMBRE_ESTADO[e.e]} ${e.turnos}`] : [])) : [];
      return [
        uno ? `${j.ve(uno) === 2 ? defSer(uno.def).nombre : 'Un bulto'}: ${r ? textoPrevision(r) : 'sin daño'}${l.length > 1 ? ` y ${l.length - 1} más` : ''}` : 'No alcanza a nadie',
        estados.join(', '),
        textoDespertara(despertara(j, def, zona, que)).replace(/\.$/, ''),
        que === 'habilidad' ? `${j.costeHab(def as Habilidad)} de luz` : '',
        esGratis(def) ? 'no gasta turno' : '',
      ].filter(Boolean).join(' · ');
    }
    if (this.marcada < 0) return '';
    const s = j.serEn(this.marcada);
    const g = preveGolpe(j, this.marcada);
    const que = s?.bando === 'enemigo' && j.ve(s) > 0 ? `${j.ve(s) === 2 ? defSer(s.def).nombre : 'Un bulto'}: ${g ? `tu golpe hace ${textoPrevision(g)}` : 'acercarte'}` : this.marcada === j.jug.p ? 'Esperar un turno' : 'Moverte ahí';
    return `${que}. Toca otra vez para confirmar.`;
  }
  /** Centro en pantalla de una casilla, para las pruebas automáticas. */
  centroDe(p: number): { x: number; y: number } | null {
    const r = this.canvas.getBoundingClientRect();
    const l: [number, number][] = [];
    for (let y = r.top + 1; y < r.bottom; y += 3) for (let x = r.left + 1; x < r.right; x += 3) if (this.lienzo.casillaEn(x, y) === p) l.push([x, y]);
    return l.length ? { x: l.reduce((s, q) => s + q[0], 0) / l.length, y: l.reduce((s, q) => s + q[1], 0) / l.length } : null;
  }
  private pinta(): void {
    const c = this.capa();
    if (c) this.lienzo.muestra(this.j, c);
    else this.lienzo.muestra(this.j);
  }

  /** `tablero` = false cuando ya lo está animando el lienzo. */
  refresca(tablero = true): void {
    if (this.cerrada) return;
    const j = this.j;
    const g = j.jug;
    const z = this.z;
    if (tablero || this.modo.t !== 'normal') this.pinta();
    const lm = j.luzMax();
    const vm = j.vidaMax();
    const nivel = Math.max(0, Math.min(1, g.luz / lm));
    this.el.style.setProperty('--luz', String(nivel));
    this.el.style.setProperty('--farol', String(g.farol));
    this.el.dataset.farol = String(g.farol);
    this.el.dataset.oscuro = j.oscuro() ? 'si' : 'no';
    z.luz.classList.toggle('luz-baja', nivel < 0.25);
    z.luzN.textContent = num(g.luz);
    z.luzMax.textContent = ` / ${lm}`;
    z.luz.setAttribute('role', 'meter');
    z.luz.setAttribute('aria-label', 'Luz');
    z.luz.setAttribute('aria-valuemin', '0');
    z.luz.setAttribute('aria-valuemax', String(lm));
    z.luz.setAttribute('aria-valuenow', String(Math.floor(g.luz)));

    rellena(z.farol, `${g.farol}`, () =>
      ([0, 1, 2] as const).map((m) =>
        h('button', { type: 'button', clase: 'farol-modo', 'data-foco': `farol${m}`, 'aria-pressed': String(g.farol === m), title: m ? `Alcance ${EQ.farolRadio[m]}. Gasta ${EQ.farolGasto[m]!.toLocaleString('es-ES')} por turno.` : 'Sin gasto. A oscuras.', onclick: () => (this.para(), this.actua({ t: 'farol', modo: m })) }, NOMBRE_FAROL[m].charAt(0).toUpperCase() + NOMBRE_FAROL[m].slice(1)),
      ),
    );
    const alumbra = queIlumina(j);
    rellena(z.brillo, alumbra, () => [alumbra ? `Te ilumina ${alumbra}` : 'Estás a oscuras']);
    z.brillo.title = alumbra ? 'Los enemigos te ven de más lejos y no cuenta lo que pide estar a oscuras.' : 'Te detectan más tarde, pero sus golpes duelen más y no ves qué harán.';
    // Luz que no es tuya: el farol dice «Apagado» y aun así te ven.
    z.brillo.classList.toggle('brillo-ajeno', !!alumbra && g.farol === 0);
    z.brillo.classList.toggle('brillo-propio', !j.oscuro() && g.farol > 0);
    const peligro = riesgo(j);
    if (peligro.mata && g.vida > 0 && !this.avisadoMuerte) this.app.anuncia('Peligro: si te quedas, te mata.');
    this.avisadoMuerte = peligro.mata;
    rellena(z.vida, `${peligro.pierde}|${peligro.mata}|${g.vida}|${vm}|${g.escudo}|${j.armadura()}|${j.ataque()}`, () => {
      const b = h('div', { clase: 'barra-vida', role: 'meter', 'aria-label': 'Vida', 'aria-valuemin': '0', 'aria-valuemax': String(vm), 'aria-valuenow': String(g.vida) }, h('i'), h('i', { clase: 'vida-peligra' }), h('span', {}, h('b', { texto: String(g.vida) }), ` / ${vm}`));
      (b.firstElementChild as HTMLElement).style.width = `${(g.vida / vm) * 100}%`;
      // Lo que perderás si te quedas quieto (el escudo va por delante).
      const pierde = peligro.pierde;
      const peligra = b.children[1] as HTMLElement;
      peligra.style.left = `${((g.vida - pierde) / vm) * 100}%`;
      peligra.style.width = `${(pierde / vm) * 100}%`;
      b.classList.toggle('vida-baja', g.vida < vm * 0.35);
      return [
        h('span', { clase: 'rotulo', texto: 'Vida' }),
        b,
        peligro.mata ? h('p', { clase: 'te-mata' }, h('b', { texto: 'Te mata' }), ' si te quedas') : null,
        h('p', { clase: 'cifras' }, h('span', { title: 'Daño del golpe básico' }, 'Ataque ', h('b', { texto: num(j.ataque()) })), h('span', { title: 'Se resta de cada golpe' }, 'Armadura ', h('b', { texto: num(j.armadura()) })), g.escudo > 0 ? h('span', { clase: 'escudo', title: 'Absorbe daño. Se pierde al bajar.' }, 'Escudo ', h('b', { texto: String(g.escudo) })) : null),
      ];
    });
    const cura = Math.round(j.curaCauterizar() * (1 + j.stat('cura') / 100));
    const puedeC = g.luz >= EQ.cauterizaLuz && g.vida < vm;
    rellena(z.cauterizar, `${cura}|${puedeC}`, () => [
      h('button', { type: 'button', clase: 'boton boton-cauterizar', 'data-foco': 'caut', 'aria-disabled': String(!puedeC), onclick: () => this.orden('cauterizar') }, h('span', { texto: 'Cauterizar' }), h('small', { texto: `−${EQ.cauterizaLuz} luz, +${cura} vida` }), h('kbd', { texto: this.app.tecla('cauterizar') })),
    ]);
    rellena(z.estados, JSON.stringify(g.estados), () => [estadosEl(g.estados)]);
    this.pintaEquipo();
    this.pintaPlanta();
    this.pintaJefe();
    this.ordenaBolsa();
    this.pintaBarra();
    const previa = this.previa();
    rellena(z.previa, previa, () => [previa]);
    z.previa.parentElement!.dataset.previa = previa ? 'si' : 'no';
    this.pintaFicha();
    this.pintaGuia();
  }

  private pintaEquipo(): void {
    const g = this.j.jug;
    const l: [string, string | null][] = [['arma', g.arma], ['abrigo', g.abrigo], ['farol', g.farolObj], ...Array.from({ length: MAX_RELIQUIAS }, (_, i): [string, string | null] => ['reliquia', g.reliquias[i] ?? null])];
    rellena(this.z.equipo, JSON.stringify(l), () =>
      l.map(([k, id], i) =>
        id
          ? this.conFicha(h('button', { type: 'button', clase: `hueco rareza-${objeto(id).rareza}`, 'data-foco': `eq${i}`, 'aria-label': `${NOMBRE_HUECO[k as 'arma']}: ${objeto(id).nombre}`, onclick: () => this.abreEquipo() }, iconoObjeto(id, 30)), () => fichaObjeto(id))
          : h('span', { clase: 'hueco hueco-vacio', title: `Sin ${NOMBRE_HUECO[k as 'arma'].toLowerCase()}` }),
      ),
    );
  }
  private pintaPlanta(): void {
    const j = this.j;
    const n = j.nivel;
    const m = n.marea - n.turnosAqui;
    const sube = m <= 0;
    const guardia = j.g.guardia ?? 0;
    rellena(this.z.planta, `${n.piso}|${Math.max(m, -1)}|${n.inundadas}|${j.jug.perlas}|${!!j.jefeVivo()}`, () => {
      const agua = h('div', { clase: `marea ${sube ? 'marea-sube' : m <= 20 ? 'marea-cerca' : ''}` }, h('i'), h('span', { texto: this.tutorial ? 'Sin marea' : sube ? 'La marea sube' : `Marea en ${plural(m, 'turno')}` }));
      (agua.firstElementChild as HTMLElement).style.width = `${this.tutorial ? 0 : sube ? 100 : Math.max(2, (1 - m / n.marea) * 100)}%`;
      return [
        h('div', { clase: 'plomada', role: 'img', 'aria-label': `Planta ${n.piso + 1} de ${PLANTAS}` }, ...Array.from({ length: PLANTAS }, (_, i) => h('i', { clase: `${i < n.piso ? 'pasada' : i === n.piso ? 'actual' : ''} ${esPisoJefe(i) ? 'de-jefe' : ''}` }))),
        h('div', { clase: 'planta-texto' }, h('h2', { texto: this.tutorial ? 'Aprendizaje' : `Planta ${n.piso + 1}` }), h('p', { texto: NOMBRE_BIOMA[n.bioma] }), guardia ? h('span', { clase: 'planta-guardia', title: reglasDe(guardia).join('\n'), texto: `Guardia ${guardia}` }) : null),
        h('p', { clase: 'perlas', title: 'Perlas: moneda del buhonero' }, h('b', { texto: String(j.jug.perlas) }), ' perlas'),
        agua,
      ];
    });
  }
  /** Nombre, título y vida con las marcas donde cambia de fase. */
  private pintaJefe(): void {
    const j = this.j;
    const s = j.g.seres.find((x) => x.bando === 'enemigo' && esJefe(defSer(x.def)));
    const d = s && defSer(s.def);
    const vive = !!s && s.vida > 0 && !!d && esJefe(d);
    rellena(this.z.jefe, vive ? `${s.def}|${s.vida}|${s.escudo}|${s.fase}` : j.nivel.esJefe && !this.tutorial ? 'vencido' : '', () => {
      if (!vive) return j.nivel.esJefe && !this.tutorial ? [h('p', { clase: 'jefe-nombre' }, h('b', { texto: 'La escalera está abierta' }))] : [];
      const barra = h('div', { clase: 'jefe-barra', role: 'meter', 'aria-label': `Vida de ${d.nombre}`, 'aria-valuemin': '0', 'aria-valuemax': String(s.vidaMax), 'aria-valuenow': String(s.vida) }, h('i'), ...d.fases.map((x, i) => h('u', { clase: i < s.fase ? 'pasada' : '', title: `${x.nombre}: por debajo del ${Math.round(x.hasta * 100)} %` })), h('span', { texto: `${s.vida} / ${s.vidaMax}${s.escudo ? ` · escudo ${s.escudo}` : ''}` }));
      (barra.firstElementChild as HTMLElement).style.width = `${(s.vida / s.vidaMax) * 100}%`;
      d.fases.forEach((x, i) => ((barra.children[i + 1] as HTMLElement).style.left = `${x.hasta * 100}%`));
      return [h('p', { clase: 'jefe-nombre' }, h('b', { texto: d.nombre }), ' ', h('span', { texto: s.fase > 0 ? d.fases[s.fase - 1]!.nombre : d.titulo })), barra];
    });
  }
  private conFicha<E extends HTMLElement>(b: E, ficha: () => HTMLElement): E {
    const pon = () => {
      this.fichaFija = ficha;
      this.pintaFicha();
    };
    const quita = () => {
      if (this.fichaFija === ficha) this.fichaFija = null;
      this.pintaFicha();
    };
    let largo = 0;
    b.addEventListener('pointerenter', (e) => e.pointerType !== 'touch' && b.ariaPressed !== 'true' && pon());
    b.addEventListener('pointerleave', (e) => {
      clearTimeout(largo);
      if (e.pointerType !== 'touch') quita();
    });
    b.addEventListener('focus', () => b.matches(':focus-visible') && pon());
    b.addEventListener('blur', quita);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    b.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch') return;
      largo = window.setTimeout(() => {
        // La pulsación larga enseña la ficha y anula el clic que vendría después.
        const anula = (k: Event) => k.stopImmediatePropagation();
        b.addEventListener('click', anula, true);
        window.addEventListener('pointerup', () => setTimeout(() => b.removeEventListener('click', anula, true), 60), { once: true });
        pon();
        this.abierta = true;
        this.z.ficha.classList.add('abierta');
      }, 420);
    });
    b.addEventListener('pointerup', () => clearTimeout(largo));
    return b;
  }
  private fichaFija: (() => HTMLElement) | null = null;

  private pintaBarra(): void {
    const j = this.j;
    const g = j.jug;
    const act = this.activas();
    const m = this.modo;
    const apunta = (q: string, i: number) => m.t === 'punteria' && m.p.que === q && m.p.i === i;
    rellena(this.z.habs, JSON.stringify([act.map((i) => [g.habilidades[i], j.impedimento(i), j.costeHab(j.hab(i)), apunta('habilidad', i)]), this.app.ajustes.teclas]), () =>
      Array.from({ length: 6 }, (_, k) => {
        const i = act[k];
        if (i === undefined) return h('span', { clase: 'hab hab-vacia', 'aria-hidden': 'true' });
        const x = g.habilidades[i]!;
        const no = j.impedimento(i);
        const d = j.hab(i);
        const cuesta = j.costeHab(d);
        const b = h(
          'button',
          { type: 'button', clase: `hab ${no ? 'hab-no' : ''} ${cuesta > g.luz ? 'hab-sinluz' : ''}`, 'data-foco': `hab${k}`, 'aria-disabled': String(!!no), 'aria-pressed': String(apunta('habilidad', i)), 'aria-label': `${d.nombre}, ${cuesta} de luz, ${esGratis(d) ? 'no gasta turno' : 'gasta un turno'}${no ? `. ${no}` : ''}`, onclick: () => (this.para(), this.usaHabilidad(i)) },
          iconoHabilidad(x.id, 40),
          h('span', { clase: 'hab-nombre', texto: d.nombre }),
          h('span', { clase: 'hab-coste', title: 'Luz que gasta', texto: String(cuesta) }),
          x.recarga > 0 ? h('span', { clase: 'hab-recarga', title: 'Turnos de recarga que faltan' }, h('b', { texto: String(x.recarga) }), h('small', { texto: x.recarga === 1 ? 'turno' : 'turnos' })) : null,
          esGratis(d) ? h('span', { clase: 'gratis', title: 'No gasta turno', texto: 'gratis' }) : null,
          h('kbd', { texto: this.app.tecla(`hab${k + 1}` as Orden) }),
        );
        b.style.setProperty('--falta', String(Math.min(1, x.recarga / Math.max(1, cifrasReales(j, d).recarga))));
        return this.conFicha(b, () => fichaHabilidad(x.id, x.nivel, this.j.impedimento(i) ?? undefined, cifrasReales(this.j, d)));
      }),
    );
    rellena(this.z.cons, JSON.stringify([this.bolsa, g.consumibles, m.t === 'punteria' ? m.p.i : -1, m.t === 'punteria' ? m.p.que : '', this.app.ajustes.teclas]), () =>
      Array.from({ length: MAX_CONSUMIBLES }, (_, i) => {
        const id = this.bolsa[i];
        const cuantos = g.consumibles.filter((x) => x === id).length;
        if (!id) return h('span', { clase: 'con hueco-vacio', 'aria-hidden': 'true' });
        return this.conFicha(h('button', { type: 'button', clase: `con rareza-${objeto(id).rareza}`, 'data-foco': `con${i}`, 'aria-pressed': String(m.t === 'punteria' && m.p.que === 'consumible' && g.consumibles[m.p.i] === id), 'aria-label': `Usar ${objeto(id).nombre}${cuantos > 1 ? `, llevas ${cuantos}` : ''}, ${esGratis(objeto(id)) ? 'no gasta turno' : 'gasta un turno'}. Tecla ${this.app.tecla(`con${i + 1}` as Orden)}`, onclick: () => (this.para(), this.usaConsumible(i)) }, iconoObjeto(id, 28), h('kbd', { 'aria-hidden': 'true', texto: this.app.tecla(`con${i + 1}` as Orden).replace('Mayús+', '⇧') }), cuantos > 1 ? h('b', { clase: 'cuantos', 'aria-hidden': 'true', texto: `×${cuantos}` }) : null, esGratis(objeto(id)) ? h('span', { clase: 'gratis', title: 'No gasta turno', texto: 'gratis' }) : null), () => fichaObjeto(id, danoLimpio(this.j), aliadoReal(this.j)));
      }),
    );
    const enSalida = g.p === j.nivel.salida && !j.jefeVivo();
    const paseo = this.auto % 2 === 1;
    const g1 = m.t === 'examinar' ? preveGolpe(j, m.cursor) : null;
    const golpe = g1 ? `${g1.vida}${g1.escudo ? ` y ${g1.escudo} al escudo` : ''}` : '';
    rellena(this.z.ordenes, JSON.stringify([enSalida, paseo, m.t, golpe, this.app.ajustes.teclas]), () => {
      const b = (o: Orden, t: string, clase = '') => h('button', { type: 'button', clase: `orden ${clase}`, 'data-foco': o, onclick: () => this.orden(o) }, h('span', { texto: t }), h('kbd', { texto: this.app.tecla(o) }));
      if (m.t === 'punteria')
        return [
          h('button', { type: 'button', clase: 'orden orden-si', 'data-foco': 'confirmar', onclick: () => this.confirma() }, h('span', { texto: `Usar ${m.p.nombre}` }), h('kbd', { texto: 'Intro' })),
          h('button', { type: 'button', clase: 'orden', 'data-foco': 'cancelar', onclick: () => this.sal() }, h('span', { texto: 'Cancelar' }), h('kbd', { texto: 'Esc' })),
        ];
      if (golpe)
        return [
          h('button', { type: 'button', clase: 'orden orden-si', 'data-foco': 'confirmar', onclick: () => this.golpea() }, h('span', { texto: `Golpear: ${golpe}` }), h('kbd', { texto: 'Intro' })),
          h('button', { type: 'button', clase: 'orden', 'data-foco': 'cancelar', onclick: () => this.sal() }, h('span', { texto: 'Cancelar' }), h('kbd', { texto: 'Esc' })),
        ];
      return [
        b('esperar', 'Esperar'),
        b('explorar', paseo ? 'Parar' : 'Explorar'),
        b('bajar', enSalida ? 'Bajar' : 'Escalera', enSalida ? 'orden-si' : ''),
        b('equipo', 'Equipo'),
        h('button', { type: 'button', clase: 'orden', 'data-foco': 'menu', onclick: () => (this.para(), this.pausa()) }, h('span', { texto: 'Menú' }), h('kbd', { texto: 'Esc' })),
      ];
    });
  }

  private pintaFicha(): void {
    this.marcaMas();
    const j = this.j;
    const m = this.modo;
    if (this.fichaFija) {
      this.z.ficha.replaceChildren(this.fichaFija());
      return;
    }
    if (this.abierta) return;
    const p = m.t === 'examinar' ? m.cursor : m.t === 'punteria' ? -1 : this.encima;
    if (m.t === 'punteria') {
      const { def, nombre, cursor, que, i } = m.p;
      const zona = j.casillas(def, cursor);
      const d = preve(j, def, zona, que);
      const quien = (s: Ser) => (j.ve(s) === 2 ? defSer(s.def).nombre : 'Un bulto');
      const alcanza = this.alcanzados(m.p);
      const lineas = alcanza.slice(0, 5).map((s) => {
        const r = d.get(s.p);
        return `${quien(s)}: ${r ? textoPrevision(r) : 'sin daño'}.`;
      });
      if (alcanza.length > 5) lineas.push(`Y ${alcanza.length - 5} más.`);
      const ruido = textoDespertara(despertara(j, def, zona, que));
      if (ruido) lineas.push(ruido);
      // Con un solo objetivo, por qué no coincide con la ficha.
      const uno = alcanza.length === 1 && j.ve(alcanza[0]!) === 2 && d.has(alcanza[0]!.p) ? porQue(j, alcanza[0]!, def.efectos ?? [], que === 'habilidad') : [];
      const nadie = /^(yo|nova)$/.test(def.forma ?? 'yo') ? 'No alcanza a nadie desde aquí.' : 'Elige dónde usarlo.';
      this.z.ficha.replaceChildren(
        h('article', { clase: 'ficha-cosa' }, h('h3', { texto: nombre }), h('p', { clase: 'ficha-tipo', texto: esGratis(def) ? 'No gasta turno' : 'Gasta 1 turno' }), h('div', { clase: 'intencion intencion-tranquila' }, ...(lineas.length ? lineas : [nadie]).map((x) => h('p', { texto: x }))), uno.length ? h('ul', { clase: 'reglas reglas-menores' }, ...uno.map((x) => h('li', { texto: `${mayus(x)}.` }))) : null, h('ul', { clase: 'reglas' }, ...(que === 'habilidad' ? describeHabilidad(j.jug.habilidades[i]!.id, j.jug.habilidades[i]!.nivel, cifrasReales(j, j.hab(i))) : describeObjeto(j.jug.consumibles[i]!, danoLimpio(j), aliadoReal(j))).map((x) => h('li', { texto: x })))),
      );
      return;
    }
    const de = p < 0 ? null : this.ficha(p);
    // Sin nada señalado, o solo suelo: manda quien te va a golpear. Buscar adónde esquivar no debe taparlo.
    if (!de || (de.banal && m.t !== 'examinar' && enemigosALaVista(j).length)) {
      const s = protagonista(j);
      if (!s && de) return this.z.ficha.replaceChildren(fichaDeCasilla(j, de));
      if (!s) {
        this.z.ficha.replaceChildren(h('p', { clase: 'ficha-vacia', texto: j.oscuro() ? 'A oscuras. Los enemigos no enseñan lo que harán.' : tactil() ? 'Mantén el dedo sobre algo del tablero para ver su ficha.' : `Señala algo del tablero para examinarlo. Con el teclado: ${this.app.tecla('examinar')} examina, ${this.app.tecla('golpear')} busca a quién golpear y ${this.app.tecla('leer')} lee lo que hay alrededor.` }));
        return;
      }
      const l = amenazas(j);
      const total = l.reduce((n, a) => n + a.dano, 0);
      const mata = riesgo(j).mata;
      const suma = mata || l.length > 1 ? h('p', { clase: 'ficha-total' }, 'Si te quedas, ', mata ? h('b', { texto: 'te mata' }) : null, mata ? ': ' : null, h('b', { texto: `${total} de daño` }), l.length > 1 ? ` entre ${l.length} enemigos` : null) : null;
      this.z.ficha.replaceChildren(...(suma ? [suma] : []), fichaDeCasilla(j, fichaCasilla(j, s.p)));
      return;
    }
    const s = de.ser?.bando === 'enemigo' && de.legible ? de.ser : undefined;
    const g = s && preveGolpe(j, s.p);
    const golpe = g ? `Tu golpe: ${textoPrevision(g)}.` : s && this.enDiagonal(s) ? 'Tu golpe solo llega en línea recta: desde aquí no lo alcanza.' : '';
    this.z.ficha.replaceChildren(...(golpe ? [h('p', { clase: 'ficha-golpe', texto: golpe })] : []), fichaDeCasilla(j, de));
  }
  private abreFicha(p: number): void {
    if (p < 0) return;
    this.abierta = false;
    this.fichaFija = null;
    this.z.ficha.replaceChildren(fichaDeCasilla(this.j, this.ficha(p)));
    this.abierta = true;
    this.z.ficha.classList.add('abierta');
    if (navigator.vibrate) navigator.vibrate(12);
  }
  private cierraFicha(): void {
    if (!this.abierta) return;
    this.abierta = false;
    this.fichaFija = null;
    this.z.ficha.classList.remove('abierta');
    this.pintaFicha();
  }
  private pintaGuia(): void {
    const t = this.tutorial;
    if (!t) return;
    const p = PASOS[t.i];
    rellena(this.z.guia, `${t.i}|${tactil()}`, () =>
      p ? [h('p', { clase: 'guia-cuenta', texto: `${t.i + 1} de ${PASOS.length}` }), h('h2', { texto: p.titulo }), h('p', { texto: p.texto((o) => this.app.tecla(o as Orden), tactil()) })] : [],
    );
  }

  private apunta(l: Linea[]): void {
    if (!l.length) return;
    for (const x of l) {
      // Lo repetido se cuenta en la misma línea: «Recibes 2 de… ×3».
      const u = this.bitacora.at(-1);
      if (u && u.texto.replace(/ ×\d+$/, '') === x.texto) u.texto = `${x.texto} ×${Number(/ ×(\d+)$/.exec(u.texto)?.[1] ?? 1) + 1}`;
      else this.bitacora.push({ ...x });
    }
    if (this.bitacora.length > 400) this.bitacora.splice(0, this.bitacora.length - 400);
    const nuevas = l.length;
    const ult = this.bitacora.slice(-9);
    this.z.bitacora.replaceChildren(
      h('button', { type: 'button', clase: 'bitacora-titulo', onclick: () => this.abreBitacora() }, 'Bitácora', h('kbd', { texto: this.app.tecla('registro') })),
      h('ol', {}, ...ult.map((x, i) => h('li', { clase: `linea linea-${x.tono} ${i >= ult.length - nuevas ? 'linea-nueva' : ''}`, texto: x.texto }))),
    );
    this.app.anuncia(l.map((x) => x.texto).join(' '));
  }

  // ───────────── Diálogos ─────────────

  private abreBitacora(): void {
    this.dialogo = abreDialogo({ titulo: 'Bitácora', clase: 'papel', contenido: [h('ol', { clase: 'bitacora-larga', tabindex: '0', 'data-inicial': true }, ...[...this.bitacora].reverse().map((x) => h('li', { clase: `linea-${x.tono}`, texto: x.texto })))], alCerrar: this.alCerrarPanel });
  }
  private abreEquipo(): void {
    const g = this.j.jug;
    const eq = [g.arma, g.abrigo, g.farolObj, ...g.reliquias].filter((x): x is string => !!x);
    const seccion = (t: string, l: HTMLElement[]) => (l.length ? h('section', { clase: 'grupo-fichas' }, h('h3', { clase: 'grupo-titulo', texto: t }), h('div', { clase: 'rejilla-fichas' }, ...l)) : null);
    this.dialogo = abreDialogo({
      titulo: 'Equipo y talentos',
      clase: 'papel dialogo-ancho',
      contenido: [
        seccion('Talentos', g.habilidades.map((x, i) => fichaHabilidad(x.id, x.nivel, undefined, cifrasReales(this.j, this.j.hab(i))))),
        seccion('Equipo', eq.map((x) => fichaObjeto(x))),
        seccion('Pactos', g.pactos.map(fichaPacto)),
        seccion(
          'Consumibles',
          g.consumibles.map((id, i) => {
            const f = fichaObjeto(id, danoLimpio(this.j), aliadoReal(this.j));
            f.append(
              h('button', { type: 'button', clase: 'boton boton-menor', onclick: () => { this.dialogo?.cierra(); this.actua({ t: 'tirar', i }); } }, `Tirar ${objeto(id).nombre}`),
            );
            return f;
          }),
        ),
      ],
      alCerrar: this.alCerrarPanel,
    });
  }

  pausa(): void {
    const j = this.j;
    const cierra = () => this.dialogo?.cierra();
    const b = (t: string, f: () => void, clase = '') => h('button', { type: 'button', clase: `boton boton-lista ${clase}`, onclick: f }, t);
    const guardia = j.g.guardia ?? 0;
    const dia = this.tutorial ? undefined : diaDe(j.g, Object.keys(this.app.progreso.dias));
    this.dialogo = abreDialogo({
      titulo: 'Pausa',
      intro: this.tutorial ? 'El aprendizaje no se guarda.' : `La partida se guarda sola en cada turno. ${dia ? `Faro del ${fechaLarga(dia)}` : `Semilla ${j.g.semilla}`}.`,
      clase: 'dialogo-corto',
      contenido: [
        h(
          'div',
          { clase: 'lista-botones' },
          b('Seguir jugando', cierra, 'boton-principal'),
          b('Opciones', () => abreOpciones(this.app, { alCambiar: () => this.trasOpciones(), ...(this.tutorial ? {} : { ayuda: j.g.ayuda, alAyuda: (v: Ajustes['ayuda']) => this.cambiaAyuda(v) }) })),
          b('Bitácora', () => {
            cierra();
            this.abreBitacora();
          }),
          b('Ayuda', () => abreAyuda(this.app)),
          !this.tutorial && b('Copiar partida como texto', () => void exporta(this.j.g).then((t) => copiaTexto(this.app, t, 'Partida copiada. Pégala en «Importar una partida» en otro equipo.'))),
          b(this.tutorial ? 'Dejar el aprendizaje' : 'Guardar y salir al menú', () => (cierra(), this.salidas.menu())),
          !this.tutorial &&
            b(
              'Abandonar la partida',
              () =>
                void confirma('Abandonar la partida', 'Se borra la partida guardada y cuenta como no terminada.', 'Abandonar').then((si) => {
                  if (!si) return;
                  cierra();
                  abandona(this.app.progreso, this.j.g);
                  this.app.guardaProgreso();
                  borraPartida(this.app.almacen);
                  this.salidas.menu();
                }),
              'boton-peligro',
            ),
        ),
        guardia ? h('details', { clase: 'pausa-guardia' }, h('summary', { texto: `Reglas de la guardia ${guardia}` }), h('ul', { clase: 'reglas' }, ...reglasDe(guardia).map((x) => h('li', { texto: x })))) : null,
      ],
      alCerrar: this.alCerrarPanel,
    });
  }
  /** El modo sereno solo se activa a propósito: no tiene vuelta atrás en la partida. */
  private async cambiaAyuda(v: Ajustes['ayuda']): Promise<boolean> {
    const g = this.j.g;
    if (v >= g.ayuda) {
      if (v > g.ayuda) this.app.avisa('Valdrá para la próxima partida: en esta solo puede bajarse.');
      return true;
    }
    if (!(await confirma('Pasar a modo sereno', `Desde ahora recibirás ${v === 0.5 ? 'la mitad' : 'tres cuartos'} del daño. En esta partida ya no podrás volver atrás, y constará en el resumen final.`, 'Activar', 'Dejarlo como está'))) return false;
    g.ayuda = v;
    if (!this.cerrada) guardaPartida(this.app.almacen, g);
    return true;
  }
  private trasOpciones(): void {
    this.lienzo.ajustes = this.app.ajustes;
    this.lienzo.redimensiona();
    this.refresca();
  }
}

/** Lo que se escribe sobre cada casilla: la vida que quita, sin lo que para el escudo. */
const cifras = (m: ReadonlyMap<number, Prevision>): Map<number, number | string> => new Map([...m].filter(([, r]) => r.vida + r.escudo > 0 || r.cae).map(([p, r]) => [p, r.cae ? '✕' : r.vida]));
const tactil = (): boolean => matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && matchMedia('(max-width: 860px)').matches);
/** «al Fogonero», «a la Bobina». */
const aQuien = (n: string): string => (n.startsWith('el ') ? `al ${n.slice(3)}` : `a ${n}`);
const hoy = (): string => fechaLocal();
const reglasDe = (guardia: number): string[] => GUARDIAS.slice(0, guardia).map((x) => x.texto);

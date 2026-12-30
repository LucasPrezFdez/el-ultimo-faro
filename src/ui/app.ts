// Servicios compartidos por todas las pantallas.
import { Sonido } from '../audio/audio.ts';
import type { Ajustes } from './ajustes.ts';
import { alCambiarDialogos, hayDialogo } from './dialogo.ts';
import { h } from './dom.ts';
import { almacenDelNavegador, cargaAjustes, guardaAjustes, type Almacen } from './guardado.ts';
import { LibroProgreso, type Logro, type Progreso } from './progreso.ts';
import { conPunto } from './texto.ts';
import { rotulo, teclaPara, type Orden } from './teclas.ts';

interface Nota {
  texto: string;
  clase: string;
  ms: number;
}
const LOGRO = 'aviso-logro';
/** Hay que leerlas con calma: seguir jugando no las quita. */
const DURAN = new Set([LOGRO, 'aviso-pagina']);

export class App {
  almacen: Almacen = almacenDelNavegador();
  ajustes: Ajustes;
  private libro: LibroProgreso;
  sonido = new Sonido();
  raiz: HTMLElement;
  private viva = h('div', { clase: 'solo-lector', role: 'log', 'aria-live': 'polite', 'aria-relevant': 'additions' });
  private urgente = h('div', { clase: 'solo-lector', role: 'alert' });
  private avisos = h('div', { clase: 'avisos', 'aria-hidden': 'true' });
  /** La única nota a la vista; los logros esperan turno detrás. */
  private nota: { el: HTMLElement; de: Nota; desde: number; reloj: number } | null = null;
  private cola: Nota[] = [];
  private dicho = { texto: '', en: 0 };
  private limpia: (() => void) | null = null;
  /** El diálogo de opciones se repinta si el sistema cambia de preferencia. */
  alCambiarSistema: (() => void) | null = null;

  constructor(raiz: HTMLElement) {
    this.raiz = raiz;
    const quieto = matchMedia('(prefers-reduced-motion: reduce)');
    this.ajustes = cargaAjustes(this.almacen, quieto.matches);
    quieto.addEventListener('change', () => {
      if (this.ajustes.movimientoElegido) return;
      this.ajustes.movimientoReducido = quieto.matches;
      this.aplicaAjustes();
      this.alCambiarSistema?.();
    });
    this.libro = new LibroProgreso(this.almacen);
    raiz.after(this.viva, this.urgente, this.avisos);
    this.aplicaAjustes();
    alCambiarDialogos.abre = () => this.quitaNota(true);
    alCambiarDialogos.cierra = () => this.siguienteNota();
    const abre = () => this.sonido.desbloquea();
    window.addEventListener('pointerdown', abre, { once: true });
    window.addEventListener('keydown', abre, { once: true });
  }

  /** Cambia de pantalla. Lleva el foco al título para lectores de pantalla. */
  muestra(el: HTMLElement, alSalir?: () => void): void {
    this.limpia?.();
    this.limpia = alSalir ?? null;
    // Lo anunciado en la pantalla anterior ya no viene a cuento.
    this.viva.replaceChildren();
    this.urgente.textContent = '';
    // Un logro se deja acabar; un consejo de la pantalla anterior estorba.
    if (this.nota?.de.clase !== LOGRO) this.quitaNota();
    this.raiz.replaceChildren(el);
    const foco = el.querySelector<HTMLElement>('[data-inicial]') ?? el.querySelector<HTMLElement>('h1');
    if (foco) {
      if (foco.tagName === 'H1') foco.tabIndex = -1;
      foco.focus({ preventScroll: true });
    }
    window.scrollTo(0, 0);
  }

  aplicaAjustes(): void {
    const a = this.ajustes;
    const d = document.documentElement;
    d.style.setProperty('--escala', String(a.escalaTexto));
    d.dataset.grande = a.escalaTexto > 1.15 ? 'si' : 'no';
    d.dataset.contraste = a.altoContraste ? 'alto' : 'normal';
    d.dataset.paleta = a.paleta;
    d.dataset.quieto = a.movimientoReducido ? 'si' : 'no';
    this.sonido.volumen(a.volumenEfectos, a.volumenMusica);
  }
  guardaAjustes(): void {
    guardaAjustes(this.almacen, this.ajustes);
    this.aplicaAjustes();
  }
  /** Siempre al día, aunque haya otra pestaña abierta. No conviene guardarse la referencia. */
  get progreso(): Progreso {
    return this.libro.lee();
  }
  guardaProgreso(): void {
    this.libro.guarda();
  }

  /** Mensaje para el lector de pantalla. */
  anuncia(texto: string, urgente = false): void {
    if (!texto) return;
    if (urgente) {
      this.urgente.textContent = '';
      setTimeout(() => (this.urgente.textContent = texto), 30);
      return;
    }
    // Dos avisos iguales a la vez se leen una sola vez.
    const ahora = performance.now();
    if (texto === this.dicho.texto && ahora - this.dicho.en < 400) return;
    this.dicho = { texto, en: ahora };
    this.viva.append(h('p', { texto }));
    while (this.viva.childElementCount > 12) this.viva.firstElementChild!.remove();
  }
  /** Nota visible unos segundos; también se anuncia. Solo hay una a la vez. */
  avisa(texto: string, clase = '', ms = 2600): void {
    if (clase !== LOGRO) texto = conPunto(texto);
    this.anuncia(texto);
    this.rotula(texto, clase, ms);
  }
  /** Como `avisa`, para lo que el lector de pantalla ya recibe por otro lado. */
  rotula(texto: string, clase = '', ms = 2600): void {
    const n = { texto, clase, ms };
    if (clase === LOGRO && (this.nota || hayDialogo())) this.cola.push(n);
    else {
      this.quitaNota(true);
      this.poneNota(n);
    }
  }
  /** Al jugar se retira la nota, salvo que acabe de salir o sea de las que duran. `estorba`: tapa los botones y solo se quedan los logros. */
  cierraNota(estorba = false): void {
    if (this.nota && (estorba ? this.nota.de.clase !== LOGRO : !DURAN.has(this.nota.de.clase)) && performance.now() - this.nota.desde > 1200) {
      this.quitaNota();
      this.siguienteNota();
    }
  }
  private poneNota(n: Nota): void {
    const fuera = () => {
      this.quitaNota();
      this.siguienteNota();
    };
    const el = h('div', { clase: `aviso ${n.clase}`, texto: n.texto, onclick: fuera });
    this.avisos.append(el);
    this.nota = { el, de: n, desde: performance.now(), reloj: window.setTimeout(fuera, n.ms) };
  }
  private quitaNota(guardaLogro = false): void {
    const n = this.nota;
    if (!n) return;
    clearTimeout(n.reloj);
    n.el.remove();
    this.nota = null;
    if (guardaLogro && n.de.clase === LOGRO) this.cola.unshift(n.de);
  }
  private siguienteNota(): void {
    if (!this.nota && !hayDialogo() && this.cola.length) this.poneNota(this.cola.shift()!);
  }
  celebra(l: Logro[]): void {
    for (const x of l) this.avisa(`Logro: ${x.nombre}`, 'aviso-logro', 5000);
  }
  tecla(o: Orden): string {
    return rotulo(teclaPara(this.ajustes.teclas, o));
  }
}

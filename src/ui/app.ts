// Servicios compartidos por todas las pantallas.
import { Sonido } from '../audio/audio.ts';
import type { Ajustes } from './ajustes.ts';
import { h } from './dom.ts';
import { almacenDelNavegador, cargaAjustes, guardaAjustes, type Almacen } from './guardado.ts';
import { LibroProgreso, type Logro, type Progreso } from './progreso.ts';
import { rotulo, teclaPara, type Orden } from './teclas.ts';

export class App {
  almacen: Almacen = almacenDelNavegador();
  ajustes: Ajustes;
  private libro: LibroProgreso;
  sonido = new Sonido();
  raiz: HTMLElement;
  private viva = h('div', { clase: 'solo-lector', role: 'log', 'aria-live': 'polite', 'aria-relevant': 'additions' });
  private urgente = h('div', { clase: 'solo-lector', role: 'alert' });
  private avisos = h('div', { clase: 'avisos', 'aria-hidden': 'true' });
  private limpia: (() => void) | null = null;

  constructor(raiz: HTMLElement) {
    this.raiz = raiz;
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.ajustes = cargaAjustes(this.almacen, quieto);
    this.libro = new LibroProgreso(this.almacen);
    raiz.after(this.viva, this.urgente, this.avisos);
    this.aplicaAjustes();
    const abre = () => this.sonido.desbloquea();
    window.addEventListener('pointerdown', abre, { once: true });
    window.addEventListener('keydown', abre, { once: true });
  }

  /** Cambia de pantalla. Lleva el foco al título para lectores de pantalla. */
  muestra(el: HTMLElement, alSalir?: () => void): void {
    this.limpia?.();
    this.limpia = alSalir ?? null;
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
    this.viva.append(h('p', { texto }));
    while (this.viva.childElementCount > 12) this.viva.firstElementChild!.remove();
  }
  /** Nota visible unos segundos; también se anuncia. */
  avisa(texto: string, clase = '', ms = 2600): void {
    for (const x of [...this.avisos.children]) if (x.textContent === texto) x.remove();
    const n = h('div', { clase: `aviso ${clase}`, texto, onclick: () => n.remove() });
    this.avisos.append(n);
    while (this.avisos.childElementCount > 3) this.avisos.firstElementChild!.remove();
    setTimeout(() => n.remove(), ms);
    this.anuncia(texto);
  }
  celebra(l: Logro[]): void {
    for (const x of l) this.avisa(`Logro: ${x.nombre}`, 'aviso-logro', 5000);
  }
  tecla(o: Orden): string {
    return rotulo(teclaPara(this.ajustes.teclas, o));
  }
}

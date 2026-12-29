// Diálogos modales con foco atrapado y manejo completo con teclado.
import { h } from './dom.ts';

export interface OpcionesDialogo {
  titulo: string;
  intro?: string;
  clase?: string;
  /** Si es false hay que elegir algo para salir. */
  cerrable?: boolean;
  contenido: (Node | null | false)[];
  pie?: (Node | null | false)[];
  alCerrar?: () => void;
  /** Lo que se elige no tiene vuelta atrás: nada viene enfocado y no se acepta lo pulsado antes de poder leerlo. */
  permanente?: boolean;
  /** Salida que usa Escape cuando el diálogo no se cierra sin más. */
  escape?: () => void;
}
/** Milisegundos en los que un diálogo permanente no acepta elecciones. */
export const ESPERA = 300;
export interface Dialogo {
  el: HTMLElement;
  cierra: () => void;
}
const pila: { caja: HTMLElement; tecla: (e: KeyboardEvent) => void }[] = [];
export const hayDialogo = (): boolean => pila.length > 0;
/** Avisa a quien pinta las notas flotantes: nunca deben tapar un diálogo. */
export const alCambiarDialogos = { abre: (): void => {}, cierra: (): void => {} };
let serie = 0;
/** Quien espera una tecla concreta (reasignar) la recibe antes que el diálogo. */
let cedido: ((e: KeyboardEvent) => boolean) | null = null;
export const cedeTeclado = (f: ((e: KeyboardEvent) => boolean) | null): void => void (cedido = f);

/** Tecla de ayuda: la atiende quien monta las pantallas, también con un diálogo abierto. */
export const teclaAyuda = { pulsa: (_e: KeyboardEvent): void => {} };

const enfocables = (el: HTMLElement) =>
  [...el.querySelectorAll<HTMLElement>('button:not([disabled]), input, select, textarea, a[href], [tabindex="0"]')].filter((x) => x.offsetParent !== null);

export function abreDialogo(o: OpcionesDialogo): Dialogo {
  const id = `dlg${++serie}`;
  const cerrable = o.cerrable !== false;
  const previo = document.activeElement as HTMLElement | null;
  const cuerpo = h('div', { clase: 'dialogo-cuerpo' }, ...o.contenido);
  const caja = h(
    'div',
    { clase: `dialogo ${o.clase ?? ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': id, ...(o.intro ? { 'aria-describedby': `${id}i` } : {}), tabindex: '-1' },
    h('header', { clase: 'dialogo-cabeza' }, h('h2', { id, texto: o.titulo }), cerrable && h('button', { clase: 'cierra', type: 'button', 'aria-label': 'Cerrar', onclick: () => cierra() }, '×')),
    o.intro ? h('p', { clase: 'dialogo-intro', id: `${id}i`, texto: o.intro }) : null,
    cuerpo,
    o.pie?.length ? h('footer', { clase: 'dialogo-pie' }, ...o.pie) : null,
  );
  const abierto0 = performance.now();
  if (o.permanente) {
    const calla = (e: Event) => {
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    // Ratón, dedo, cifras e Intro acaban todos en un clic.
    caja.addEventListener('click', (e) => performance.now() - abierto0 < ESPERA && (e.target as Element).closest('.opcion, .boton-peligro') && calla(e), true);
    // Una tecla que sigue pulsada no elige.
    caja.addEventListener('keydown', (e) => e.repeat && (e.key === 'Enter' || e.key === ' ') && calla(e), true);
    caja.classList.add('dialogo-espera');
    setTimeout(() => caja.classList.remove('dialogo-espera'), ESPERA);
  }
  const velo = h('div', { clase: 'velo', onpointerdown: (e: Event) => e.target === velo && cerrable && cierra() }, caja);

  const tecla = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && (cerrable || o.escape)) {
      e.preventDefault();
      if (cerrable) cierra();
      else if (!e.repeat) o.escape!();
      return;
    }
    if (e.key === 'Tab') {
      const l = enfocables(caja);
      if (!l.length) return e.preventDefault();
      const i = l.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey ? i <= 0 : i === l.length - 1) {
        e.preventDefault();
        l[e.shiftKey ? l.length - 1 : 0]!.focus();
      }
      return;
    }
    const enTexto = /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement?.tagName ?? ''));
    if (enTexto) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const l = enfocables(cuerpo);
      if (!l.length) {
        cuerpo.scrollBy({ top: e.key === 'ArrowDown' ? 60 : -60 });
        return;
      }
      e.preventDefault();
      const i = l.indexOf(document.activeElement as HTMLElement);
      l[i < 0 ? 0 : (i + (e.key === 'ArrowDown' ? 1 : l.length - 1)) % l.length]!.focus();
      return;
    }
    const m = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
    if (m && !e.repeat) {
      const b = caja.querySelectorAll<HTMLButtonElement>('button.opcion')[Number(m[1]) - 1];
      if (b) {
        e.preventDefault();
        b.click();
      }
    }
  };
  let abierto = true;
  const entrada = { caja, tecla };
  const cierra = () => {
    if (!abierto) return;
    abierto = false;
    pila.splice(pila.indexOf(entrada), 1);
    velo.remove();
    if (!pila.length) document.getElementById('app')!.inert = false;
    if (previo?.isConnected) previo.focus({ preventScroll: true });
    o.alCerrar?.();
    if (!pila.length) alCambiarDialogos.cierra();
  };
  pila.push(entrada);
  alCambiarDialogos.abre();
  document.getElementById('app')!.inert = true;
  document.body.append(velo);
  const primero = caja.querySelector<HTMLElement>('[data-inicial]') ?? (o.permanente ? caja : (caja.querySelector<HTMLElement>('button.opcion:not([disabled])') ?? caja));
  primero.focus({ preventScroll: true });
  return { el: caja, cierra };
}

window.addEventListener(
  'keydown',
  (e) => {
    const d = pila.at(-1);
    if (!d) return;
    e.stopImmediatePropagation();
    if (cedido?.(e)) return;
    if (!d.caja.contains(document.activeElement)) d.caja.focus({ preventScroll: true });
    d.tecla(e);
    if (!e.defaultPrevented) teclaAyuda.pulsa(e);
  },
  true,
);

export function confirma(titulo: string, texto: string, si: string, no = 'Volver'): Promise<boolean> {
  return new Promise((ok) => {
    let r = false;
    const d = abreDialogo({
      titulo,
      intro: texto,
      clase: 'dialogo-corto',
      permanente: true,
      contenido: [],
      pie: [
        h('button', { clase: 'boton', type: 'button', 'data-inicial': true, onclick: () => d.cierra() }, no),
        h('button', { clase: 'boton boton-peligro', type: 'button', onclick: () => ((r = true), d.cierra()) }, si),
      ],
      alCerrar: () => ok(r),
    });
  });
}

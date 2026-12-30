import './estilo.css';
import { Juego } from './nucleo/motor.ts';
import type { Accion } from './nucleo/tipos.ts';
import { App } from './ui/app.ts';
import { hayDialogo, teclaAyuda } from './ui/dialogo.ts';
import { CLAVES, guardaPartida } from './ui/guardado.ts';
import { abreAyuda, pantallaClases, pantallaFinal, pantallaMenu, type Navega } from './ui/menus.ts';
import { PantallaPartida } from './ui/partida.ts';
import { estrena } from './ui/progreso.ts';
import { ordenDe, teclaDe } from './ui/teclas.ts';
import { creaTutorial } from './ui/tutorial.ts';

const app = new App(document.querySelector<HTMLElement>('#app')!);
let actual: PantallaPartida | null = null;

function juega(j: Juego, tutorial = false): void {
  const v = new PantallaPartida(
    app,
    j,
    {
      menu: nav.menu,
      fin: (x, heridas) => {
        app.muestra(pantallaFinal(app, x, nav, heridas), salir);
        app.sonido.ambiente(null, false, x.g.estado === 'victoria' ? 1 : 0.2);
      },
      finTutorial: (a) => (a === 'clases' ? nav.clases() : app.progreso.tutorial ? nav.menu() : nav.tutorial()),
    },
    tutorial,
  );
  // La anterior se cierra en `muestra`; la nueva se activa ya en el documento.
  app.muestra(v.el, () => {
    v.cierra();
    if (actual === v) actual = null;
  });
  actual = v;
  v.empieza();
}
const salir = () => undefined;

const nav: Navega = {
  menu: () => {
    app.muestra(pantallaMenu(app, nav), salir);
    app.sonido.ambiente(null, false, 0.7);
  },
  clases: () => app.muestra(pantallaClases(app, nav), salir),
  empieza: (c, semilla, guardia = 0, dia) => {
    const j = Juego.nueva(semilla, c, app.ajustes.ayuda, guardia);
    estrena(app.progreso, c, guardia, dia);
    app.guardaProgreso();
    guardaPartida(app.almacen, j.g);
    juega(j);
  },
  continua: (g) => juega(new Juego(g)),
  tutorial: () => juega(creaTutorial(), true),
};
// La ayuda responde en cualquier pantalla y encima de cualquier diálogo.
teclaAyuda.pulsa = (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  const en = document.activeElement;
  const escribe = en instanceof HTMLTextAreaElement || (en instanceof HTMLInputElement && en.type === 'text');
  const t = teclaDe(e);
  // El espacio sigue siendo de lo que tenga el foco.
  if (escribe || (t === ' ' && en !== document.body) || ordenDe(app.ajustes.teclas, t) !== 'ayuda') return;
  e.preventDefault();
  abreAyuda(app);
};
// En partida, sin diálogo delante, la atiende el tablero.
window.addEventListener('keydown', (e) => {
  if (!actual && !hayDialogo()) teclaAyuda.pulsa(e);
});
// Otra pestaña ha jugado o empezado una partida: esta se aparta en vez de pisarla.
window.addEventListener('storage', (e) => {
  if (e.key !== CLAVES.partida) return;
  if (actual) {
    if (actual.esTutorial) return;
    nav.menu();
    app.avisa('La partida sigue en otra pestaña. Aquí se ha cerrado para no pisarla.', 'aviso-malo', 9000);
  } else if (document.querySelector('.menu') && !hayDialogo()) nav.menu();
});
nav.menu();
if (app.almacen.temporal) app.avisa('Este navegador no deja guardar: la partida y el progreso se perderán al cerrar la pestaña.', 'aviso-malo', 9000);

// Segunda visita sin red: ver tools/sw.js. Si falla, el juego funciona igual.
if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => undefined);

// Solo para las pruebas automáticas: se activa con ?prueba en la dirección.
if (new URLSearchParams(location.search).has('prueba')) {
  Object.assign(window, { __faro: { juego: () => actual?.j ?? null, actua: (a: Accion) => actual?.actua(a), centro: (p: number) => actual?.centroDe(p), despide: () => actual?.['despideTutorial']() } });
}

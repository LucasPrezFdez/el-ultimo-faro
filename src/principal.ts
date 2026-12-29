import './estilo.css';
import { Juego } from './nucleo/motor.ts';
import type { Accion } from './nucleo/tipos.ts';
import { App } from './ui/app.ts';
import { guardaPartida } from './ui/guardado.ts';
import { pantallaClases, pantallaFinal, pantallaMenu, type Navega } from './ui/menus.ts';
import { PantallaPartida } from './ui/partida.ts';
import { creaTutorial } from './ui/tutorial.ts';

const app = new App(document.querySelector<HTMLElement>('#app')!);
let actual: PantallaPartida | null = null;

function juega(j: Juego, tutorial = false): void {
  const v = new PantallaPartida(
    app,
    j,
    {
      menu: nav.menu,
      fin: (x) => {
        app.muestra(pantallaFinal(x, nav), salir);
        app.sonido.ambiente(null, false, x.g.estado === 'victoria' ? 1 : 0.2);
      },
      finTutorial: () => (app.progreso.tutorial ? nav.menu() : nav.tutorial()),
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
  empieza: (c, semilla) => {
    const j = Juego.nueva(semilla, c, app.ajustes.ayuda);
    guardaPartida(app.almacen, j.g);
    juega(j);
  },
  continua: (g) => juega(new Juego(g)),
  tutorial: () => juega(creaTutorial(), true),
};
nav.menu();
if (app.almacen.temporal) app.avisa('Este navegador no deja guardar: la partida y el progreso se perderán al cerrar la pestaña.', 'aviso-malo', 9000);

// Segunda visita sin red: ver tools/sw.js. Si falla, el juego funciona igual.
if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => undefined);

// Solo para las pruebas automáticas: se activa con ?prueba en la dirección.
if (new URLSearchParams(location.search).has('prueba')) {
  Object.assign(window, { __faro: { juego: () => actual?.j ?? null, actua: (a: Accion) => actual?.actua(a), centro: (p: number) => actual?.centroDe(p) } });
}

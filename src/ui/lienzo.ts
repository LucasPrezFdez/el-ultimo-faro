// Pintor del tablero. Solo lee el estado; nunca lo cambia.
import { defSer, esJefe } from '../datos/catalogo.ts';
import { presagio } from './prevision.ts';
import { Juego } from '../nucleo/motor.ts';
import { distancia, xDe, yDe } from '../nucleo/rejilla.ts';
import { CASILLAS, LADO, S, T, type Estado, type Ser, type Suceso } from '../nucleo/tipos.ts';
import type { Ajustes } from './ajustes.ts';
import { pintaClase, pintaSer } from './sprites/indice.ts';
import { aumento, casillaDe, encuadra, type Encuadre } from './tablero/encuadre.ts';
import { DERIVA, Efectos, Secuencia, suave, vaiven } from './tablero/efectos.ts';
import { MapaLuz } from './tablero/mapaLuz.ts';
import { COLOR_ESTADO, pintaAnimo, pintaEstados, pintaFijadas, pintaFijadasNumeros, pintaIntencion, pintaPunteria, pintaVida, texto } from './tablero/marcas.ts';
import { escalaCifras, tapa } from './tablero/cifras.ts';
import { avisos, COLOR_DANO, ruido } from './tablero/paleta.ts';
import { pintaRasgo, pintaSuelto, pintaSuperficie } from './tablero/rasgos.ts';
import { firmaTerreno, pintaExterior, pintaTerreno } from './tablero/terreno.ts';

export interface CapaPunteria {
  /** Casillas a las que se puede apuntar. */
  validas: number[];
  /** Casillas afectadas si se confirma. */
  zona: number[];
  /** Casilla del cursor; −1 = ninguna. */
  cursor: number;
  /** Vida que perderá quien esté en cada casilla. */
  dano?: Map<number, number | string>;
  /** Camino previsto al moverse con clic. */
  camino?: number[];
}

const TAU = Math.PI * 2;
/** Duración objetivo de un turno a velocidad 1 (ms). */
const TURNO = 340;
/** Lado del dibujo de un jefe, en casillas. */
const ALTO_JEFE = 2.2;

/** Lo que se ve de un ser; puede ir por detrás del estado mientras se anima. */
interface Actor {
  id: number;
  ser: Ser | null; // copia; null = la persona
  x: number;
  y: number;
  /** Desvío por embestida o temblor, en casillas. */
  dx: number;
  dy: number;
  vida: number;
  vidaMax: number;
  escudo: number;
  estados: { e: Estado }[];
  ve: 0 | 1 | 2;
  alfa: number;
  blanco: number; // destello al recibir daño, 0..1
  volteado: boolean;
  muerto: boolean;
}

export class Lienzo {
  canvas: HTMLCanvasElement;
  ajustes: Ajustes;
  private ctx: CanvasRenderingContext2D;
  private j: Juego | null = null;
  private capa: CapaPunteria | undefined;
  private c = 40; // lado de casilla en píxeles de lienzo
  private margen = 20;
  private enc: Encuadre = encuadra(868, 1);
  private dpr = 1;
  private fondo = document.createElement('canvas');
  private fuera = document.createElement('canvas');
  /** Aumento de las cifras: ver `escalaCifras`. */
  private ec = 1;
  private cCss = 40;
  private firma = '';
  private firmaFuera = '';
  private luz = new MapaLuz();
  private actores = new Map<number, Actor>();
  private efectos = new Efectos();
  private sec: Secuencia | null = null;
  private resuelve: (() => void) | null = null;
  private sacudida = 0;
  private velo = 0; // fundido al cambiar de planta
  private raf = 0;
  private ultimo = 0;
  private reloj = 0;
  private sucio = true;
  private vivo = true;
  /** Casillas donde se vio por última vez a quien ahora no se ve. */
  recuerdos: readonly number[] = [];
  private burbujas = Array.from({ length: 26 }, (_, i) => ({ a: ruido(i, 1) * TAU, d: ruido(i, 2), v: 0.03 + ruido(i, 3) * 0.05, r: 0.05 + ruido(i, 4) * 0.13, f: ruido(i, 5) }));
  private medida = { n: 0, ms: 0 };
  /** Milisegundos medios por dibujo desde la última puesta a cero, para las pruebas de rendimiento. */
  get coste(): number {
    return this.medida.n ? this.medida.ms / this.medida.n : 0;
  }
  reiniciaCoste(): void {
    this.medida = { n: 0, ms: 0 };
  }

  constructor(canvas: HTMLCanvasElement, ajustes: Ajustes) {
    this.canvas = canvas;
    this.ajustes = ajustes;
    this.ctx = canvas.getContext('2d')!;
    document.addEventListener('visibilitychange', this.alCambiarVisibilidad);
    this.redimensiona();
    this.arranca();
  }

  /** Ajusta el tamaño al contenedor y a la densidad de píxeles. */
  redimensiona(): void {
    const caja = this.canvas.parentElement?.getBoundingClientRect();
    const lado = Math.max(200, Math.floor(Math.min(caja?.width || 900, caja?.height || caja?.width || 900)));
    const dpr = Math.min(2.5, window.devicePixelRatio || 1);
    const tam = Math.round(lado * dpr);
    this.canvas.style.width = this.canvas.style.height = `${lado}px`;
    if (this.canvas.width !== tam) this.canvas.width = this.canvas.height = tam;
    this.dpr = dpr;
    this.firma = this.firmaFuera = '';
    this.encaja();
  }

  /** El marco no cambia; el contenido se acerca hasta llenarlo. */
  private encaja(): void {
    this.enc = encuadra(this.canvas.width, this.j ? aumento(this.j.nivel) : 1);
    this.c = this.enc.c;
    this.margen = this.enc.margen;
    this.cCss = this.c / this.dpr;
    this.sucio = true;
  }

  /** Lado de una casilla en píxeles CSS. */
  get ladoCss(): number {
    return this.cCss;
  }
  /** Casilla bajo unas coordenadas de cliente, o −1. */
  casillaEn(x: number, y: number): number {
    const r = this.canvas.getBoundingClientRect();
    if (!r.width) return -1;
    const k = this.canvas.width / r.width;
    const p = casillaDe(this.enc, (x - r.left) * k, (y - r.top) * k);
    return p < 0 || this.j?.nivel.terreno[p] === T.vacio ? -1 : p;
  }

  /** Fija el estado que se dibuja (sin animar). */
  muestra(j: Juego, capa?: CapaPunteria): void {
    this.cierra();
    const otra = this.j?.nivel.piso !== j.nivel.piso;
    this.fija(j);
    if (otra) for (const a of this.actores.values()) a.alfa = a.ve ? 1 : 0;
    this.capa = capa;
  }

  /** Cambia solo la puntería, sin cortar la animación en curso. */
  apunta(capa?: CapaPunteria): void {
    this.capa = capa;
    this.sucio = true;
  }

  /**
   * Anima los sucesos ya aplicados a `j` y acaba mostrando el estado final.
   * Una llamada nueva acelera y cierra la anterior: la entrada nunca espera.
   */
  anima(sucesos: readonly Suceso[], j: Juego): Promise<void> {
    this.cierra();
    this.capa = undefined;
    const baja = sucesos.some((s) => s.t === 'baja');
    if (baja || !this.j || this.j.nivel.piso !== j.nivel.piso) {
      this.efectos.limpia();
      this.fija(j);
      for (const a of this.actores.values()) a.alfa = a.ve ? 1 : 0;
      this.velo = this.ajustes.movimientoReducido ? 0 : 1;
      return Promise.resolve();
    }
    if (document.hidden || !sucesos.length) {
      this.fija(j);
      return Promise.resolve();
    }
    this.j = j;
    this.luz.calcula(j, this.ajustes.altoContraste);
    this.sec = this.guion(sucesos, j);
    const total = this.sec.fin;
    // Los turnos muy cargados se comprimen, pero no hasta lo ilegible.
    this.sec.escala = Math.min(2.2, Math.max(1, total / TURNO)) * this.ajustes.velocidad;
    return new Promise((r) => {
      this.resuelve = r;
    });
  }

  destruye(): void {
    this.cierra();
    this.vivo = false;
    cancelAnimationFrame(this.raf);
    document.removeEventListener('visibilitychange', this.alCambiarVisibilidad);
  }

  // ───────────── Estado mostrado ─────────────

  private cierra(): void {
    if (!this.sec) return;
    this.sec = null;
    if (this.j) this.fija(this.j);
    const r = this.resuelve;
    this.resuelve = null;
    r?.();
  }

  private fija(j: Juego): void {
    this.j = j;
    this.encaja();
    this.luz.calcula(j, this.ajustes.altoContraste);
    const vistos = new Set<number>([-1]);
    this.actualiza(this.actorDe(-1, j.jug.p, null), j);
    for (const s of j.g.seres) {
      vistos.add(s.id);
      this.actualiza(this.actorDe(s.id, s.p, s), j);
    }
    for (const id of this.actores.keys()) if (!vistos.has(id)) this.actores.delete(id);
    this.sucio = true;
  }

  private actorDe(id: number, p: number, s: Ser | null): Actor {
    let a = this.actores.get(id);
    if (!a) {
      a = { id, ser: s && { ...s }, x: xDe(p), y: yDe(p), dx: 0, dy: 0, vida: 0, vidaMax: 1, escudo: 0, estados: [], ve: 0, alfa: 0, blanco: 0, volteado: false, muerto: false };
      this.actores.set(id, a);
    }
    return a;
  }

  private actualiza(a: Actor, j: Juego): void {
    const s = a.id < 0 ? null : (j.ser(a.id) ?? null);
    const c = s ?? j.jug;
    a.ser = s && { ...s };
    a.x = xDe(c.p);
    a.y = yDe(c.p);
    a.dx = a.dy = 0;
    a.vida = c.vida;
    a.vidaMax = s ? s.vidaMax : j.vidaMax();
    a.escudo = c.escudo;
    a.estados = c.estados.map((e) => ({ e: e.e }));
    a.ve = s ? j.ve(s) : 2;
    a.muerto = false;
  }

  /** Convierte los sucesos en una línea de tiempo con solapes. */
  private guion(sucesos: readonly Suceso[], j: Juego): Secuencia {
    const sec = new Secuencia();
    const ef = this.efectos;
    const calma = this.ajustes.movimientoReducido;
    ef.reducido = calma;
    const av = avisos(this.ajustes);
    const libre = new Map<number, number>(); // cuándo queda libre cada actor
    let base = 0; // inicio más temprano para lo que venga
    let impacto = 0; // momento del último golpe: ahí caen sus daños
    const { ve } = j.vision();
    const visible = (id: number, p: number) => id === -1 || !!ve[p] || (this.actores.get(id)?.ve ?? 0) > 0;
    // Quien aparece a mitad de turno empieza invisible en su sitio.
    for (const s of j.g.seres)
      if (!this.actores.has(s.id)) {
        const ap = sucesos.find((x) => x.t === 'aparece' && x.id === s.id);
        const a = this.actorDe(s.id, ap && 'p' in ap ? ap.p : s.p, s);
        a.vida = a.vidaMax = s.vidaMax;
        a.ve = 0;
      }
    for (const a of this.actores.values()) {
      const s = a.id < 0 ? undefined : j.ser(a.id);
      // Se ve durante la animación si se veía antes o se ve después.
      if (s) a.ve = Math.max(a.ve, j.ve(s)) as 0 | 1 | 2;
    }

    for (const s of sucesos) {
      switch (s.t) {
        case 'mueve': {
          const a = this.actores.get(s.id);
          if (!a) break;
          const dur = calma ? 60 : s.modo === 'paso' ? 110 : s.modo === 'empuje' ? 100 : 150;
          const ini = Math.max(s.modo === 'paso' ? base : impacto, libre.get(s.id) ?? 0);
          const [x0, y0, x1, y1] = [xDe(s.de), yDe(s.de), xDe(s.a), yDe(s.a)];
          sec.pon({
            ini,
            dur,
            alEmpezar: () => {
              if (x1 !== x0) a.volteado = x1 < x0;
            },
            paso: (k) => {
              const f = s.modo === 'paso' ? k * (2 - k) : suave(k);
              a.x = x0 + (x1 - x0) * f;
              a.y = y0 + (y1 - y0) * f;
              a.dy = calma ? 0 : s.modo === 'salto' ? -vaiven(k) * 0.55 : s.modo === 'paso' ? -vaiven(k) * 0.09 : 0;
            },
          });
          libre.set(s.id, ini + dur);
          if (s.modo !== 'paso') impacto = Math.max(impacto, ini + dur * 0.8);
          break;
        }
        case 'golpe':
        case 'habilidad':
        case 'consumible': {
          const id = s.t === 'golpe' ? s.de : -1;
          const a = this.actores.get(id);
          const destino = s.t === 'golpe' ? s.a : (s.casillas[0] ?? j.jug.p);
          const ini = Math.max(base, libre.get(id) ?? 0);
          const desde = a ? Math.round(a.y) * LADO + Math.round(a.x) : destino;
          const d = distancia(desde, destino);
          const visto = visible(id, destino) || s.casillas.some((p) => ve[p]);
          const cerca = d === 1 && a;
          if (cerca && !calma) {
            const ux = xDe(destino) - xDe(desde);
            const uy = yDe(destino) - yDe(desde);
            sec.pon({
              ini,
              dur: 120,
              alEmpezar: () => {
                if (ux) a.volteado = ux < 0;
              },
              paso: (k) => {
                a.dx = ux * vaiven(k) * 0.38;
                a.dy = uy * vaiven(k) * 0.38;
              },
            });
          }
          const vuelo = cerca || d === 0 ? 45 : Math.min(130, 50 + d * 14);
          if (!cerca && d > 1 && a && visto) {
            const col = id === -1 ? av.apunta : av.peligro;
            sec.pon({ ini, dur: 1, paso: () => {}, alEmpezar: () => ef.estela(a.x + 0.5, a.y + 0.45, xDe(destino) + 0.5, yDe(destino) + 0.5, col) });
          }
          impacto = ini + vuelo;
          if (visto && (s.casillas.length > 1 || s.t !== 'golpe')) sec.pon({ ini: impacto, dur: 1, paso: () => {}, alEmpezar: () => ef.zona(s.casillas.filter((p) => ve[p] || p === j.jug.p), id === -1 ? av.apunta : av.peligro) });
          libre.set(id, ini + 110);
          // Los atacantes se escalonan para que se distinga quién pega.
          base = Math.max(base, ini + 70);
          break;
        }
        case 'dano': {
          const a = this.actores.get(s.id);
          const n = s.n;
          const mio = s.id === -1;
          const v = visible(s.id, s.p);
          sec.pon({
            ini: impacto,
            dur: calma ? 80 : 130,
            alEmpezar: () => {
              if (a) {
                a.vida = Math.max(0, a.vida - n);
                a.escudo = Math.max(0, a.escudo - (s.absorbido ?? 0));
              }
              if (!v) return;
              const x = xDe(s.p) + 0.5;
              const y = yDe(s.p) + 0.25;
              if (n > 0) ef.numero(x, y, `${mio ? '−' : ''}${n}${s.critico ? '!' : ''}`, mio ? av.peligro : COLOR_DANO[s.tipo], s.critico ? 0.66 : mio ? 0.56 : 0.48, mio ? 0 : DERIVA);
              if (s.absorbido) ef.numero(x, y, `◈${s.absorbido}`, '#cfe9ff', 0.4, mio ? 0 : DERIVA);
              ef.estallido(x, y + 0.25, s.tipo === 'fisico' ? (mio ? '#ff8f7d' : '#f4e6d0') : COLOR_DANO[s.tipo], s.critico ? 14 : 7, { forma: 'chispa', r: 0.07 });
              if (mio && !calma && n >= a!.vidaMax * 0.12) this.sacudida = Math.min(1, n / (a!.vidaMax * 0.35));
            },
            paso: (k) => {
              if (a) a.blanco = 1 - k;
            },
          });
          break;
        }
        case 'esquiva':
        case 'falla': {
          if (!visible(s.id, s.p)) break;
          const a = this.actores.get(s.id);
          sec.pon({
            ini: impacto,
            dur: 110,
            alEmpezar: () => ef.numero(xDe(s.p) + 0.5, yDe(s.p) + 0.2, s.t === 'esquiva' ? 'esquiva' : 'falla', '#dfe8f2', 0.32),
            paso: (k) => {
              if (a && s.t === 'esquiva' && !calma) a.dx = vaiven(k) * 0.25;
            },
          });
          break;
        }
        case 'cura':
        case 'escudo': {
          const a = this.actores.get(s.id);
          const v = visible(s.id, s.p);
          sec.pon({
            ini: impacto,
            dur: 1,
            paso: () => {},
            alEmpezar: () => {
              if (a) {
                if (s.t === 'cura') a.vida = Math.min(a.vidaMax, a.vida + s.n);
                else a.escudo += s.n;
              }
              if (!v) return;
              const col = s.t === 'cura' ? av.bueno : '#cfe9ff';
              ef.numero(xDe(s.p) + 0.5, yDe(s.p) + 0.2, `${s.t === 'cura' ? '+' : '◈'}${s.n}`, col, 0.44);
              ef.estallido(xDe(s.p) + 0.5, yDe(s.p) + 0.6, col, 6, { vel: 1, grav: -4, r: 0.05 });
            },
          });
          break;
        }
        case 'cauteriza':
          sec.pon({ ini: base, dur: 1, paso: () => {}, alEmpezar: () => ef.estallido(xDe(j.jug.p) + 0.5, yDe(j.jug.p) + 0.5, '#ffb347', 16, { vel: 2, grav: -3 }) });
          break;
        case 'estado': {
          if (!visible(s.id, s.p)) break;
          const col = COLOR_ESTADO[s.e];
          sec.pon({ ini: impacto + 30, dur: 1, paso: () => {}, alEmpezar: () => ef.estallido(xDe(s.p) + 0.5, yDe(s.p) + 0.4, col, 4, { vel: 1.4, grav: -1, r: 0.05 }) });
          break;
        }
        case 'muere': {
          const a = this.actores.get(s.id);
          if (!a) break;
          const v = visible(s.id, s.p);
          const jefe = esJefe(defSer(s.def));
          sec.pon({
            ini: Math.max(impacto + 40, libre.get(s.id) ?? 0),
            dur: calma ? 80 : jefe ? 320 : 170,
            alEmpezar: () => {
              a.muerto = true;
              if (v) ef.estallido(xDe(s.p) + 0.5, yDe(s.p) + 0.5, defSer(s.def).aspecto.tono, jefe ? 50 : 14, { vel: jefe ? 6 : 3.4, forma: 'cuadro', r: 0.07, vida: 480 });
              if (v) ef.estallido(xDe(s.p) + 0.5, yDe(s.p) + 0.5, '#ffc766', jefe ? 30 : 5, { vel: 1.5, grav: -5, r: 0.045, vida: 620 });
            },
            paso: (k) => {
              a.alfa = Math.min(a.alfa, 1 - k);
            },
          });
          break;
        }
        case 'aparece':
          if (ve[s.p]) sec.pon({ ini: impacto, dur: 1, paso: () => {}, alEmpezar: () => ef.estallido(xDe(s.p) + 0.5, yDe(s.p) + 0.7, '#b9c9e8', 10, { forma: 'nube', vel: 1.4, grav: 0, r: 0.14 }) });
          break;
        case 'alerta':
          if (visible(s.id, s.p)) sec.pon({ ini: base, dur: 1, paso: () => {}, alEmpezar: () => ef.numero(xDe(s.p) + 0.5, yDe(s.p) - 0.05, '!', av.peligro, 0.75) });
          break;
        case 'fase':
          sec.pon({
            ini: impacto,
            dur: 1,
            paso: () => {},
            alEmpezar: () => {
              ef.numero(xDe(s.p) + 0.5, yDe(s.p) - 0.5, s.nombre, '#ffe9a8', 0.46);
              ef.estallido(xDe(s.p) + 0.5, yDe(s.p) + 0.5, av.peligro, 36, { vel: 6, grav: 0, forma: 'chispa', r: 0.09 });
              if (!calma) this.sacudida = 1;
            },
          });
          break;
        case 'vapor': {
          const l = s.casillas.filter((p) => ve[p]);
          sec.pon({ ini: base, dur: 1, paso: () => {}, alEmpezar: () => l.forEach((p) => ef.estallido(xDe(p) + 0.5, yDe(p) + 0.6, '#eef4f6', 5, { forma: 'nube', vel: 0.8, grav: -3, r: 0.2, vida: 620 })) });
          break;
        }
        case 'marea': {
          const l = s.casillas.filter((p) => ve[p]);
          sec.pon({ ini: base, dur: 1, paso: () => {}, alEmpezar: () => l.forEach((p) => ef.estallido(xDe(p) + 0.5, yDe(p) + 0.5, '#bfeaf5', 8, { vel: 2.4, sube: 2, grav: 9, r: 0.07 })) });
          break;
        }
        case 'cofre':
        case 'fanal':
          sec.pon({ ini: base, dur: 1, paso: () => {}, alEmpezar: () => ef.estallido(xDe(s.p) + 0.5, yDe(s.p) + 0.35, '#ffd36b', 18, { vel: 2.4, grav: -2, r: 0.055, vida: 600 }) });
          impacto = Math.max(impacto, base);
          break;
        case 'superficie': {
          const col = { fuego: '#ff9440', aceite: '#6b4a22', resplandor: '#fff3bf', tinta: '#2c2546', esporas: '#c5e25a', sal: '#eef5ff' }[s.s];
          sec.pon({ ini: impacto, dur: 1, paso: () => {}, alEmpezar: () => s.casillas.filter((p) => ve[p]).slice(0, 14).forEach((p) => ef.estallido(xDe(p) + 0.5, yDe(p) + 0.6, col, 3, { vel: 1.2, grav: -2 })) });
          break;
        }
        default:
          break;
      }
    }
    return sec;
  }

  // ───────────── Bucle ─────────────

  private alCambiarVisibilidad = (): void => {
    if (document.hidden) {
      this.cierra();
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    } else this.arranca();
  };

  private arranca(): void {
    if (this.raf || !this.vivo || document.hidden) return;
    this.ultimo = performance.now();
    this.raf = requestAnimationFrame(this.fotograma);
  }

  private fotograma = (ahora: number): void => {
    this.raf = this.vivo ? requestAnimationFrame(this.fotograma) : 0;
    if (!this.j) return;
    const ms = Math.min(60, ahora - this.ultimo);
    const calma = this.ajustes.movimientoReducido;
    const activo = !!this.sec || this.efectos.activos || this.velo > 0 || this.sacudida > 0;
    // En reposo bastan 30 fotogramas; con movimiento reducido, ninguno si nada cambia.
    if (!activo && !this.sucio && (calma || ahora - this.ultimo < 31)) return;
    this.ultimo = ahora;
    if (!calma) this.reloj += ms / 1000;
    if (this.sec) {
      this.sec.avanza(ms);
      if (!this.sec.activa) this.cierra();
    }
    this.efectos.avanza(ms * Math.min(2, this.ajustes.velocidad));
    this.sacudida = Math.max(0, this.sacudida - ms / 220);
    this.velo = Math.max(0, this.velo - ms / 320);
    let sigue = this.luz.avanza(calma ? 1 : 1 - Math.exp(-ms / 70));
    for (const a of this.actores.values()) {
      if (a.muerto) continue;
      const meta = a.ve > 0 ? 1 : 0;
      if (Math.abs(meta - a.alfa) > 0.02) sigue = true;
      a.alfa += (meta - a.alfa) * (calma ? 1 : 1 - Math.exp(-ms / 60));
    }
    this.sucio = sigue;
    const t0 = performance.now();
    this.pinta();
    this.medida.ms += performance.now() - t0;
    this.medida.n++;
  };

  // ───────────── Dibujo ─────────────

  private prepara(j: Juego): void {
    const c = this.c;
    const f = firmaTerreno(j.nivel, c);
    if (f !== this.firma) {
      this.firma = f;
      this.fondo.width = this.fondo.height = LADO * c;
      pintaTerreno(this.fondo.getContext('2d')!, j.nivel, c);
    }
    const { marco, margenMarco } = this.enc;
    const g = `${j.nivel.bioma}:${marco}:${this.canvas.width}`;
    if (g !== this.firmaFuera) {
      this.firmaFuera = g;
      this.fuera.width = this.fuera.height = this.canvas.width;
      pintaExterior(this.fuera.getContext('2d')!, j.nivel, marco, margenMarco, this.canvas.width);
    }
  }

  private pinta(): void {
    const j = this.j!;
    this.prepara(j);
    const { ctx, c } = this;
    const n = j.nivel;
    const t = this.reloj;
    const av = avisos(this.ajustes);
    const { ve } = j.vision();
    const pulso = Math.sin(t * 5) * 0.5 + 0.5;
    this.ec = this.efectos.escala = escalaCifras(this.ajustes.escalaTexto, this.cCss);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#010308';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    const s = this.sacudida * c * 0.14;
    const ox = this.margen + (s ? Math.sin(t * 90) * s : 0);
    const oy = this.margen + (s ? Math.cos(t * 77) * s : 0);
    ctx.translate(ox, oy);
    const en = (p: number, f: () => void) => {
      ctx.save();
      ctx.translate(xDe(p) * c, yDe(p) * c);
      f();
      ctx.restore();
    };

    // Suelo y lo que está pegado a él, sujeto a la luz.
    ctx.drawImage(this.fondo, 0, 0);
    for (let p = 0; p < CASILLAS; p++) {
      if (!n.explorado[p]) continue;
      const te = n.terreno[p];
      if (te === T.agua || te === T.profunda) this.olas(p, te === T.profunda, t);
      if (n.superficie[p]) en(p, () => pintaSuperficie(ctx, n.superficie[p]!, p, c, t, n.supTurnos[p]!));
    }
    for (const r of n.rasgos) if (n.explorado[r.p]) en(r.p, () => pintaRasgo(ctx, r, c, t));
    for (const x of n.suelo) if (n.explorado[x.p]) en(x.p, () => pintaSuelto(ctx, x, c, t + x.p));
    this.luz.aplica(ctx, c);
    this.halos(t);

    // Avisos del suelo: a plena vista aunque la casilla esté en penumbra.
    this.avisoEscalera(j, av.apunta, t, !!ve[n.salida]);
    if (n.bioma === 'maquinas')
      for (let p = 0; p < CASILLAS; p++) if (n.terreno[p] === T.vapor && n.explorado[p] && Juego.vaporEn(p, n.turnosAqui + 1)) this.avisoVapor(p, av.peligro, av.peligroOsc, pulso);
    this.avisoMarea(j, t, av.tinta);
    const quieto = !this.sec;
    if (quieto) pintaFijadas(ctx, j, c, av, pulso);
    this.efectos.pintaBajo(ctx, c);
    if (this.capa && quieto) pintaPunteria(ctx, { validas: this.capa.validas, zona: this.capa.zona, camino: this.capa.camino ?? [], cursor: -1 }, c, av, t);

    // Seres, de arriba abajo.
    const orden = [...this.actores.values()].filter((a) => a.alfa > 0.02).sort((a, b) => Math.round(a.y) - Math.round(b.y) || +this.esJefe(b) - +this.esJefe(a) || b.id - a.id);
    for (const a of orden) this.pintaActor(j, a, t);
    // Quien queda detrás de un jefe se repinta encima: el jefe es translúcido, no una pared.
    const jefes = orden.filter((a) => this.esJefe(a) && !a.muerto);
    if (jefes.length) for (const a of orden) if (jefes.some((x) => this.tapado(x, a))) this.pintaActor(j, a, t);
    // Partículas y cifras antes que los avisos: nunca tapan una intención.
    this.efectos.pintaSobre(ctx, c);
    for (const a of orden) this.pintaMarcas(j, a, t, quieto);
    for (const p of this.recuerdos)
      en(p, () => {
        ctx.globalAlpha = 0.75;
        ctx.strokeStyle = '#93a8dc';
        ctx.lineWidth = Math.max(1, c * 0.035);
        ctx.setLineDash([c * 0.08, c * 0.1]);
        ctx.strokeRect(c * 0.16, c * 0.16, c * 0.68, c * 0.68);
        texto(ctx, '?', c * 0.5, c * 0.52, c * 0.42, '#93a8dc', av.tinta);
      });
    if (quieto) pintaFijadasNumeros(ctx, j, c, av, this.ec);
    if (this.capa && quieto) pintaPunteria(ctx, { cursor: this.capa.cursor, validas: [], zona: [], ...(this.capa.dano ? { dano: this.capa.dano } : {}) }, c, av, t, this.ec);

    // Torre y mar por encima de cualquier desborde del círculo.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(this.fuera, 0, 0);
    this.mar(t);
    if (this.velo > 0) {
      ctx.fillStyle = `rgba(1,3,8,${suave(this.velo)})`;
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }

  private olas(p: number, honda: boolean, t: number): void {
    const { ctx, c } = this;
    const x = xDe(p) * c;
    const y = yDe(p) * c;
    ctx.strokeStyle = honda ? 'rgba(140,205,235,.4)' : 'rgba(205,246,246,.42)';
    ctx.lineWidth = Math.max(1, c * 0.035);
    ctx.beginPath();
    for (let i = 0; i < 2; i++) {
      const f = ruido(p, i + 3);
      const wy = y + c * (0.28 + i * 0.42 + Math.sin(t * 1.1 + f * 9) * 0.05);
      const wx = x + c * (0.08 + f * 0.3 + Math.sin(t * 0.6 + f * 7) * 0.06);
      ctx.moveTo(wx, wy);
      ctx.quadraticCurveTo(wx + c * 0.13, wy - c * 0.09, wx + c * 0.26, wy);
      ctx.quadraticCurveTo(wx + c * 0.39, wy + c * 0.07, wx + c * 0.5, wy);
    }
    ctx.stroke();
  }

  /** Halos cálidos aditivos: farol, fanales y fuegos. */
  private halos(t: number): void {
    const { ctx, c } = this;
    const j = this.j!;
    const yo = this.actores.get(-1);
    const { ve } = j.vision();
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const halo = (x: number, y: number, r: number, col: string, a: number) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${col},${a})`);
      g.addColorStop(0.4, `rgba(${col},${a * 0.4})`);
      g.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    };
    if (yo && j.jug.farol > 0) {
      const f = 1 + Math.sin(t * 7.3) * 0.02 + Math.sin(t * 12.1) * 0.015;
      halo((yo.x + 0.5) * c, (yo.y + 0.5) * c, (j.jug.farol === 2 ? 4.2 : 2.3) * c * f, '255,176,84', j.jug.farol === 2 ? 0.3 : 0.24);
    }
    for (const r of j.nivel.rasgos) if (r.tipo === 'fanal' && r.usado && j.nivel.explorado[r.p]) halo((xDe(r.p) + 0.5) * c, (yDe(r.p) + 0.4) * c, c * (2.4 + Math.sin(t * 6 + r.p) * 0.08), '255,190,100', ve[r.p] ? 0.42 : 0.2);
    let fuegos = 0;
    for (let p = 0; p < CASILLAS && fuegos < 24; p++)
      if (j.nivel.superficie[p] === S.fuego && ve[p]) {
        fuegos++;
        halo((xDe(p) + 0.5) * c, (yDe(p) + 0.6) * c, c * 1.3, '255,120,40', 0.22);
      }
    ctx.restore();
  }

  private avisoEscalera(j: Juego, color: string, t: number, vista: boolean): void {
    const n = j.nivel;
    if (!n.explorado[n.salida]) return;
    const { ctx, c } = this;
    const x = (xDe(n.salida) + 0.5) * c;
    const y = (yDe(n.salida) + 0.5) * c;
    if (j.jefeVivo()) {
      // Cadenas en aspa y candado.
      ctx.strokeStyle = '#0a0c12';
      ctx.lineWidth = c * 0.16;
      for (let k = 0; k < 2; k++) {
        ctx.beginPath();
        ctx.moveTo(x - c * 0.42, y - c * 0.42);
        ctx.lineTo(x + c * 0.42, y + c * 0.42);
        ctx.moveTo(x + c * 0.42, y - c * 0.42);
        ctx.lineTo(x - c * 0.42, y + c * 0.42);
        ctx.setLineDash(k ? [c * 0.12, c * 0.05] : []);
        ctx.stroke();
        ctx.strokeStyle = '#a9b4c0';
        ctx.lineWidth = c * 0.085;
      }
      ctx.setLineDash([]);
      ctx.fillStyle = '#ffd35a';
      ctx.strokeStyle = '#2a1a05';
      ctx.lineWidth = Math.max(1.5, c * 0.05);
      ctx.beginPath();
      ctx.arc(x, y - c * 0.05, c * 0.1, Math.PI, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(x - c * 0.16, y - c * 0.05, c * 0.32, c * 0.26, c * 0.04);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2a1a05';
      ctx.fillRect(x - c * 0.025, y + c * 0.03, c * 0.05, c * 0.1);
      return;
    }
    // Galón descendente: se reconoce incluso fuera de la luz.
    const b = Math.sin(t * 3) * c * 0.04;
    ctx.globalAlpha = vista ? 1 : 0.7;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const [w, col] of [[0.17, '#05070d'], [0.085, color]] as const) {
      ctx.strokeStyle = col;
      ctx.lineWidth = c * w;
      ctx.beginPath();
      for (const k of [-0.1, 0.12]) {
        ctx.moveTo(x - c * 0.17, y + c * k + b - c * 0.06);
        ctx.lineTo(x, y + c * k + b + c * 0.09);
        ctx.lineTo(x + c * 0.17, y + c * k + b - c * 0.06);
      }
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
    ctx.globalAlpha = 1;
  }

  private avisoVapor(p: number, color: string, oscuro: string, pulso: number): void {
    const { ctx, c } = this;
    const x = xDe(p) * c;
    const y = yDe(p) * c;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.5, c * 0.06);
    ctx.globalAlpha = 0.75 + pulso * 0.25;
    ctx.beginPath();
    ctx.roundRect(x + c * 0.06, y + c * 0.06, c * 0.88, c * 0.88, c * 0.1);
    ctx.stroke();
    ctx.lineCap = 'round';
    for (const [w, col] of [[0.15, oscuro], [0.075, '#ffffff']] as const) {
      ctx.strokeStyle = col;
      ctx.lineWidth = c * w;
      ctx.beginPath();
      for (const k of [0.32, 0.5, 0.68]) {
        ctx.moveTo(x + c * k, y + c * 0.76);
        ctx.bezierCurveTo(x + c * (k - 0.13), y + c * 0.6, x + c * (k + 0.13), y + c * 0.45, x + c * k, y + c * 0.26);
      }
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
    ctx.globalAlpha = 1;
  }

  private avisoMarea(j: Juego, t: number, tinta: string): void {
    const n = j.nivel;
    const { ctx, c } = this;
    let i = n.inundadas;
    for (let k = 1; k <= 3; k++) {
      if (n.turnosAqui + k < n.marea) continue;
      for (let m = 0; m < 3 && i < n.ordenMarea.length; m++, i++) {
        const p = n.ordenMarea[i]!;
        if (!n.explorado[p]) continue;
        const x = xDe(p) * c;
        const y = yDe(p) * c;
        ctx.fillStyle = `rgba(40,140,200,${0.5 - k * 0.1})`;
        ctx.fillRect(x, y, c, c);
        ctx.strokeStyle = '#bfeaff';
        ctx.lineWidth = Math.max(1.5, c * 0.06);
        ctx.beginPath();
        for (const b of [0.26, 0.76]) {
          const d = Math.sin(t * 3 + p) * 0.03;
          ctx.moveTo(x + c * 0.1, y + c * (b + d));
          ctx.quadraticCurveTo(x + c * 0.3, y + c * (b - 0.14 + d), x + c * 0.5, y + c * (b + d));
          ctx.quadraticCurveTo(x + c * 0.7, y + c * (b + 0.14 + d), x + c * 0.9, y + c * (b + d));
        }
        ctx.stroke();
        texto(ctx, String(k), x + c * 0.5, y + c * 0.52, c * 0.34 * this.ec, '#eafaff', tinta);
      }
    }
  }

  private esJefe(a: Actor): boolean {
    return !!a.ser && esJefe(defSer(a.ser.def));
  }
  /** ¿Queda `o` detrás del dibujo de este jefe? */
  private tapado(jefe: Actor, o: Actor): boolean {
    const p = Math.round(jefe.y) * LADO + Math.round(jefe.x);
    return o !== jefe && !o.muerto && o.alfa > 0.02 && tapa(p, Math.round(o.y) * LADO + Math.round(o.x), ALTO_JEFE);
  }
  private cubre(jefe: Actor): boolean {
    return [...this.actores.values()].some((o) => this.tapado(jefe, o));
  }

  private pintaActor(j: Juego, a: Actor, t: number): void {
    const { ctx, c } = this;
    const x = (a.x + a.dx) * c;
    const y = (a.y + a.dy) * c;
    ctx.save();
    ctx.globalAlpha = a.alfa;
    const jefe = this.esJefe(a);
    // Sombra de pie, en su casilla aunque salte.
    ctx.fillStyle = 'rgba(2,4,10,.5)';
    ctx.beginPath();
    ctx.ellipse((a.x + 0.5) * c, (a.y + 0.88) * c, c * (jefe ? 0.55 : 0.33), c * (jefe ? 0.18 : 0.11), 0, 0, TAU);
    ctx.fill();
    if (!a.ser) {
      // Aro propio: siempre se sabe dónde estás.
      ctx.strokeStyle = j.oscuro() ? '#8fb4ff' : '#ffe1a0';
      ctx.lineWidth = Math.max(1.5, c * 0.05);
      ctx.beginPath();
      ctx.ellipse((a.x + 0.5) * c, (a.y + 0.88) * c, c * 0.4, c * 0.14, 0, 0, TAU);
      ctx.stroke();
      if (j.tiene(j.jug, 'oculto')) ctx.globalAlpha = a.alfa * 0.55;
      ctx.translate(x, y);
      pintaClase(ctx, j.jug.clase, c, { t, volteado: a.volteado, farol: j.jug.farol, contorno: '#fff4d6', ...(a.blanco > 0.45 ? { silueta: '#ffffff' } : {}) });
      ctx.restore();
      return;
    }
    const s = a.ser;
    if (s.bando === 'aliado') {
      ctx.strokeStyle = avisos(this.ajustes).bueno;
      ctx.lineWidth = Math.max(1.5, c * 0.045);
      ctx.setLineDash([c * 0.12, c * 0.08]);
      ctx.beginPath();
      ctx.ellipse((a.x + 0.5) * c, (a.y + 0.88) * c, c * 0.4, c * 0.14, 0, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    const as = defSer(s.def).aspecto;
    const k = jefe ? ALTO_JEFE : s.elite ? 1.12 : 1;
    const tam = c * k;
    ctx.translate(x + (c - tam) / 2, y + (c - tam) * 0.9);
    if (jefe && this.cubre(a)) ctx.globalAlpha = a.alfa * 0.5;
    const o = { t: t + s.id * 0.7, jefe, elite: s.elite, volteado: a.volteado || (a.dx === 0 && s.alerta === 2 && a.x > (this.actores.get(-1)?.x ?? 0)) };
    if (a.ve === 1) {
      ctx.globalAlpha *= 0.9;
      pintaSer(ctx, as, tam, { ...o, silueta: '#0a0f1f' });
    } else pintaSer(ctx, as, tam, a.blanco > 0.45 ? { ...o, silueta: '#ffffff' } : o);
    ctx.restore();
  }

  private pintaMarcas(j: Juego, a: Actor, t: number, quieto: boolean): void {
    const { ctx, c } = this;
    const av = avisos(this.ajustes);
    const x = a.x * c;
    const y = a.y * c;
    if (a.muerto) return;
    if (!a.ser) {
      pintaEstados(ctx, a.estados, x, y, c);
      if (a.escudo > 0) pintaVida(ctx, x, y, c, a.vida, a.vidaMax, a.escudo, true, av);
      return;
    }
    ctx.globalAlpha = a.alfa;
    if (a.ve === 1) {
      // Un bulto: solo se nota si va a golpear.
      ctx.strokeStyle = '#93a8dc';
      ctx.lineWidth = Math.max(1, c * 0.04);
      ctx.setLineDash([c * 0.1, c * 0.1]);
      ctx.beginPath();
      ctx.arc(x + c / 2, y + c / 2, c * 0.44, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      // Forma y color distintos: el aviso de golpe no depende solo del tono.
      const pr = presagio(j, a.ser);
      texto(ctx, pr === 'golpe' ? '!' : '?', x + c * 0.5, y + c * 0.5, c * (pr === 'golpe' ? 0.62 : 0.46), pr === 'golpe' ? '#ff9a86' : pr === 'acecho' ? '#ffe9a8' : '#c6d4ff', av.tinta);
      ctx.globalAlpha = 1;
      return;
    }
    const s = a.ser;
    const jefe = esJefe(defSer(s.def));
    if (jefe) {
      // Su casilla de verdad: el cuerpo sobresale, pero solo ocupa esta.
      for (const [w, col] of [[0.13, av.tinta], [0.06, av.peligro]] as const) {
        ctx.strokeStyle = col;
        ctx.lineWidth = Math.max(1.5, c * w);
        ctx.beginPath();
        for (const [u, v, i, k] of [[0.03, 0.03, 1, 1], [0.97, 0.03, -1, 1], [0.03, 0.97, 1, -1], [0.97, 0.97, -1, -1]] as const) {
          ctx.moveTo(x + c * (u + i * 0.24), y + c * v);
          ctx.lineTo(x + c * u, y + c * v);
          ctx.lineTo(x + c * u, y + c * (v + k * 0.24));
        }
        ctx.stroke();
      }
    }
    pintaVida(ctx, x, y, c, a.vida, a.vidaMax, a.escudo, s.bando === 'aliado', av, jefe ? 1.6 : 0.76);
    pintaEstados(ctx, a.estados, x - (jefe ? c * 0.35 : 0), y, c);
    if (s.elite) {
      // Corona de tres puntas junto a la barra.
      ctx.fillStyle = '#ffd35a';
      ctx.strokeStyle = av.tinta;
      ctx.lineWidth = Math.max(1, c * 0.04);
      ctx.beginPath();
      [[0.72, 0.9], [0.7, 0.7], [0.79, 0.79], [0.85, 0.66], [0.91, 0.79], [1, 0.7], [0.98, 0.9]].forEach(([u, v]) => ctx.lineTo(x + c * u!, y + c * v!));
      ctx.closePath();
      ctx.stroke();
      ctx.fill();
    }
    if (s.bando === 'enemigo') {
      if (s.alerta < 2) pintaAnimo(ctx, s, x, y, c, t, av);
      else if (quieto && a.alfa > 0.8) pintaIntencion(ctx, j, s, x, jefe ? y - c * 1.05 : y, c, av, this.ec);
    }
    ctx.globalAlpha = 1;
  }

  /** Burbujas y peces lejanos en el agua que rodea la torre. */
  private mar(t: number): void {
    const { ctx } = this;
    const c = this.enc.marco;
    const tam = this.canvas.width;
    const m = tam / 2;
    const R = 10.75 * c;
    ctx.save();
    ctx.lineWidth = Math.max(1, c * 0.03);
    for (const b of this.burbujas) {
      // Suben pegadas a la torre, solo por las esquinas donde hay mar.
      const k = (b.f + t * b.v) % 1;
      const y = tam * (1.05 - k * 1.1);
      const lado = b.a > Math.PI ? 1 : -1;
      const borde = Math.sqrt(Math.max(0, R * R - (y - m) ** 2));
      const hueco = m - borde;
      if (hueco < c * 0.4) continue;
      const x = m + lado * (borde + hueco * (0.12 + b.d * 0.8)) + Math.sin(t * 1.6 + b.a * 5) * c * 0.12;
      ctx.strokeStyle = 'rgba(170,225,240,.5)';
      ctx.fillStyle = 'rgba(120,190,215,.14)';
      ctx.beginPath();
      ctx.arc(x, y, b.r * c, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
}

// Partículas, números, estelas y línea de tiempo de la animación.
import { FUENTE } from './marcas.ts';

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

export interface Tramo {
  ini: number; // ms desde el arranque
  dur: number;
  paso: (k: number) => void;
  /** Se llama una sola vez al empezar. */
  alEmpezar?: () => void;
}

/** Línea de tiempo: avanza tramos solapados y se puede cerrar de golpe. */
export class Secuencia {
  private tramos: (Tramo & { fase: 0 | 1 | 2 })[] = [];
  private t = 0;
  escala = 1;
  fin = 0;

  pon(tr: Tramo): void {
    this.tramos.push({ ...tr, fase: 0 });
    this.fin = Math.max(this.fin, tr.ini + tr.dur);
  }
  get activa(): boolean {
    return this.tramos.length > 0;
  }
  avanza(ms: number): void {
    this.t += ms * this.escala;
    this.tramos.sort((a, b) => a.ini - b.ini);
    for (const x of this.tramos) {
      if (x.ini > this.t) continue;
      if (x.fase === 0) {
        x.fase = 1;
        x.alEmpezar?.();
      }
      const k = x.dur <= 0 ? 1 : Math.min(1, (this.t - x.ini) / x.dur);
      x.paso(k);
      if (k >= 1) x.fase = 2;
    }
    this.tramos = this.tramos.filter((x) => x.fase !== 2);
  }
}

export const suave = (k: number): number => 1 - (1 - k) ** 3;
export const vaiven = (k: number): number => Math.sin(k * Math.PI);

interface Particula {
  x: number; // en casillas
  y: number;
  vx: number;
  vy: number;
  vida: number;
  max: number;
  r: number;
  color: string;
  grav: number;
  forma: 'punto' | 'chispa' | 'nube' | 'cuadro';
}
interface Numero {
  x: number;
  y: number;
  s: string;
  color: string;
  tam: number;
  vida: number;
  max: number;
  /** Desvío lateral para que no se amontonen. */
  dx: number;
  /** Lo que se aparta de lado al subir, en casillas. */
  deriva: number;
}
interface Estela {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  color: string;
  vida: number;
  max: number;
}
interface Destello {
  p: number;
  color: string;
  vida: number;
  max: number;
}

/** Las cifras de los enemigos suben en diagonal: justo encima va el globo con su intención. */
export const DERIVA = 0.62;

export class Efectos {
  private particulas: Particula[] = [];
  private numeros: Numero[] = [];
  private estelas: Estela[] = [];
  private zonas: Destello[] = [];
  reducido = false;
  /** Aumento de las cifras según el tamaño de texto elegido. */
  escala = 1;

  get activos(): boolean {
    return this.particulas.length + this.numeros.length + this.estelas.length + this.zonas.length > 0;
  }
  limpia(): void {
    this.particulas = [];
    this.estelas = [];
    this.zonas = [];
    this.numeros = [];
  }

  estallido(x: number, y: number, color: string, n: number, o: { vel?: number; grav?: number; r?: number; forma?: Particula['forma']; vida?: number; sube?: number } = {}): void {
    if (this.reducido) return;
    for (let i = 0; i < n && this.particulas.length < 220; i++) {
      const a = Math.random() * TAU;
      const v = (o.vel ?? 3) * (0.4 + Math.random() * 0.8);
      const max = (o.vida ?? 380) * (0.6 + Math.random() * 0.6);
      this.particulas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.sube ?? 0), vida: max, max, r: (o.r ?? 0.06) * (0.6 + Math.random() * 0.8), color, grav: o.grav ?? 6, forma: o.forma ?? 'punto' });
    }
  }
  numero(x: number, y: number, s: string, color: string, tam: number, deriva = 0): void {
    const cerca = this.numeros.filter((n) => n.x === x && Math.abs(n.y - y) < 1.4 && n.vida > n.max * 0.35).length;
    // En abanico: centro, izquierda, derecha y vuelta a empezar más arriba.
    this.numeros.push({ x, y: y - Math.floor(cerca / 3) * 0.55 - (cerca % 3 ? 0.22 : 0), s, color, tam, vida: 750, max: 750, dx: [0, -0.68, 0.68][cerca % 3]!, deriva: cerca % 3 === 1 ? -deriva : deriva });
  }
  estela(x0: number, y0: number, x1: number, y1: number, color: string): void {
    this.estelas.push({ x0, y0, x1, y1, color, vida: 190, max: 190 });
  }
  zona(casillas: readonly number[], color: string): void {
    for (const p of casillas) this.zonas.push({ p, color, vida: 260, max: 260 });
  }

  avanza(ms: number): void {
    const s = ms / 1000;
    for (const q of this.particulas) {
      q.vida -= ms;
      q.x += q.vx * s;
      q.y += q.vy * s;
      q.vy += q.grav * s;
      q.vx *= 1 - 2 * s;
    }
    this.particulas = this.particulas.filter((q) => q.vida > 0);
    for (const l of [this.numeros, this.estelas, this.zonas]) for (const q of l) q.vida -= ms;
    this.numeros = this.numeros.filter((q) => q.vida > 0);
    this.estelas = this.estelas.filter((q) => q.vida > 0);
    this.zonas = this.zonas.filter((q) => q.vida > 0);
  }

  pintaBajo(ctx: Ctx, c: number): void {
    for (const z of this.zonas) {
      const k = z.vida / z.max;
      ctx.globalAlpha = k * 0.6;
      ctx.fillStyle = z.color;
      const m = (1 - k) * c * 0.12;
      ctx.fillRect((z.p % 21) * c + m, ((z.p / 21) | 0) * c + m, c - 2 * m, c - 2 * m);
    }
    ctx.globalAlpha = 1;
  }

  pintaSobre(ctx: Ctx, c: number): void {
    ctx.lineCap = 'round';
    for (const e of this.estelas) {
      const k = 1 - e.vida / e.max;
      const a = Math.max(0, k * 1.6 - 0.6);
      const b = Math.min(1, k * 1.6);
      const x = (f: number) => (e.x0 + (e.x1 - e.x0) * f) * c;
      const y = (f: number) => (e.y0 + (e.y1 - e.y0) * f) * c;
      for (const [w, col] of [[0.16, e.color], [0.06, '#ffffff']] as const) {
        ctx.strokeStyle = col;
        ctx.globalAlpha = w > 0.1 ? 0.55 : 0.95;
        ctx.lineWidth = w * c;
        ctx.beginPath();
        ctx.moveTo(x(a), y(a));
        ctx.lineTo(x(b), y(b));
        ctx.stroke();
      }
    }
    ctx.lineCap = 'butt';
    for (const q of this.particulas) {
      const k = q.vida / q.max;
      ctx.globalAlpha = q.forma === 'nube' ? k * 0.45 : Math.min(1, k * 1.6);
      ctx.fillStyle = q.color;
      const r = q.r * c * (q.forma === 'nube' ? 2.2 - k : k);
      if (q.forma === 'cuadro') ctx.fillRect(q.x * c - r, q.y * c - r, r * 2, r * 2);
      else if (q.forma === 'chispa') {
        ctx.strokeStyle = q.color;
        ctx.lineWidth = Math.max(1, r * 0.8);
        ctx.beginPath();
        ctx.moveTo(q.x * c, q.y * c);
        ctx.lineTo((q.x - q.vx * 0.05) * c, (q.y - q.vy * 0.05) * c);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(q.x * c, q.y * c, r, 0, TAU);
        ctx.fill();
      }
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    for (const n of this.numeros) {
      const k = 1 - n.vida / n.max;
      ctx.globalAlpha = Math.min(1, (n.vida / n.max) * 3);
      const pop = this.reducido ? 1 : k < 0.15 ? 0.7 + k * 3 : 1.15 - Math.min(0.15, (k - 0.15) * 0.5);
      const tam = n.tam * c * pop * this.escala;
      const x = (n.x + n.dx * this.escala + n.deriva * (this.reducido ? 1 : suave(k))) * c;
      const y = (n.y - (this.reducido ? 0.2 : suave(k) * 0.7)) * c;
      ctx.font = `900 ${Math.round(tam)}px ${FUENTE}`;
      ctx.lineWidth = Math.max(3, tam * 0.26);
      ctx.strokeStyle = '#05070d';
      ctx.strokeText(n.s, x, y);
      ctx.fillStyle = n.color;
      ctx.fillText(n.s, x, y);
    }
    ctx.globalAlpha = 1;
  }
}

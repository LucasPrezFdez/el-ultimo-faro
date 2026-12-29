// Pequeño taller de dibujo: formas con contorno de tinta, tres tonos y rayado de grabado.
export type RGB = readonly [number, number, number];
export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export const TINTA = '#0a1220';

const memo = new Map<string, RGB>();
export function rgb(hex: string): RGB {
  let r = memo.get(hex);
  if (!r) {
    let h = hex.replace('#', '');
    if (h.length === 3) h = [...h].map((c) => c + c).join('');
    const n = Number.parseInt(h.slice(0, 6), 16) || 0;
    r = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    memo.set(hex, r);
  }
  return r;
}
export function mezcla(a: string, b: string, f: number): string {
  const x = rgb(a);
  const y = rgb(b);
  return '#' + [0, 1, 2].map((i) => Math.round(x[i]! + (y[i]! - x[i]!) * f).toString(16).padStart(2, '0')).join('');
}
export const claro = (c: string, f = 0.42): string => mezcla(c, '#ffe6b4', f);
export const oscuro = (c: string, f = 0.5): string => mezcla(c, '#0b1a33', f);
export const alfa = (c: string, a: number): string => {
  const [r, g, b] = rgb(c);
  return `rgba(${r},${g},${b},${a})`;
};

/** Elipse como trazado SVG, con giro opcional en grados. */
export function el(x: number, y: number, rx: number, ry = rx, giro = 0): string {
  const a = (giro * Math.PI) / 180;
  const dx = Math.cos(a) * rx;
  const dy = Math.sin(a) * rx;
  return `M${x - dx} ${y - dy}A${rx} ${ry} ${giro} 1 1 ${x + dx} ${y + dy}A${rx} ${ry} ${giro} 1 1 ${x - dx} ${y - dy}Z`;
}
export const rec = (x: number, y: number, w: number, h: number, r = 0): string =>
  r ? `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}Z` : `M${x} ${y}h${w}v${h}h${-w}Z`;
export const poli = (...p: number[]): string => {
  let s = `M${p[0]} ${p[1]}`;
  for (let i = 2; i < p.length; i += 2) s += `L${p[i]} ${p[i + 1]}`;
  return s + 'Z';
};
/** Estrella o corona dentada de n puntas. */
export function puntas(x: number, y: number, r1: number, r2: number, n: number, giro = -90): string {
  const p: number[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = ((giro + (i * 180) / n) * Math.PI) / 180;
    const r = i % 2 ? r2 : r1;
    p.push(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  return poli(...p);
}

export class Kit {
  readonly c: Ctx;
  /** Píxeles por lado: a tamaños pequeños se ahorra detalle. */
  readonly tam: number;
  constructor(c: Ctx, tam: number) {
    this.c = c;
    this.tam = tam;
    c.lineJoin = 'round';
    c.lineCap = 'round';
  }
  /** Grosor del contorno: más grueso cuanto más pequeño se ve. */
  get g(): number {
    return this.tam < 40 ? 6 : this.tam < 64 ? 5 : 4.2;
  }

  /** Forma con volumen: contorno, base, sombra fría con rayado y luz cálida. */
  v(d: string, color: string, o: { luz?: number; sombra?: number; raya?: boolean; contorno?: boolean } = {}): this {
    const { c } = this;
    const p = new Path2D(d);
    if (o.contorno !== false) {
      c.strokeStyle = TINTA;
      c.lineWidth = this.g;
      c.stroke(p);
    }
    c.fillStyle = color;
    c.fill(p);
    c.save();
    c.clip(p);
    const s = o.sombra ?? 6;
    if (s) {
      const m = new Path2D('M-60-60H160V160H-60Z');
      m.addPath(p, new DOMMatrix([1, 0, 0, 1, -s * 0.8, -s]));
      c.fillStyle = oscuro(color);
      c.fill(m, 'evenodd');
      if (o.raya !== false && this.tam >= 44) {
        c.save();
        c.clip(m, 'evenodd');
        c.strokeStyle = alfa(TINTA, 0.4);
        c.lineWidth = 0.9;
        c.beginPath();
        for (let i = -100; i < 200; i += 4) {
          c.moveTo(i, 0);
          c.lineTo(i + 60, 100);
        }
        c.stroke();
        c.restore();
      }
      // Canto frío: luz del mar por abajo a la derecha.
      const r = new Path2D('M-60-60H160V160H-60Z');
      r.addPath(p, new DOMMatrix([1, 0, 0, 1, -1.5, -1.7]));
      c.fillStyle = 'rgba(126,190,224,.55)';
      c.fill(r, 'evenodd');
    }
    const l = o.luz ?? 4;
    if (l) {
      const m = new Path2D('M-60-60H160V160H-60Z');
      m.addPath(p, new DOMMatrix([1, 0, 0, 1, l * 0.6, l]));
      c.fillStyle = claro(color);
      c.fill(m, 'evenodd');
    }
    c.restore();
    return this;
  }
  /** Relleno plano. */
  f(d: string, color: string): this {
    this.c.fillStyle = color;
    this.c.fill(new Path2D(d));
    return this;
  }
  /** Miembro: trazo grueso con contorno, sombra y brillo. */
  l(d: string, color: string, w: number): this {
    const { c } = this;
    const p = new Path2D(d);
    const t = (col: string, an: number) => {
      c.strokeStyle = col;
      c.lineWidth = an;
      c.stroke(p);
    };
    t(TINTA, w + this.g);
    t(oscuro(color), w);
    c.save();
    c.translate(-w * 0.09, -w * 0.13);
    t(color, w * 0.72);
    c.translate(-w * 0.1, -w * 0.14);
    if (w > 4) t(claro(color), w * 0.24);
    c.restore();
    return this;
  }
  /** Línea simple. */
  t(d: string, color: string, w: number): this {
    this.c.strokeStyle = color;
    this.c.lineWidth = w;
    this.c.stroke(new Path2D(d));
    return this;
  }
  /** Resplandor suave. */
  brillo(x: number, y: number, r: number, color: string, a = 0.7): this {
    const g = this.c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, alfa(color, a));
    g.addColorStop(0.4, alfa(color, a * 0.45));
    g.addColorStop(1, alfa(color, 0));
    this.c.fillStyle = g;
    this.c.fillRect(x - r, y - r, r * 2, r * 2);
    return this;
  }
  /** Ojo encendido con pupila. */
  ojo(x: number, y: number, r: number, color = '#ffe9a0', pupila = true): this {
    this.f(el(x, y, r + 1.8), TINTA).f(el(x, y, r), color);
    if (pupila) this.f(el(x + r * 0.25, y + r * 0.1, r * 0.45, r * 0.6), TINTA);
    return this.f(el(x - r * 0.35, y - r * 0.4, r * 0.25), '#ffffff');
  }
  /** Fila de dientes triangulares entre dos puntos; h > 0 hacia abajo. */
  dientes(x0: number, y0: number, x1: number, y1: number, n: number, h: number, color = '#f6efd9'): this {
    let d = '';
    for (let i = 0; i < n; i++) {
      const a = i / n;
      const b = (i + 1) / n;
      const m = (a + b) / 2;
      d += `M${x0 + (x1 - x0) * a} ${y0 + (y1 - y0) * a}L${x0 + (x1 - x0) * b} ${y0 + (y1 - y0) * b}L${x0 + (x1 - x0) * m} ${y0 + (y1 - y0) * m + h}Z`;
    }
    return this.t(d, TINTA, 1.6).f(d, color);
  }
  /** Llama de tres capas con base en (x, y) y altura h. */
  llama(x: number, y: number, h: number, color = '#ff8a2a'): this {
    const w = h * 0.34;
    const p = (f: number) => `M${x} ${y - h * f}C${x + w * f * 0.4} ${y - h * 0.7 * f} ${x + w * 1.5 * f} ${y - h * 0.45 * f} ${x + w * f} ${y - h * 0.15 * f}C${x + w * 0.6 * f} ${y + 1} ${x - w * 0.6 * f} ${y + 1} ${x - w * f} ${y - h * 0.15 * f}C${x - w * 1.3 * f} ${y - h * 0.5 * f} ${x - w * 0.1 * f} ${y - h * 0.5 * f} ${x} ${y - h * f}Z`;
    return this.t(p(1), TINTA, 3).f(p(1), color).f(p(0.7), mezcla(color, '#ffd84a', 0.7)).f(p(0.38), '#fffbe0');
  }
  con(fn: (c: Ctx) => void): this {
    this.c.save();
    fn(this.c);
    this.c.restore();
    return this;
  }
}

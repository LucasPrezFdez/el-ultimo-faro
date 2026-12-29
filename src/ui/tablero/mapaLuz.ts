// Mapa de luz: un color por casilla, ampliado con interpolación y multiplicado
// sobre el tablero. Cada fotograma se acerca al objetivo para que nada salte.
import type { Juego } from '../../nucleo/motor.ts';
import { esSolido, VECINOS, xDe, yDe } from '../../nucleo/rejilla.ts';
import { CASILLAS, LADO, S, T } from '../../nucleo/tipos.ts';

/** Casillas del borde añadido para que la interpolación no corte en seco. */
const B = 1;
const N = LADO + B * 2;

export class MapaLuz {
  private objetivo = new Float32Array(CASILLAS * 3);
  private actual = new Float32Array(CASILLAS * 3);
  private lienzo = document.createElement('canvas');
  private ctx: CanvasRenderingContext2D;
  private img: ImageData;

  constructor() {
    this.lienzo.width = this.lienzo.height = N;
    this.ctx = this.lienzo.getContext('2d', { willReadFrequently: true })!;
    this.img = this.ctx.createImageData(N, N);
  }

  calcula(j: Juego, contraste: boolean): void {
    const { luz, ve } = j.vision();
    const n = j.nivel;
    const o = this.objetivo;
    const yo = j.jug.p;
    const radio = j.jug.farol === 2 ? 6.5 : j.jug.farol === 1 ? 3.5 : 0;
    const focos: { p: number; r: number; c: [number, number, number] }[] = [];
    for (const r of n.rasgos) if (r.tipo === 'fanal' && r.usado) focos.push({ p: r.p, r: 4.8, c: [255, 206, 130] });
    for (let p = 0; p < CASILLAS; p++) {
      if (n.superficie[p] === S.fuego) focos.push({ p, r: 2.7, c: [255, 150, 70] });
      else if (n.superficie[p] === S.resplandor) focos.push({ p, r: 2, c: [255, 246, 205] });
    }
    for (const s of j.g.seres) if (j.tiene(s, 'quemado')) focos.push({ p: s.p, r: 1.8, c: [255, 150, 70] });
    const x0 = xDe(yo);
    const y0 = yDe(yo);
    for (let p = 0; p < CASILLAS; p++) {
      let r = 0;
      let g = 0;
      let b = 0;
      if (n.explorado[p]) {
        [r, g, b] = contraste ? [104, 122, 158] : [72, 85, 118];
      }
      if (ve[p] && !luz[p]) [r, g, b] = contraste ? [140, 158, 192] : [108, 124, 162];
      if (ve[p] && luz[p]) {
        // Suelo mínimo garantizado: lo iluminado siempre se lee bien.
        [r, g, b] = contraste ? [210, 206, 198] : [168, 148, 126];
        const suma = (d: number, rad: number, c: readonly [number, number, number]) => {
          const f = Math.max(0, 1 - d / (rad + 0.9));
          const k = f * f * (3 - 2 * f);
          r += (c[0] - 60) * k;
          g += (c[1] - 60) * k;
          b += (c[2] - 60) * k;
        };
        if (radio) suma(Math.hypot(xDe(p) - x0, yDe(p) - y0), radio, [255, 208, 138]);
        for (const f of focos) {
          const d = Math.hypot(xDe(p) - xDe(f.p), yDe(p) - yDe(f.p));
          if (d < f.r + 1) suma(d, f.r, f.c);
        }
      }
      // Se normaliza en vez de recortar: recortar el rojo viraría la luz a verde.
      const f = 255 / Math.max(255, r, g, b);
      o[p * 3] = r * f;
      o[p * 3 + 1] = g * f;
      o[p * 3 + 2] = b * f;
    }
    // Los muros ya vistos toman algo de la luz del suelo vecino: contorno limpio.
    for (let p = 0; p < CASILLAS; p++) {
      if (!esSolido(n.terreno[p]!) || n.terreno[p] === T.vacio || o[p * 3]! > 0) continue;
      let m = 0;
      for (const q of VECINOS[p]!) if (!esSolido(n.terreno[q]!) && n.explorado[q]) m = 1;
      if (m) o.set(contraste ? [104, 122, 158] : [64, 76, 106], p * 3);
    }
  }

  /** k en 0..1: fracción del camino al objetivo en este fotograma. */
  avanza(k: number): boolean {
    let resta = 0;
    const a = this.actual;
    const o = this.objetivo;
    for (let i = 0; i < a.length; i++) {
      const d = o[i]! - a[i]!;
      a[i] = Math.abs(d) < 1 ? o[i]! : a[i]! + d * k;
      if (Math.abs(d) > resta) resta = Math.abs(d);
    }
    return resta > 1;
  }

  aplica(ctx: CanvasRenderingContext2D, c: number): void {
    const d = this.img.data;
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const tx = Math.min(LADO - 1, Math.max(0, x - B));
        const ty = Math.min(LADO - 1, Math.max(0, y - B));
        const p = (ty * LADO + tx) * 3;
        const i = (y * N + x) * 4;
        d[i] = this.actual[p]!;
        d[i + 1] = this.actual[p + 1]!;
        d[i + 2] = this.actual[p + 2]!;
        d[i + 3] = 255;
      }
    this.ctx.putImageData(this.img, 0, 0);
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(this.lienzo, -B * c, -B * c, N * c, N * c);
    ctx.restore();
  }
}

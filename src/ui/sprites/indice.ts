// Interfaz del arte. Todo se pinta en un cuadrado [0, tam]² con los pies cerca de 0,9·tam.
// Cada sprite se dibuja una vez en un lienzo aparte y después solo se copia.
import type { Aspecto, Clase } from '../../nucleo/tipos.ts';
import { CLASES_ARTE } from './clases.ts';
import { CUERPOS } from './cuerpos.ts';
import { DETALLES, DETRAS } from './detalles.ts';
import { dibujoDe } from './iconos.ts';
import { alfa, el, Kit, puntas, type Ctx } from './kit.ts';

export { ICONOS } from './iconos.ts';

export interface OpcionesSprite {
  /** Segundos, para respiración y brillos; 0 = quieto. */
  t?: number;
  jefe?: boolean;
  elite?: boolean;
  /** Mira a la izquierda. */
  volteado?: boolean;
  /** Color de un contorno que separa la figura del fondo. */
  contorno?: string;
  /** Pinta solo la silueta en este color (bultos a oscuras). */
  silueta?: string;
}

/** Aire alrededor del cuadrado para sombreros, armas y halos, en fracción del tamaño. */
const MARGEN = 0.3;
const MAX_CACHE = 700;
const cache = new Map<string, OffscreenCanvas>();

/** Olvida los dibujos guardados. */
export function limpiaSprites(): void {
  cache.clear();
}

function lienzo(clave: string, px: number, margen: number, pinta: (c: Ctx, k: Kit) => void): OffscreenCanvas {
  let l = cache.get(clave);
  if (l) return l;
  const lado = Math.ceil(px * (1 + 2 * margen));
  l = new OffscreenCanvas(lado, lado);
  const c = l.getContext('2d')!;
  c.translate(px * margen, px * margen);
  c.scale(px / 100, px / 100);
  pinta(c, new Kit(c, px));
  if (cache.size >= MAX_CACHE) for (const v of [...cache.keys()].slice(0, MAX_CACHE / 4)) cache.delete(v);
  cache.set(clave, l);
  return l;
}
function tinta(clave: string, base: OffscreenCanvas, color: string): OffscreenCanvas {
  const k = `${clave}|s${color}`;
  let l = cache.get(k);
  if (l) return l;
  l = new OffscreenCanvas(base.width, base.height);
  const c = l.getContext('2d')!;
  c.drawImage(base, 0, 0);
  c.globalCompositeOperation = 'source-in';
  c.fillStyle = color;
  c.fillRect(0, 0, l.width, l.height);
  cache.set(k, l);
  return l;
}
/** Añade detrás de `base` el borde de la figura que dibuja `figura` (sin sombra ni halos). */
function perfilado(clave: string, base: OffscreenCanvas, px: number, color: string, figura: (c: Ctx, k: Kit) => void): OffscreenCanvas {
  const k = `${clave}|p${color}`;
  const ya = cache.get(k);
  if (ya) return ya;
  const forma = tinta(`${clave}|f`, lienzo(`${clave}|f`, px, MARGEN, figura), color);
  const l = new OffscreenCanvas(base.width, base.height);
  const c = l.getContext('2d')!;
  const r = Math.max(1.5, px * 0.045);
  for (let i = 0; i < 12; i++) c.drawImage(forma, Math.cos((i * Math.PI) / 6) * r, Math.sin((i * Math.PI) / 6) * r);
  c.drawImage(base, 0, 0);
  cache.set(k, l);
  return l;
}
/** Resolución real a la que se verá, contando la escala del contexto. */
function pixeles(ctx: CanvasRenderingContext2D, tam: number): number {
  const m = ctx.getTransform();
  return Math.max(8, Math.min(512, Math.round(tam * Math.hypot(m.a, m.b))));
}

function escalado(k: Kit, e: number, fn: () => void): void {
  k.con((c) => {
    c.translate(50, 90);
    c.scale(e, e);
    c.translate(-50, -90);
    fn();
  });
}

/** Respiración: aplasta desde los pies, o flota si no toca el suelo. */
function estampa(ctx: CanvasRenderingContext2D, l: OffscreenCanvas, tam: number, o: OpcionesSprite, flota: boolean, fase: number): void {
  const t = o.t ?? 0;
  const s = t ? Math.sin(t * 2.4 + fase) : 0;
  const lado = tam * (1 + 2 * MARGEN);
  ctx.save();
  ctx.translate(tam / 2, tam * 0.9 + (flota ? s * tam * 0.022 : 0));
  ctx.scale((o.volteado ? -1 : 1) * (1 - s * 0.008), 1 + (flota ? 0.008 : 0.02) * s);
  ctx.drawImage(l, -tam / 2 - tam * MARGEN, -tam * (0.9 + MARGEN), lado, lado);
  ctx.restore();
}

export function pintaSer(ctx: CanvasRenderingContext2D, a: Aspecto, tam: number, o: OpcionesSprite = {}): void {
  const px = pixeles(ctx, tam);
  const cuerpo = CUERPOS[a.cuerpo];
  const clave = `${a.cuerpo}|${a.tono}|${a.tono2}|${a.detalle?.join() ?? ''}|${o.jefe ? 1 : (a.escala ?? 1)}|${px}|${o.jefe ? 'j' : ''}${o.elite && !o.silueta ? 'e' : ''}${o.silueta ? 'm' : ''}`;
  let l = lienzo(clave, px, MARGEN, (c, k) => {
    const flota = cuerpo.a.flota ?? false;
    if (!o.silueta) {
      if (o.jefe) {
        // Aura de rayos oscuros y sombra ancha: pesa más que nadie en la sala.
        k.brillo(50, 52, 74, a.tono2, 0.42);
        c.save();
        c.globalAlpha = 0.34;
        k.f(puntas(50, 52, 76, 50, 16, -90), '#0a1220');
        c.restore();
      }
      k.f(el(50, 91, (flota ? 24 : 34) * (o.jefe ? 1.3 : 1), flota ? 5 : 7), alfa('#050a14', flota ? 0.32 : 0.5));
      if (o.elite) {
        k.brillo(50, 52, 62, '#ff7a22', 0.55);
        k.t(el(50, 90, 40, 9), '#ff8a2a', 3).t(el(50, 90, 40, 9), '#ffe08a', 1.2);
      }
    }
    // Los jefes llenan el cuadrado y nada más: quien los pinta decide cuánto ocupan.
    escalado(k, o.jefe ? 0.9 : (a.escala ?? 1) * 0.94, () => {
      const d = a.detalle ?? [];
      for (const x of d) if (DETRAS.has(x)) DETALLES[x](k, cuerpo.a, a.tono, a.tono2);
      cuerpo.pinta(k, a.tono, a.tono2);
      for (const x of d) if (!DETRAS.has(x)) DETALLES[x](k, cuerpo.a, a.tono, a.tono2);
      if (o.elite && !o.silueta) {
        const [x, y, w] = cuerpo.a.cab;
        for (const [f, h] of [[-0.55, 13], [0, 19], [0.55, 13]] as const) k.llama(x + f * w * 0.8, y - 5 + Math.abs(f) * 5, h);
      }
    });
  });
  if (o.silueta) l = tinta(clave, l, o.silueta);
  estampa(ctx, l, tam, o, cuerpo.a.flota ?? false, a.cuerpo.length * 1.7 + a.tono.charCodeAt(1));
}

export function pintaClase(ctx: CanvasRenderingContext2D, c0: Clase, tam: number, o: OpcionesSprite & { farol?: 0 | 1 | 2 } = {}): void {
  const px = pixeles(ctx, tam);
  const f = o.farol ?? 1;
  const clave = `clase|${c0}|${o.silueta ? 0 : f}|${px}|${o.silueta ? 'm' : ''}`;
  let l = lienzo(clave, px, MARGEN, (_c, k) => {
    if (!o.silueta) k.f(el(50, 91, 32, 7), alfa('#050a14', 0.5));
    escalado(k, 0.95, () => CLASES_ARTE[c0](k, o.silueta ? 0 : f));
  });
  if (o.silueta) l = tinta(clave, l, o.silueta);
  else if (o.contorno) l = perfilado(clave, l, px, o.contorno, (_c, k) => escalado(k, 0.95, () => CLASES_ARTE[c0](k, 0)));
  estampa(ctx, l, tam, o, false, 0);
}

/** Icono de habilidad (`Habilidad.icono`) u objeto (`Objeto.icono`). */
export function pintaIcono(ctx: CanvasRenderingContext2D, icono: string, tam: number, color: string): void {
  const px = pixeles(ctx, tam);
  const l = lienzo(`icono|${icono}|${color}|${px}`, px, 0, (_c, k) => {
    k.con((c) => {
      c.translate(7, 7);
      c.scale(0.86, 0.86);
      dibujoDe(icono)(k, color);
    });
  });
  ctx.drawImage(l, 0, 0, tam, tam);
}

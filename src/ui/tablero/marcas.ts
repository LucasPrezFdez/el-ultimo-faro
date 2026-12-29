// Avisos sobre el tablero: intenciones, estados, vida y puntería.
// Regla: la información siempre va en forma o número, nunca solo en color.
import { defSer } from '../../datos/catalogo.ts';
import { turnosHasta } from '../../datos/textos.ts';
import type { Juego } from '../../nucleo/motor.ts';
import { distancia, xDe, yDe } from '../../nucleo/rejilla.ts';
import type { Estado, Ser } from '../../nucleo/tipos.ts';
import type { CapaPunteria } from '../lienzo.ts';
import { etiquetasZona, lugarCifra, type Golpe } from './cifras.ts';
import type { Avisos } from './paleta.ts';

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
export const FUENTE = '"Segoe UI", system-ui, sans-serif';

export function texto(ctx: Ctx, s: string, x: number, y: number, tam: number, color: string, borde = '#05070d', alinea: CanvasTextAlign = 'center'): void {
  ctx.font = `800 ${Math.round(tam)}px ${FUENTE}`;
  ctx.textAlign = alinea;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(2.5, tam * 0.28);
  ctx.strokeStyle = borde;
  ctx.strokeText(s, x, y);
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

/** Trama rayada dentro de una casilla. */
function trama(ctx: Ctx, x: number, y: number, c: number, color: string, paso: number): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 1, y + 1, c - 2, c - 2);
  ctx.clip();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, c * 0.07);
  ctx.beginPath();
  for (let k = -c; k < c; k += paso) {
    ctx.moveTo(x + k, y + c);
    ctx.lineTo(x + k + c, y);
  }
  ctx.stroke();
  ctx.restore();
}

/** Casillas fijadas de todos los enemigos legibles: contorno común y trama. */
export function pintaFijadas(ctx: Ctx, j: Juego, c: number, av: Avisos, pulso: number): void {
  const turnos = new Map<number, number>();
  for (const s of j.g.seres) {
    if (s.bando !== 'enemigo' || s.intencion.tipo !== 'habilidad' || j.ve(s) !== 2) continue;
    const h = j.habsDe(s)[s.intencion.hab];
    if (!h || h.modo !== 'fijado' || (h.uso ?? 'atacar') !== 'atacar') continue;
    for (const p of s.intencion.casillas) turnos.set(p, Math.min(turnos.get(p) ?? 9, turnosHasta(j, s)));
  }
  for (const [p, en] of turnos) {
    const x = xDe(p) * c;
    const y = yDe(p) * c;
    ctx.globalAlpha = en > 1 ? 0.3 : 0.42 + pulso * 0.1;
    ctx.fillStyle = av.peligroOsc;
    ctx.fillRect(x, y, c, c);
    ctx.globalAlpha = en > 1 ? 0.55 : 0.85;
    trama(ctx, x, y, c, av.peligro, en > 1 ? c * 0.5 : c * 0.3);
    ctx.globalAlpha = 1;
    // Contorno solo donde acaba la zona.
    ctx.strokeStyle = av.peligro;
    ctx.lineWidth = Math.max(2, c * 0.075);
    if (en > 1) ctx.setLineDash([c * 0.18, c * 0.12]);
    ctx.beginPath();
    if (!turnos.has(p - 21)) (ctx.moveTo(x, y), ctx.lineTo(x + c, y));
    if (!turnos.has(p + 21)) (ctx.moveTo(x, y + c), ctx.lineTo(x + c, y + c));
    if (!turnos.has(p - 1) || xDe(p) === 0) (ctx.moveTo(x, y), ctx.lineTo(x, y + c));
    if (!turnos.has(p + 1)) (ctx.moveTo(x + c, y), ctx.lineTo(x + c, y + c));
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

/** Esfera de reloj: acompaña a los turnos que faltan para que no se lean como daño. */
function reloj(ctx: Ctx, x: number, y: number, r: number, color: string): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.2, r * 0.28);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.moveTo(x, y - r * 0.6);
  ctx.lineTo(x, y);
  ctx.lineTo(x + r * 0.45, y + r * 0.2);
  ctx.stroke();
  ctx.lineCap = 'butt';
}

/** Una cifra por zona, en una placa por encima de los seres: daño y, si tarda, reloj con los turnos. */
export function pintaFijadasNumeros(ctx: Ctx, j: Juego, c: number, av: Avisos, escala = 1): void {
  const suma = new Map<number, Golpe>();
  const ocupadas = new Set<number>([j.jug.p]);
  for (const s of j.g.seres) {
    if (j.ve(s)) ocupadas.add(s.p);
    if (s.bando !== 'enemigo' || s.intencion.tipo !== 'habilidad' || j.ve(s) !== 2) continue;
    const h = j.habsDe(s)[s.intencion.hab];
    if (!h || h.modo !== 'fijado' || (h.uso ?? 'atacar') !== 'atacar') continue;
    const n = j.danoIntencion(s);
    for (const p of s.intencion.casillas) {
      const y = suma.get(p);
      suma.set(p, { n: (y?.n ?? 0) + n, en: Math.min(y?.en ?? 9, turnosHasta(j, s)) });
    }
  }
  for (const e of etiquetasZona(suma, j.jug.p, ocupadas)) {
    const [dx, dy] = e.mia ? lugarCifra(j.jug.p, ocupadas, escala) : [0, 0];
    const t = c * (e.mia ? 0.42 : 0.36) * escala;
    const s = e.n > 0 ? `${e.mia ? '−' : ''}${e.n}` : '!';
    ctx.font = `800 ${Math.round(t)}px ${FUENTE}`;
    const wn = ctx.measureText(s).width;
    const wt = e.en > 1 ? t * 1.45 : 0;
    const w = wn + wt + t * 0.5;
    const al = t * 1.12;
    // Dentro del tablero aunque la casilla esté en el borde.
    const x = Math.max(w / 2, Math.min(21 * c - w / 2, (xDe(e.p) + 0.5 + dx) * c));
    const y = Math.max(al / 2, (yDe(e.p) + 0.5 + dy) * c);
    ctx.fillStyle = av.peligroOsc;
    ctx.strokeStyle = e.mia ? '#ffffff' : av.peligro;
    ctx.lineWidth = Math.max(1.5, c * 0.045);
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - al / 2, w, al, al * 0.28);
    ctx.fill();
    ctx.stroke();
    const x0 = x - w / 2 + t * 0.25;
    texto(ctx, s, x0 + wn / 2, y + t * 0.04, t, '#fff', av.peligroOsc);
    if (e.en > 1) {
      reloj(ctx, x0 + wn + t * 0.5, y, t * 0.3, '#ffe9a8');
      texto(ctx, String(e.en), x0 + wn + t * 1.15, y + t * 0.04, t * 0.8, '#ffe9a8', av.peligroOsc);
    }
  }
}

/** Globo con lo que hará un enemigo, sobre su cabeza. `x`,`y`: esquina de su casilla. */
export function pintaIntencion(ctx: Ctx, j: Juego, s: Ser, x: number, y: number, c: number, av: Avisos, escala = 1): void {
  const it = s.intencion;
  if (it.tipo === 'nada') return;
  if (it.tipo === 'mover') {
    const conducta = defSer(s.def).conducta;
    const cerca = distancia(s.p, j.jug.p) <= 2;
    const huye = j.tiene(s, 'miedo') || (conducta === 'cobarde' && s.vida < s.vidaMax * 0.4) || ((conducta === 'distancia' || conducta === 'apoyo') && cerca);
    const meta = s.visto >= 0 ? s.visto : j.jug.p;
    let a = Math.atan2(yDe(meta) - yDe(s.p), xDe(meta) - xDe(s.p));
    if (huye) a += Math.PI;
    a = Math.round(a / (Math.PI / 2)) * (Math.PI / 2);
    ctx.save();
    ctx.translate(x + c * 0.5 + Math.cos(a) * c * 0.52, y + c * 0.5 + Math.sin(a) * c * 0.52);
    ctx.rotate(a);
    ctx.fillStyle = av.mover;
    ctx.strokeStyle = av.tinta;
    ctx.lineWidth = Math.max(1.5, c * 0.05);
    ctx.beginPath();
    ctx.moveTo(c * 0.13, 0);
    ctx.lineTo(-c * 0.07, -c * 0.13);
    ctx.lineTo(-c * 0.02, 0);
    ctx.lineTo(-c * 0.07, c * 0.13);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
    ctx.restore();
    return;
  }
  const h = j.habsDe(s)[it.hab];
  if (!h) return;
  const uso = h.uso ?? 'atacar';
  const n = uso === 'atacar' ? j.danoIntencion(s) : 0;
  const esDano = uso === 'atacar';
  const color = esDano ? av.peligro : av.bueno;
  // El globo crece desde su pico, sobre la cabeza.
  x += (c - c * escala) / 2;
  y += c * 0.06 * (1 - escala);
  c *= escala;
  const et = esDano ? (n > 0 ? String(n) : '') : '';
  const w = c * (et ? 0.42 + et.length * 0.17 : 0.42);
  const hx = x + c / 2 - w / 2;
  const hy = y - c * 0.3;
  const al = c * 0.36;
  ctx.fillStyle = av.tinta;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, c * 0.045);
  ctx.beginPath();
  ctx.roundRect(hx, hy, w, al, al * 0.3);
  ctx.moveTo(x + c * 0.44, hy + al);
  ctx.lineTo(x + c * 0.5, hy + al + c * 0.09);
  ctx.lineTo(x + c * 0.56, hy + al);
  ctx.fill();
  ctx.stroke();
  const ix = hx + c * 0.21;
  const iy = hy + al / 2;
  const r = c * 0.12;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.5, c * 0.055);
  ctx.beginPath();
  if (!esDano) {
    // Ayuda: cruz. Preparación propia: galón hacia arriba.
    if (uso === 'ayudar') {
      ctx.moveTo(ix - r, iy);
      ctx.lineTo(ix + r, iy);
      ctx.moveTo(ix, iy - r);
      ctx.lineTo(ix, iy + r);
    } else {
      ctx.moveTo(ix - r, iy);
      ctx.lineTo(ix, iy - r * 0.8);
      ctx.lineTo(ix + r, iy);
      ctx.moveTo(ix - r, iy + r * 0.8);
      ctx.lineTo(ix, iy);
      ctx.lineTo(ix + r, iy + r * 0.8);
    }
    ctx.stroke();
  } else if (h.modo === 'fijado') {
    // Diana: cae en casillas.
    ctx.arc(ix, iy, r * 0.8, 0, TAU);
    for (const a of [0, 1, 2, 3]) {
      const q = (a * Math.PI) / 2;
      ctx.moveTo(ix + Math.cos(q) * r * 0.5, iy + Math.sin(q) * r * 0.5);
      ctx.lineTo(ix + Math.cos(q) * r * 1.25, iy + Math.sin(q) * r * 1.25);
    }
    ctx.stroke();
  } else if (h.alcance > 1) {
    // Proyectil: flecha diagonal.
    ctx.moveTo(ix - r, iy + r);
    ctx.lineTo(ix + r, iy - r);
    ctx.moveTo(ix + r * 0.1, iy - r);
    ctx.lineTo(ix + r, iy - r);
    ctx.lineTo(ix + r, iy - r * 0.1);
    ctx.stroke();
  } else {
    // Golpe cercano: espada.
    ctx.moveTo(ix - r, iy + r);
    ctx.lineTo(ix + r, iy - r);
    ctx.moveTo(ix - r * 0.9, iy - r * 0.05);
    ctx.lineTo(ix + r * 0.05, iy + r * 0.9);
    ctx.stroke();
  }
  if (et) texto(ctx, et, hx + c * 0.36, iy + c * 0.01, c * 0.28, '#fff', av.tinta, 'left');
  const en = turnosHasta(j, s);
  if (en > 1) {
    const r2 = c * 0.15;
    ctx.fillStyle = av.tinta;
    ctx.beginPath();
    ctx.roundRect(hx + w - c * 0.04, hy - c * 0.02, c * 0.52, al * 0.95, al * 0.3);
    ctx.fill();
    reloj(ctx, hx + w + c * 0.14, hy + al * 0.46, r2 * 0.72, '#ffe9a8');
    texto(ctx, `${en}`, hx + w + c * 0.36, hy + al * 0.48, c * 0.25, '#ffe9a8', av.tinta);
  }
}

export function pintaVida(ctx: Ctx, x: number, y: number, c: number, vida: number, max: number, escudo: number, aliado: boolean, av: Avisos, ancho = 0.76): void {
  const w = c * ancho;
  const h = Math.max(3, c * (ancho > 1 ? 0.12 : 0.085));
  const bx = x + (c - w) / 2;
  const by = y + c * 0.92;
  ctx.fillStyle = '#05070d';
  ctx.fillRect(bx - 1, by - 1, w + 2, h + 2);
  ctx.fillStyle = aliado ? av.bueno : av.peligro;
  ctx.fillRect(bx, by, w * Math.max(0, Math.min(1, vida / max)), h);
  if (escudo > 0) {
    ctx.fillStyle = '#eaf6ff';
    ctx.fillRect(bx, by - h * 0.65, w * Math.min(1, escudo / max), h * 0.5);
  }
}

const ORDEN: Estado[] = ['aturdido', 'miedo', 'raices', 'quemado', 'veneno', 'sangrado', 'cegado', 'lento', 'marcado', 'fragil', 'debil', 'mojado', 'furia', 'coraza', 'espejo', 'regenera', 'oculto'];
export const COLOR_ESTADO: Record<Estado, string> = {
  quemado: '#ff9440', veneno: '#b4e04f', sangrado: '#ff6b76', mojado: '#6cc8ff', aturdido: '#ffe45e', raices: '#8fce6a', lento: '#a8bccd', cegado: '#d2d2dc', marcado: '#ff8fd0',
  debil: '#c6a5ff', fragil: '#ffc1a0', miedo: '#e6e6ff', furia: '#ff7a52', coraza: '#bcd6ea', regenera: '#7be892', oculto: '#8892c8', velado: '#8892c8', espejo: '#d6fbff',
};

/** Marca de estado: una forma distinta para cada uno. */
export function pintaEstado(ctx: Ctx, e: Estado, x: number, y: number, r: number): void {
  const col = COLOR_ESTADO[e];
  ctx.fillStyle = 'rgba(5,7,13,.9)';
  ctx.beginPath();
  ctx.arc(x, y, r * 1.35, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = col;
  ctx.fillStyle = col;
  ctx.lineWidth = Math.max(1.2, r * 0.32);
  ctx.lineCap = 'round';
  const m = (a: number, b: number) => ctx.moveTo(x + a * r, y + b * r);
  const l = (a: number, b: number) => ctx.lineTo(x + a * r, y + b * r);
  ctx.beginPath();
  switch (e) {
    case 'quemado':
      m(0, -1);
      ctx.quadraticCurveTo(x + r * 1.1, y + r * 0.2, x, y + r);
      ctx.quadraticCurveTo(x - r * 1.1, y + r * 0.2, x, y - r);
      ctx.fill();
      break;
    case 'veneno':
      m(0, -1);
      l(0.8, 0.3);
      ctx.arc(x, y + r * 0.3, r * 0.75, 0, Math.PI);
      ctx.fill();
      ctx.fillStyle = '#0a0d14';
      ctx.fillRect(x - r * 0.4, y, r * 0.3, r * 0.35);
      ctx.fillRect(x + r * 0.1, y, r * 0.3, r * 0.35);
      break;
    case 'sangrado':
      for (const [a, b, k] of [[-0.35, 0.1, 0.55], [0.45, 0.35, 0.42]] as const) {
        m(a, b - k * 1.6);
        ctx.arc(x + a * r, y + b * r, k * r, 0, Math.PI);
        l(a, b - k * 1.6);
      }
      ctx.fill();
      break;
    case 'mojado':
      for (const b of [-0.4, 0.35]) {
        m(-0.9, b);
        ctx.quadraticCurveTo(x - 0.45 * r, y + (b - 0.6) * r, x, y + b * r);
        ctx.quadraticCurveTo(x + 0.45 * r, y + (b + 0.6) * r, x + 0.9 * r, y + b * r);
      }
      ctx.stroke();
      break;
    case 'aturdido':
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * TAU) / 10;
        l(Math.cos(a) * (i % 2 ? 0.45 : 1.05), Math.sin(a) * (i % 2 ? 0.45 : 1.05));
      }
      ctx.fill();
      break;
    case 'raices':
      m(0, -0.9);
      l(0, 0.2);
      l(-0.8, 0.9);
      m(0, 0.2);
      l(0.8, 0.9);
      m(0, 0.2);
      l(0, 0.95);
      ctx.stroke();
      break;
    case 'lento':
      m(-0.7, -0.9);
      l(0.7, -0.9);
      l(-0.7, 0.9);
      l(0.7, 0.9);
      ctx.closePath();
      ctx.fill();
      break;
    case 'cegado':
      ctx.ellipse(x, y, r, r * 0.55, 0, 0, TAU);
      m(-0.8, 0.9);
      l(0.8, -0.9);
      ctx.stroke();
      break;
    case 'marcado':
      ctx.arc(x, y, r * 0.8, 0, TAU);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, r * 0.3, 0, TAU);
      ctx.fill();
      break;
    case 'debil':
    case 'furia': {
      const s = e === 'furia' ? -1 : 1;
      m(0, -0.9 * s * -1);
      l(0.8, 0.1 * s);
      l(0.3, 0.1 * s);
      l(0.3, -0.9 * s);
      l(-0.3, -0.9 * s);
      l(-0.3, 0.1 * s);
      l(-0.8, 0.1 * s);
      ctx.fill();
      break;
    }
    case 'fragil':
    case 'coraza':
      m(-0.8, -0.8);
      l(0.8, -0.8);
      l(0.8, 0.1);
      l(0, 1);
      l(-0.8, 0.1);
      ctx.closePath();
      if (e === 'coraza') ctx.fill();
      else {
        m(0.2, -0.8);
        l(-0.2, -0.1);
        l(0.25, 0.1);
        l(0, 0.9);
        ctx.stroke();
      }
      break;
    case 'miedo':
      m(0, -0.9);
      l(0, 0.25);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y + r * 0.8, r * 0.2, 0, TAU);
      ctx.fill();
      break;
    case 'regenera':
      m(-0.8, 0);
      l(0.8, 0);
      m(0, -0.8);
      l(0, 0.8);
      ctx.stroke();
      break;
    case 'oculto':
    case 'velado':
      ctx.setLineDash([r * 0.5, r * 0.45]);
      ctx.arc(x, y, r * 0.8, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      break;
    case 'espejo':
      m(0, -1);
      l(0.7, 0);
      l(0, 1);
      l(-0.7, 0);
      ctx.closePath();
      ctx.stroke();
      m(-0.2, 0.2);
      l(0.2, -0.3);
      ctx.stroke();
      break;
  }
  ctx.lineCap = 'butt';
}

export function pintaEstados(ctx: Ctx, estados: readonly { e: Estado }[], x: number, y: number, c: number): void {
  const l = ORDEN.filter((e) => estados.some((s) => s.e === e)).slice(0, 4);
  const r = c * 0.095;
  l.forEach((e, i) => pintaEstado(ctx, e, x + c * 0.13, y + c * (0.14 + i * 0.27), r));
}

/** Dormido, de patrulla o recién alertado. */
export function pintaAnimo(ctx: Ctx, s: Ser, x: number, y: number, c: number, t: number, av: Avisos): void {
  const cx = x + c * 0.86;
  const cy = y + c * 0.12;
  if (s.alerta === 0) {
    const d = Math.sin(t * 2 + s.id) * c * 0.03;
    texto(ctx, 'z', cx, cy + d, c * 0.36, '#bcd3ff', av.tinta);
    texto(ctx, 'z', cx + c * 0.14, cy - c * 0.17 + d, c * 0.25, '#bcd3ff', av.tinta);
  } else if (s.alerta === 1) texto(ctx, '?', cx, cy, c * 0.4, '#ffe9a8', av.tinta);
}

export function pintaPunteria(ctx: Ctx, capa: CapaPunteria, c: number, av: Avisos, t: number, escala = 1): void {
  const xy = (p: number) => [xDe(p) * c, yDe(p) * c] as const;
  // Válidas: esquinas, para no tapar el suelo.
  ctx.strokeStyle = av.apunta;
  ctx.lineWidth = Math.max(1.5, c * 0.045);
  ctx.globalAlpha = 0.75;
  ctx.beginPath();
  for (const p of capa.validas) {
    const [x, y] = xy(p);
    const a = c * 0.12;
    const l = c * 0.16;
    for (const [sx, sy] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) {
      const px = x + (sx ? c - a : a);
      const py = y + (sy ? c - a : a);
      ctx.moveTo(px + (sx ? -l : l), py);
      ctx.lineTo(px, py);
      ctx.lineTo(px, py + (sy ? -l : l));
    }
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
  if (capa.camino?.length) {
    capa.camino.forEach((p, i) => {
      const [x, y] = xy(p);
      ctx.fillStyle = av.apunta;
      ctx.strokeStyle = av.tinta;
      ctx.lineWidth = Math.max(1, c * 0.04);
      ctx.beginPath();
      ctx.arc(x + c / 2, y + c / 2, i === capa.camino!.length - 1 ? c * 0.17 : c * 0.09, 0, TAU);
      ctx.stroke();
      ctx.fill();
    });
  }
  const zona = new Set(capa.zona);
  for (const p of zona) {
    const [x, y] = xy(p);
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = av.apunta;
    ctx.fillRect(x, y, c, c);
    // Puntos: no se confunden con las rayas de la amenaza enemiga.
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    for (const [a, b] of [[0.25, 0.25], [0.75, 0.25], [0.5, 0.5], [0.25, 0.75], [0.75, 0.75]] as const) {
      ctx.moveTo(x + c * a + c * 0.04, y + c * b);
      ctx.arc(x + c * a, y + c * b, c * 0.04, 0, TAU);
    }
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = av.apunta;
    ctx.lineWidth = Math.max(2, c * 0.06);
    ctx.beginPath();
    if (!zona.has(p - 21)) (ctx.moveTo(x, y), ctx.lineTo(x + c, y));
    if (!zona.has(p + 21)) (ctx.moveTo(x, y + c), ctx.lineTo(x + c, y + c));
    if (!zona.has(p - 1)) (ctx.moveTo(x, y), ctx.lineTo(x, y + c));
    if (!zona.has(p + 1)) (ctx.moveTo(x + c, y), ctx.lineTo(x + c, y + c));
    ctx.stroke();
  }
  if (capa.cursor >= 0) {
    const [x, y] = xy(capa.cursor);
    const m = -c * 0.04 - Math.sin(t * 5) * c * 0.025;
    for (const [w, col] of [[c * 0.15, av.tinta], [c * 0.075, '#ffffff']] as const) {
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.roundRect(x + m, y + m, c - 2 * m, c - 2 * m, c * 0.12);
      ctx.stroke();
    }
  }
  if (capa.dano)
    for (const [p, n] of capa.dano) {
      const [x, y] = xy(p);
      texto(ctx, String(n), x + c * 0.5, y + c * 0.52, c * 0.5 * escala, '#fff3c4', av.tinta);
    }
}

// Fondo estático de la planta. Se pinta una vez en un lienzo aparte a plena luz;
// la oscuridad se aplica después multiplicando el mapa de luz.
import { esSolido, xDe, yDe } from '../../nucleo/rejilla.ts';
import { CASILLAS, LADO, T, type Nivel } from '../../nucleo/tipos.ts';
import { PALETAS, ruido, type PaletaBioma } from './paleta.ts';

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

export function firmaTerreno(n: Nivel, c: number): string {
  let h = 0;
  for (let p = 0; p < CASILLAS; p++) h = (Math.imul(h, 31) + n.terreno[p]!) | 0;
  return `${n.piso}:${n.salida}:${c}:${h}`;
}

const esMuro = (t: number | undefined) => t === undefined || t === T.muro || t === T.vacio;

export function pintaTerreno(ctx: Ctx, n: Nivel, c: number): void {
  const pal = PALETAS[n.bioma];
  ctx.clearRect(0, 0, LADO * c, LADO * c);
  // 1. Suelo bajo todo lo que no es muro.
  for (let p = 0; p < CASILLAS; p++) {
    const t = n.terreno[p]!;
    if (t === T.vacio) continue;
    const x = xDe(p) * c;
    const y = yDe(p) * c;
    ctx.save();
    ctx.translate(x, y);
    suelo(ctx, n, p, c, pal);
    ctx.restore();
  }
  if (n.bioma === 'galeria') incrustaciones(ctx, n, c, pal);
  // 2. Terrenos especiales.
  for (let p = 0; p < CASILLAS; p++) {
    const t = n.terreno[p]!;
    const x = xDe(p) * c;
    const y = yDe(p) * c;
    if (t === T.agua || t === T.profunda) agua(ctx, n, p, x, y, c, t === T.profunda);
    else if (t === T.sima) sima(ctx, n, p, x, y, c, pal);
    else if (t === T.vapor) rejilla(ctx, x, y, c);
    else if (t === T.coral) coralSuelo(ctx, p, x, y, c);
    else if (t === T.escalera) escalera(ctx, x, y, c, pal);
  }
  // 3. Oclusión: el muro proyecta sombra sobre el suelo.
  for (let p = 0; p < CASILLAS; p++) {
    if (esMuro(n.terreno[p])) continue;
    const x = xDe(p) * c;
    const y = yDe(p) * c;
    const lado = (q: number, x0: number, y0: number, x1: number, y1: number, f: number) => {
      const t = n.terreno[q];
      if (!esMuro(t) && t !== T.columna) return;
      const g = ctx.createLinearGradient(x + x0 * c, y + y0 * c, x + x1 * c, y + y1 * c);
      g.addColorStop(0, `rgba(4,6,14,${f})`);
      g.addColorStop(1, 'rgba(4,6,14,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x, y, c, c);
    };
    lado(p - LADO, 0, 0, 0, 0.55, 0.6);
    lado(p - 1, 0, 0, 0.28, 0, 0.38);
    lado(p + 1, 1, 0, 0.78, 0, 0.26);
    lado(p + LADO, 0, 1, 0, 0.82, 0.22);
  }
  // 4. Muros y cuerpos con volumen, de arriba abajo.
  for (let p = 0; p < CASILLAS; p++) {
    const t = n.terreno[p]!;
    const x = xDe(p) * c;
    const y = yDe(p) * c;
    if (t === T.muro) muro(ctx, n, p, x, y, c, pal);
    else if (t === T.columna) columna(ctx, n, p, x, y, c, pal);
    else if (t === T.cristal) cristal(ctx, n, p, x, y, c);
    else if (t === T.puerta) puerta(ctx, n, p, x, y, c, pal);
  }
}

function suelo(ctx: Ctx, n: Nivel, p: number, c: number, pal: PaletaBioma): void {
  const r = ruido(p, 1);
  ctx.fillStyle = pal.suelo[r < 0.34 ? 0 : r < 0.67 ? 1 : 2]!;
  ctx.fillRect(0, 0, c + 0.5, c + 0.5);
  const l = Math.max(1, c * 0.035);
  ctx.lineWidth = l;
  switch (n.bioma) {
    case 'galeria': {
      // Losas con bisel.
      ctx.fillStyle = 'rgba(255,255,255,.07)';
      ctx.fillRect(l, l, c - 2 * l, l);
      ctx.fillRect(l, l, l, c - 2 * l);
      ctx.fillStyle = pal.junta;
      ctx.fillRect(c - l, 0, l, c);
      ctx.fillRect(0, c - l, c, l);
      if (r > 0.86) {
        ctx.strokeStyle = 'rgba(20,30,35,.4)';
        ctx.beginPath();
        ctx.moveTo(c * ruido(p, 2), 0);
        ctx.lineTo(c * (0.3 + ruido(p, 3) * 0.4), c * 0.5);
        ctx.lineTo(c * ruido(p, 4), c * 0.9);
        ctx.stroke();
      }
      break;
    }
    case 'viviendas': {
      // Tablas corridas; cada fila con su despiece.
      for (let i = 0; i < 3; i++) {
        const y = (i * c) / 3;
        ctx.fillStyle = `rgba(${ruido(p, 10 + i) > 0.5 ? '255,225,180' : '20,8,0'},${0.03 + ruido(p, 20 + i) * 0.08})`;
        ctx.fillRect(0, y, c, c / 3);
        ctx.fillStyle = pal.junta;
        ctx.fillRect(0, y, c + 0.5, l);
        const corte = ruido(p, 30 + i);
        if (corte < 0.45) {
          const cx = corte * 2 * c;
          ctx.fillRect(cx, y, l, c / 3);
          ctx.fillStyle = 'rgba(20,12,6,.6)';
          ctx.fillRect(cx + l * 2.5, y + c * 0.09, l, l);
          ctx.fillRect(cx + l * 2.5, y + c * 0.22, l, l);
        }
      }
      if (r > 0.88) {
        // Papel mojado despegado.
        ctx.fillStyle = 'rgba(214,204,170,.34)';
        ctx.beginPath();
        ctx.moveTo(c * 0.2, c * 0.3);
        ctx.lineTo(c * 0.7, c * 0.18);
        ctx.lineTo(c * 0.85, c * 0.6);
        ctx.lineTo(c * 0.5, c * 0.72);
        ctx.lineTo(c * 0.25, c * 0.8);
        ctx.fill();
        ctx.strokeStyle = 'rgba(120,90,70,.4)';
        ctx.beginPath();
        ctx.moveTo(c * 0.35, c * 0.4);
        ctx.lineTo(c * 0.68, c * 0.33);
        ctx.moveTo(c * 0.37, c * 0.55);
        ctx.lineTo(c * 0.7, c * 0.48);
        ctx.stroke();
      }
      break;
    }
    case 'maquinas': {
      ctx.fillStyle = 'rgba(255,255,255,.06)';
      ctx.fillRect(l, l, c - 2 * l, l);
      ctx.fillStyle = pal.junta;
      ctx.fillRect(c - l, 0, l, c);
      ctx.fillRect(0, c - l, c, l);
      if ((xDe(p) + yDe(p)) % 2) {
        // Chapa estriada.
        ctx.strokeStyle = 'rgba(255,255,255,.08)';
        ctx.lineWidth = l * 1.3;
        ctx.beginPath();
        for (let i = 0; i < 3; i++)
          for (let k = 0; k < 3; k++) {
            const cx = c * (0.24 + i * 0.27);
            const cy = c * (0.24 + k * 0.27);
            const d = c * 0.055 * ((i + k) % 2 ? 1 : -1);
            ctx.moveTo(cx - c * 0.055, cy - d);
            ctx.lineTo(cx + c * 0.055, cy + d);
          }
        ctx.stroke();
      } else {
        for (const [a, b] of [[0.14, 0.14], [0.84, 0.14], [0.14, 0.84], [0.84, 0.84]] as const) {
          ctx.fillStyle = 'rgba(0,0,0,.35)';
          ctx.beginPath();
          ctx.arc(c * a + l * 0.6, c * b + l * 0.6, c * 0.045, 0, TAU);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,.2)';
          ctx.beginPath();
          ctx.arc(c * a, c * b, c * 0.035, 0, TAU);
          ctx.fill();
        }
      }
      if (r > 0.8) {
        ctx.fillStyle = 'rgba(150,75,35,.2)';
        ctx.beginPath();
        ctx.ellipse(c * 0.5, c * 0.55, c * 0.35, c * 0.2, ruido(p, 5) * 3, 0, TAU);
        ctx.fill();
      }
      break;
    }
    case 'coral': {
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = ruido(p, 40 + i) > 0.5 ? 'rgba(255,235,245,.055)' : 'rgba(18,10,30,.13)';
        ctx.beginPath();
        ctx.ellipse(c * ruido(p, 50 + i), c * ruido(p, 60 + i), c * (0.1 + ruido(p, 70 + i) * 0.24), c * (0.07 + ruido(p, 80 + i) * 0.13), ruido(p, 90 + i) * 3, 0, TAU);
        ctx.fill();
      }
      if (r > 0.87) {
        // Concha.
        ctx.fillStyle = '#e6cbb6';
        ctx.beginPath();
        ctx.arc(c * 0.6, c * 0.65, c * 0.11, Math.PI, 0);
        ctx.lineTo(c * 0.6, c * 0.72);
        ctx.fill();
        ctx.strokeStyle = 'rgba(110,60,60,.6)';
        ctx.lineWidth = l * 0.7;
        ctx.beginPath();
        for (const d of [-0.06, 0, 0.06]) {
          ctx.moveTo(c * 0.6, c * 0.71);
          ctx.lineTo(c * (0.6 + d), c * 0.57);
        }
        ctx.stroke();
      }
      break;
    }
    case 'fosa': {
      // Basalto: polígonos irregulares.
      const a = 0.35 + ruido(p, 2) * 0.3;
      const b = 0.35 + ruido(p, 3) * 0.3;
      ctx.fillStyle = `rgba(150,170,230,${0.03 + ruido(p, 4) * 0.06})`;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(c, 0);
      ctx.lineTo(c * a, c * b);
      ctx.fill();
      ctx.strokeStyle = pal.junta;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(c * a, c * b);
      ctx.lineTo(c, 0);
      ctx.moveTo(c * a, c * b);
      ctx.lineTo(c * 0.5, c);
      ctx.moveTo(0, c);
      ctx.lineTo(c, c);
      ctx.stroke();
      if (r > 0.9) {
        ctx.strokeStyle = 'rgba(111,240,220,.45)';
        ctx.beginPath();
        ctx.moveTo(c * 0.5, c);
        ctx.lineTo(c * a, c * b);
        ctx.lineTo(c, c * 0.1);
        ctx.stroke();
      }
      break;
    }
  }
}

/** Círculos y radios de latón que recorren el suelo de la Galería. */
function incrustaciones(ctx: Ctx, n: Nivel, c: number, pal: PaletaBioma): void {
  ctx.save();
  ctx.beginPath();
  for (let p = 0; p < CASILLAS; p++) if (!esSolido(n.terreno[p]!)) ctx.rect(xDe(p) * c, yDe(p) * c, c + 0.5, c + 0.5);
  ctx.clip();
  const m = (LADO * c) / 2;
  for (const [w, col] of [[c * 0.1, 'rgba(40,25,8,.45)'], [c * 0.05, pal.acento]] as const) {
    ctx.lineWidth = w;
    ctx.strokeStyle = col;
    ctx.globalAlpha = col === pal.acento ? 0.55 : 1;
    ctx.beginPath();
    for (const r of [1.5, 8.6]) {
      ctx.moveTo(m + r * c, m);
      ctx.arc(m, m, r * c, 0, TAU);
    }
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8 + TAU / 16;
      ctx.moveTo(m + Math.cos(a) * 1.5 * c, m + Math.sin(a) * 1.5 * c);
      ctx.lineTo(m + Math.cos(a) * 8.6 * c, m + Math.sin(a) * 8.6 * c);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** Redondea solo las esquinas que dan a un terreno distinto. */
function mancha(ctx: Ctx, n: Nivel, p: number, x: number, y: number, c: number, igual: (t: number) => boolean, r: number): void {
  const v = (q: number) => q >= 0 && q < CASILLAS && igual(n.terreno[q]!);
  const [N, E, S, O] = [v(p - LADO), v(p + 1), v(p + LADO), v(p - 1)];
  const e = 0.5;
  ctx.beginPath();
  ctx.roundRect(x - (O ? e : -c * 0.04), y - (N ? e : -c * 0.04), c + (O ? e : -c * 0.04) + (E ? e : -c * 0.04), c + (N ? e : -c * 0.04) + (S ? e : -c * 0.04), [N || O ? 0 : r, N || E ? 0 : r, S || E ? 0 : r, S || O ? 0 : r]);
}

function agua(ctx: Ctx, n: Nivel, p: number, x: number, y: number, c: number, honda: boolean): void {
  const es = (t: number) => t === T.agua || t === T.profunda || esSolido(t);
  mancha(ctx, n, p, x, y, c, es, c * 0.4);
  ctx.fillStyle = honda ? '#0d3f63' : 'rgba(46,128,148,.8)';
  ctx.fill();
  if (honda) {
    ctx.fillStyle = 'rgba(4,16,40,.35)';
    ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(190,240,240,.18)';
    ctx.lineWidth = Math.max(1, c * 0.03);
    const N = n.terreno[p - LADO]!;
    if (!es(N)) {
      ctx.beginPath();
      ctx.moveTo(x + c * 0.2, y + c * 0.07);
      ctx.lineTo(x + c * 0.8, y + c * 0.07);
      ctx.stroke();
    }
  }
}

function sima(ctx: Ctx, n: Nivel, p: number, x: number, y: number, c: number, pal: PaletaBioma): void {
  const es = (t: number) => t === T.sima || t === T.vacio;
  mancha(ctx, n, p, x, y, c, es, c * 0.3);
  ctx.fillStyle = '#04060d';
  ctx.fill();
  // Pared que cae, si arriba hay suelo.
  if (!es(n.terreno[p - LADO]!)) {
    const g = ctx.createLinearGradient(0, y, 0, y + c * 0.62);
    g.addColorStop(0, pal.techoLuz);
    g.addColorStop(0.08, '#39415f');
    g.addColorStop(1, 'rgba(4,6,13,0)');
    ctx.fillStyle = g;
    ctx.save();
    ctx.clip();
    ctx.fillRect(x, y, c + 1, c * 0.62);
    ctx.strokeStyle = 'rgba(4,6,13,.55)';
    ctx.lineWidth = Math.max(1, c * 0.04);
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const cx = x + c * (0.12 + i * 0.25 + ruido(p, i) * 0.08);
      ctx.moveTo(cx, y + c * 0.06);
      ctx.lineTo(cx, y + c * (0.3 + ruido(p, 9 + i) * 0.3));
    }
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = 'rgba(111,240,220,.3)';
  if (ruido(p, 3) > 0.6) ctx.fillRect(x + c * ruido(p, 4), y + c * (0.5 + ruido(p, 5) * 0.45), Math.max(1, c * 0.04), Math.max(1, c * 0.04));
}

function rejilla(ctx: Ctx, x: number, y: number, c: number): void {
  ctx.fillStyle = '#23272c';
  ctx.beginPath();
  ctx.roundRect(x + c * 0.08, y + c * 0.08, c * 0.84, c * 0.84, c * 0.08);
  ctx.fill();
  ctx.fillStyle = '#0b0c0f';
  ctx.fillRect(x + c * 0.16, y + c * 0.16, c * 0.68, c * 0.68);
  ctx.fillStyle = '#7f868e';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(x + c * 0.16, y + c * (0.2 + i * 0.17), c * 0.68, c * 0.075);
  }
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  for (let i = 0; i < 4; i++) ctx.fillRect(x + c * 0.16, y + c * (0.2 + i * 0.17), c * 0.68, c * 0.02);
}

function coralSuelo(ctx: Ctx, p: number, x: number, y: number, c: number): void {
  // Ramas puntiagudas: se leen como peligro por la forma.
  const cols = ['#ff7f6e', '#ff9d7a', '#f0639a'];
  ctx.fillStyle = 'rgba(30,8,20,.4)';
  ctx.beginPath();
  ctx.ellipse(x + c * 0.5, y + c * 0.8, c * 0.42, c * 0.14, 0, 0, TAU);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    const bx = x + c * (0.2 + i * 0.15);
    const al = c * (0.35 + ruido(p, i) * 0.35);
    const inc = (ruido(p, 10 + i) - 0.5) * c * 0.3;
    const by = y + c * (0.78 + (i % 2) * 0.08);
    ctx.fillStyle = cols[(i + Math.floor(ruido(p, 20) * 3)) % 3]!;
    ctx.beginPath();
    ctx.moveTo(bx - c * 0.07, by);
    ctx.lineTo(bx + inc, by - al);
    ctx.lineTo(bx + c * 0.07, by);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,240,220,.75)';
    ctx.beginPath();
    ctx.moveTo(bx + inc * 0.75 - c * 0.02, by - al * 0.75);
    ctx.lineTo(bx + inc, by - al);
    ctx.lineTo(bx + inc * 0.75 + c * 0.025, by - al * 0.75);
    ctx.fill();
  }
}

function escalera(ctx: Ctx, x: number, y: number, c: number, pal: PaletaBioma): void {
  const m = c / 2;
  ctx.fillStyle = '#05070c';
  ctx.beginPath();
  ctx.arc(x + m, y + m, c * 0.47, 0, TAU);
  ctx.fill();
  // Caracol: cuñas cada vez más oscuras.
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + (i * TAU) / 10;
    ctx.fillStyle = `rgba(${230 - i * 21},${214 - i * 20},${180 - i * 15},1)`;
    ctx.beginPath();
    ctx.moveTo(x + m, y + m);
    ctx.arc(x + m, y + m, c * (0.44 - i * 0.012), a, a + (TAU / 10) * 0.86);
    ctx.fill();
  }
  ctx.fillStyle = pal.acento;
  ctx.beginPath();
  ctx.arc(x + m, y + m, c * 0.09, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = pal.acento;
  ctx.lineWidth = Math.max(1.5, c * 0.06);
  ctx.beginPath();
  ctx.arc(x + m, y + m, c * 0.46, 0, TAU);
  ctx.stroke();
}

function muro(ctx: Ctx, n: Nivel, p: number, x: number, y: number, c: number, pal: PaletaBioma): void {
  const abajo = n.terreno[p + LADO];
  const cara = !esMuro(abajo);
  const h = cara ? c * 0.42 : 0;
  // Cara superior
  ctx.fillStyle = pal.techo;
  ctx.fillRect(x, y, c + 0.5, c - h + 0.5);
  ctx.fillStyle = `rgba(0,0,0,${0.05 + ruido(p, 1) * 0.16})`;
  ctx.fillRect(x, y, c + 0.5, c - h + 0.5);
  const l = Math.max(1, c * 0.045);
  if (n.bioma === 'coral' || n.bioma === 'fosa') {
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.14)';
      ctx.beginPath();
      ctx.ellipse(x + c * ruido(p, i), y + (c - h) * ruido(p, i + 5), c * 0.2, c * 0.12, ruido(p, i + 9) * 3, 0, TAU);
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, c, c - h);
      ctx.clip();
      ctx.beginPath();
      ctx.ellipse(x + c * ruido(p, i), y + (c - h) * ruido(p, i + 5), c * 0.2, c * 0.12, ruido(p, i + 9) * 3, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  } else {
    ctx.fillStyle = 'rgba(0,0,0,.18)';
    ctx.fillRect(x, y + c * 0.48, c, h ? 0 : l);
    ctx.fillRect(x + (yDe(p) % 2 ? c * 0.5 : 0), y, l, c - h);
  }
  // Cantos iluminados donde el muro termina.
  ctx.fillStyle = pal.techoLuz;
  ctx.globalAlpha = 0.75;
  if (!esMuro(n.terreno[p - LADO])) ctx.fillRect(x, y, c, l * 0.8);
  if (!esMuro(n.terreno[p - 1])) ctx.fillRect(x, y, l * 0.8, c - h);
  if (!esMuro(n.terreno[p + 1])) ctx.fillRect(x + c - l * 0.8, y, l * 0.8, c - h);
  ctx.globalAlpha = 1;
  if (!cara) return;
  // Cara frontal
  const yf = y + c - h;
  const g = ctx.createLinearGradient(0, yf, 0, y + c);
  g.addColorStop(0, pal.frente);
  g.addColorStop(1, pal.frenteOsc);
  ctx.fillStyle = g;
  ctx.fillRect(x, yf, c + 0.5, h);
  ctx.fillStyle = pal.techoLuz;
  ctx.fillRect(x, yf - l * 0.4, c + 0.5, l);
  switch (n.bioma) {
    case 'galeria':
      ctx.fillStyle = pal.acento;
      ctx.globalAlpha = 0.5;
      ctx.fillRect(x, y + c - l * 1.4, c + 0.5, l * 0.7);
      for (const k of [0.22, 0.72]) ctx.fillRect(x + c * k, yf + l * 1.6, l, h - l * 4);
      ctx.globalAlpha = 1;
      break;
    case 'viviendas':
      // Papel a rayas y rodapié.
      ctx.fillStyle = 'rgba(70,110,100,.45)';
      for (let i = 0; i < 4; i++) ctx.fillRect(x + c * (0.06 + i * 0.25), yf + l, c * 0.1, h - l * 2);
      ctx.fillStyle = '#4a3425';
      ctx.fillRect(x, y + c - l * 1.8, c + 0.5, l * 1.8);
      if (ruido(p, 6) > 0.7) {
        ctx.fillStyle = 'rgba(30,45,40,.5)';
        ctx.fillRect(x + c * 0.3, yf + l, c * 0.25, h * 0.7);
      }
      break;
    case 'maquinas':
      ctx.fillStyle = pal.techoLuz;
      for (const k of [0.15, 0.5, 0.85]) {
        ctx.beginPath();
        ctx.arc(x + c * k, yf + h * 0.42, c * 0.04, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(0,0,0,.35)';
      ctx.fillRect(x, yf + h * 0.68, c + 0.5, l);
      if (ruido(p, 6) > 0.72) {
        ctx.fillStyle = 'rgba(224,138,69,.7)';
        ctx.fillRect(x + c * 0.3, yf + h * 0.12, c * 0.4, h * 0.14);
      }
      break;
    case 'coral':
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i % 2 ? pal.acento : '#d75f86';
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.arc(x + c * (0.1 + i * 0.27), yf + h * (0.35 + ruido(p, 30 + i) * 0.4), c * (0.04 + ruido(p, 40 + i) * 0.05), 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      break;
    case 'fosa':
      ctx.strokeStyle = 'rgba(117,131,181,.35)';
      ctx.lineWidth = l * 0.7;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const cx = x + c * (0.12 + i * 0.25);
        ctx.moveTo(cx, yf + l);
        ctx.lineTo(cx, y + c);
      }
      ctx.stroke();
      break;
  }
}

function sombraPie(ctx: Ctx, x: number, y: number, c: number, r: number): void {
  ctx.fillStyle = 'rgba(3,5,12,.45)';
  ctx.beginPath();
  ctx.ellipse(x + c * 0.54, y + c * 0.82, c * r, c * r * 0.42, 0, 0, TAU);
  ctx.fill();
}

function columna(ctx: Ctx, n: Nivel, p: number, x: number, y: number, c: number, pal: PaletaBioma): void {
  sombraPie(ctx, x, y, c, 0.42);
  const g = ctx.createLinearGradient(x + c * 0.16, 0, x + c * 0.84, 0);
  g.addColorStop(0, pal.frenteOsc);
  g.addColorStop(0.35, pal.techoLuz);
  g.addColorStop(0.6, pal.techo);
  g.addColorStop(1, pal.frenteOsc);
  ctx.fillStyle = g;
  if (n.bioma === 'fosa' || n.bioma === 'coral') {
    // Peñasco
    ctx.beginPath();
    ctx.moveTo(x + c * 0.14, y + c * 0.86);
    ctx.lineTo(x + c * (0.2 + ruido(p, 1) * 0.08), y + c * 0.4);
    ctx.lineTo(x + c * (0.42 + ruido(p, 2) * 0.12), y + c * 0.03);
    ctx.lineTo(x + c * (0.7 + ruido(p, 3) * 0.08), y + c * 0.3);
    ctx.lineTo(x + c * 0.88, y + c * 0.86);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.35)';
    ctx.lineWidth = Math.max(1, c * 0.04);
    ctx.beginPath();
    ctx.moveTo(x + c * 0.5, y + c * 0.12);
    ctx.lineTo(x + c * 0.44, y + c * 0.5);
    ctx.lineTo(x + c * 0.56, y + c * 0.84);
    ctx.stroke();
    return;
  }
  ctx.beginPath();
  ctx.rect(x + c * 0.2, y + c * 0.12, c * 0.6, c * 0.66);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + c * 0.5, y + c * 0.8, c * 0.38, c * 0.12, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = pal.techo;
  ctx.beginPath();
  ctx.ellipse(x + c * 0.5, y + c * 0.16, c * 0.38, c * 0.14, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = pal.techoLuz;
  ctx.lineWidth = Math.max(1, c * 0.045);
  ctx.stroke();
}

function cristal(ctx: Ctx, n: Nivel, p: number, x: number, y: number, c: number): void {
  // Vidriera emplomada: se nota que deja pasar la vista.
  const g = ctx.createLinearGradient(x, y, x + c, y + c);
  g.addColorStop(0, 'rgba(190,245,240,.62)');
  g.addColorStop(0.5, 'rgba(110,190,205,.34)');
  g.addColorStop(1, 'rgba(180,235,245,.55)');
  ctx.fillStyle = g;
  ctx.fillRect(x + c * 0.05, y + c * 0.05, c * 0.9, c * 0.9);
  ctx.strokeStyle = '#d3ad62';
  ctx.lineWidth = Math.max(1.2, c * 0.06);
  ctx.strokeRect(x + c * 0.06, y + c * 0.06, c * 0.88, c * 0.88);
  ctx.lineWidth = Math.max(1, c * 0.03);
  ctx.beginPath();
  ctx.moveTo(x + c * 0.5, y + c * 0.06);
  ctx.lineTo(x + c * 0.94, y + c * 0.5);
  ctx.lineTo(x + c * 0.5, y + c * 0.94);
  ctx.lineTo(x + c * 0.06, y + c * 0.5);
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.75)';
  ctx.beginPath();
  ctx.moveTo(x + c * 0.2, y + c * 0.36);
  ctx.lineTo(x + c * 0.36, y + c * 0.2);
  if (ruido(p + n.piso, 2) > 0.5) {
    ctx.moveTo(x + c * 0.6, y + c * 0.8);
    ctx.lineTo(x + c * 0.8, y + c * 0.6);
  }
  ctx.stroke();
}

function puerta(ctx: Ctx, n: Nivel, p: number, x: number, y: number, c: number, pal: PaletaBioma): void {
  const horizontal = esMuro(n.terreno[p - 1]) || esMuro(n.terreno[p + 1]);
  ctx.fillStyle = '#2a1a10';
  if (horizontal) {
    ctx.fillRect(x, y, c, c * 0.92);
    ctx.fillStyle = '#9a6236';
    ctx.fillRect(x + c * 0.09, y + c * 0.06, c * 0.82, c * 0.82);
    ctx.fillStyle = 'rgba(40,18,6,.55)';
    for (const k of [0.29, 0.5, 0.7]) ctx.fillRect(x + c * k, y + c * 0.06, Math.max(1, c * 0.03), c * 0.82);
    ctx.fillStyle = '#5a5f63';
    ctx.fillRect(x + c * 0.09, y + c * 0.2, c * 0.82, c * 0.08);
    ctx.fillRect(x + c * 0.09, y + c * 0.66, c * 0.82, c * 0.08);
    ctx.fillStyle = pal.acento;
    ctx.beginPath();
    ctx.arc(x + c * 0.78, y + c * 0.48, c * 0.07, 0, TAU);
    ctx.fill();
  } else {
    // De canto: hoja vertical estrecha con jambas.
    ctx.fillRect(x + c * 0.3, y, c * 0.4, c);
    ctx.fillStyle = '#9a6236';
    ctx.fillRect(x + c * 0.36, y + c * 0.1, c * 0.28, c * 0.8);
    ctx.fillStyle = '#5a5f63';
    ctx.fillRect(x + c * 0.36, y + c * 0.22, c * 0.28, c * 0.07);
    ctx.fillRect(x + c * 0.36, y + c * 0.7, c * 0.28, c * 0.07);
    ctx.fillStyle = pal.acento;
    ctx.beginPath();
    ctx.arc(x + c * 0.5, y + c * 0.5, c * 0.065, 0, TAU);
    ctx.fill();
  }
}

/** Muralla circular de la torre y mar exterior, por encima de los muros. */
export function pintaExterior(ctx: Ctx, n: Nivel, c: number, margen: number, tam: number): void {
  const pal = PALETAS[n.bioma];
  const m = margen + (LADO * c) / 2;
  const R = 10.62 * c;
  const g = ctx.createRadialGradient(m, m, R, m, m, tam * 0.75);
  g.addColorStop(0, pal.mar[0]);
  g.addColorStop(1, pal.mar[1]);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.rect(0, 0, tam, tam);
  ctx.arc(m, m, R - 1, 0, TAU, true);
  ctx.fill('evenodd');
  // Anillo de sillería.
  const w = c * 0.46;
  ctx.lineWidth = w;
  ctx.strokeStyle = pal.anillo[0];
  ctx.beginPath();
  ctx.arc(m, m, R - w / 2, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,.4)';
  ctx.lineWidth = Math.max(1, c * 0.04);
  ctx.beginPath();
  for (let i = 0; i < 64; i++) {
    const a = (i * TAU) / 64;
    ctx.moveTo(m + Math.cos(a) * (R - w), m + Math.sin(a) * (R - w));
    ctx.lineTo(m + Math.cos(a) * R, m + Math.sin(a) * R);
  }
  ctx.stroke();
  ctx.strokeStyle = pal.anillo[1];
  ctx.lineWidth = Math.max(1, c * 0.06);
  ctx.beginPath();
  ctx.arc(m, m, R, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,.55)';
  ctx.beginPath();
  ctx.arc(m, m, R - w, 0, TAU);
  ctx.stroke();
}

// Elementos fijos, objetos del suelo y superficies.
import { objeto } from '../../datos/catalogo.ts';
import { S, type EnSuelo, type Rasgo } from '../../nucleo/tipos.ts';
import { pintaIcono } from '../sprites/indice.ts';
import { COLOR_RAREZA, ruido } from './paleta.ts';

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

export function pintaRasgo(ctx: Ctx, r: Rasgo, c: number, t: number): void {
  const e = (x: number) => x * c;
  ctx.save();
  ctx.fillStyle = 'rgba(3,5,12,.45)';
  ctx.beginPath();
  ctx.ellipse(e(0.52), e(0.86), e(0.4), e(0.12), 0, 0, TAU);
  ctx.fill();
  if (r.usado && r.tipo !== 'fanal' && r.tipo !== 'cofre') ctx.globalAlpha = 0.45;
  switch (r.tipo) {
    case 'cofre': {
      const ab = r.usado;
      if (r.abisal) {
        cofreAbisal(ctx, c, t, ab);
        break;
      }
      ctx.fillStyle = '#3a2212';
      ctx.fillRect(e(0.12), e(0.4), e(0.76), e(0.46));
      ctx.fillStyle = ab ? '#70451f' : '#a5672d';
      ctx.fillRect(e(0.15), e(0.5), e(0.7), e(0.33));
      if (ab) {
        ctx.fillStyle = '#120a06';
        ctx.fillRect(e(0.17), e(0.38), e(0.66), e(0.16));
        ctx.fillStyle = '#5c3819';
        ctx.fillRect(e(0.14), e(0.18), e(0.72), e(0.14));
      } else {
        ctx.fillStyle = '#c07b38';
        ctx.beginPath();
        ctx.moveTo(e(0.12), e(0.48));
        ctx.lineTo(e(0.12), e(0.36));
        ctx.quadraticCurveTo(e(0.14), e(0.2), e(0.3), e(0.2));
        ctx.lineTo(e(0.7), e(0.2));
        ctx.quadraticCurveTo(e(0.86), e(0.2), e(0.88), e(0.36));
        ctx.lineTo(e(0.88), e(0.48));
        ctx.fill();
      }
      ctx.fillStyle = ab ? '#8a7340' : '#f0c75e';
      for (const k of [0.2, 0.72]) ctx.fillRect(e(k), e(ab ? 0.5 : 0.21), e(0.08), e(ab ? 0.33 : 0.62));
      if (!ab) {
        ctx.fillRect(e(0.42), e(0.42), e(0.16), e(0.2));
        ctx.fillStyle = '#3a2212';
        ctx.fillRect(e(0.48), e(0.48), e(0.045), e(0.09));
      }
      break;
    }
    case 'fanal': {
      ctx.strokeStyle = '#2a2622';
      ctx.fillStyle = '#5b5248';
      ctx.fillRect(e(0.44), e(0.55), e(0.12), e(0.28));
      ctx.fillRect(e(0.28), e(0.8), e(0.44), e(0.07));
      ctx.fillStyle = r.usado ? '#ffe7a3' : '#26333d';
      ctx.fillRect(e(0.3), e(0.2), e(0.4), e(0.36));
      if (r.usado) {
        const f = 1 + Math.sin(t * 9) * 0.08;
        ctx.fillStyle = '#ff9d32';
        ctx.beginPath();
        ctx.moveTo(e(0.5), e(0.38 - 0.16 * f));
        ctx.quadraticCurveTo(e(0.64), e(0.42), e(0.5), e(0.54));
        ctx.quadraticCurveTo(e(0.36), e(0.42), e(0.5), e(0.38 - 0.16 * f));
        ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(200,225,235,.6)';
        ctx.lineWidth = Math.max(1, e(0.03));
        ctx.beginPath();
        ctx.moveTo(e(0.36), e(0.42));
        ctx.lineTo(e(0.46), e(0.28));
        ctx.stroke();
      }
      ctx.strokeStyle = r.usado ? '#e0b45c' : '#9a8a68';
      ctx.lineWidth = Math.max(1.5, e(0.055));
      ctx.strokeRect(e(0.3), e(0.2), e(0.4), e(0.36));
      ctx.beginPath();
      ctx.moveTo(e(0.24), e(0.2));
      ctx.lineTo(e(0.5), e(0.04));
      ctx.lineTo(e(0.76), e(0.2));
      ctx.closePath();
      ctx.fillStyle = r.usado ? '#c08a3a' : '#6e6350';
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'mercader': {
      // Puesto con toldo a rayas y balanza.
      ctx.fillStyle = '#6b4527';
      ctx.fillRect(e(0.08), e(0.6), e(0.84), e(0.26));
      ctx.fillStyle = '#8f5f36';
      ctx.fillRect(e(0.05), e(0.54), e(0.9), e(0.09));
      ctx.fillStyle = '#4a2f1b';
      ctx.fillRect(e(0.1), e(0.2), e(0.05), e(0.36));
      ctx.fillRect(e(0.85), e(0.2), e(0.05), e(0.36));
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = i % 2 ? '#f4e6c8' : '#c8433c';
        ctx.beginPath();
        ctx.moveTo(e(0.04 + i * 0.153), e(0.08));
        ctx.lineTo(e(0.04 + (i + 1) * 0.153), e(0.08));
        ctx.lineTo(e(0.04 + (i + 1) * 0.153), e(0.25));
        ctx.arc(e(0.04 + (i + 0.5) * 0.153), e(0.25), e(0.0765), 0, Math.PI);
        ctx.fill();
      }
      ctx.fillStyle = '#ffd45e';
      for (const [a, b] of [[0.3, 0.5], [0.4, 0.5], [0.35, 0.44]] as const) {
        ctx.beginPath();
        ctx.arc(e(a), e(b), e(0.055), 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = '#6fd0d6';
      ctx.fillRect(e(0.6), e(0.42), e(0.09), e(0.13));
      ctx.fillStyle = '#d87bd0';
      ctx.fillRect(e(0.73), e(0.45), e(0.08), e(0.1));
      break;
    }
    case 'altar': {
      ctx.fillStyle = '#4b4a63';
      ctx.fillRect(e(0.2), e(0.56), e(0.6), e(0.3));
      ctx.fillStyle = '#6d6b8c';
      ctx.fillRect(e(0.1), e(0.46), e(0.8), e(0.13));
      const f = 0.75 + Math.sin(t * 2.2) * 0.25;
      if (!r.usado) {
        ctx.shadowColor = '#c07bff';
        ctx.shadowBlur = e(0.25) * f;
      }
      ctx.fillStyle = r.usado ? '#4d4a5c' : '#c07bff';
      ctx.beginPath();
      ctx.moveTo(e(0.5), e(0.04));
      ctx.lineTo(e(0.63), e(0.24));
      ctx.lineTo(e(0.5), e(0.44));
      ctx.lineTo(e(0.37), e(0.24));
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = r.usado ? '#2c2a38' : '#f3e4ff';
      ctx.beginPath();
      ctx.ellipse(e(0.5), e(0.24), e(0.03), e(0.09), 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = r.usado ? '#5b5873' : '#c07bff';
      ctx.lineWidth = Math.max(1, e(0.035));
      ctx.beginPath();
      ctx.arc(e(0.5), e(0.71), e(0.08), 0, TAU);
      ctx.moveTo(e(0.34), e(0.71));
      ctx.lineTo(e(0.66), e(0.71));
      ctx.stroke();
      break;
    }
    case 'forja': {
      // Yunque ante un horno.
      ctx.fillStyle = '#5a4038';
      ctx.beginPath();
      ctx.roundRect(e(0.1), e(0.06), e(0.8), e(0.62), [e(0.3), e(0.3), 0, 0]);
      ctx.fill();
      ctx.fillStyle = r.usado ? '#1a1413' : '#ff8a2b';
      ctx.beginPath();
      ctx.arc(e(0.5), e(0.44), e(0.22), Math.PI, 0);
      ctx.lineTo(e(0.72), e(0.56));
      ctx.lineTo(e(0.28), e(0.56));
      ctx.fill();
      if (!r.usado) {
        ctx.fillStyle = '#ffe07a';
        ctx.beginPath();
        ctx.arc(e(0.5), e(0.5), e(0.12 + Math.sin(t * 7) * 0.015), Math.PI, 0);
        ctx.fill();
      }
      ctx.fillStyle = '#c3cbd2';
      ctx.beginPath();
      ctx.moveTo(e(0.14), e(0.58));
      ctx.lineTo(e(0.86), e(0.58));
      ctx.lineTo(e(0.86), e(0.66));
      ctx.lineTo(e(0.62), e(0.7));
      ctx.lineTo(e(0.7), e(0.88));
      ctx.lineTo(e(0.3), e(0.88));
      ctx.lineTo(e(0.38), e(0.7));
      ctx.lineTo(e(0.14), e(0.62));
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,.25)';
      ctx.fillRect(e(0.38), e(0.7), e(0.24), e(0.05));
      break;
    }
    case 'santuario': {
      // Dos cuencos bajo un arco: agua y aceite.
      ctx.strokeStyle = '#d8d2bd';
      ctx.lineWidth = Math.max(2, e(0.1));
      ctx.beginPath();
      ctx.moveTo(e(0.14), e(0.84));
      ctx.lineTo(e(0.14), e(0.42));
      ctx.arc(e(0.5), e(0.42), e(0.36), Math.PI, 0);
      ctx.lineTo(e(0.86), e(0.84));
      ctx.stroke();
      ctx.fillStyle = '#a59f8c';
      ctx.fillRect(e(0.06), e(0.8), e(0.88), e(0.08));
      for (const [x, col] of [[0.34, '#5cc8ff'], [0.66, '#ffc34d']] as const) {
        ctx.fillStyle = '#efe9d6';
        ctx.beginPath();
        ctx.arc(e(x), e(0.62), e(0.13), 0, Math.PI);
        ctx.fill();
        ctx.fillRect(e(x - 0.03), e(0.7), e(0.06), e(0.1));
        ctx.fillStyle = r.usado ? '#4b4a46' : col;
        ctx.beginPath();
        ctx.ellipse(e(x), e(0.62), e(0.12), e(0.045), 0, 0, TAU);
        ctx.fill();
      }
      break;
    }
  }
  ctx.restore();
}

/** Concha negra con espinas y un ojo por cerradura: se distingue por la forma, no solo por el color. */
function cofreAbisal(ctx: Ctx, c: number, t: number, abierto: boolean): void {
  const e = (x: number) => x * c;
  if (!abierto) {
    const g = ctx.createRadialGradient(e(0.5), e(0.52), e(0.1), e(0.5), e(0.52), e(0.62));
    g.addColorStop(0, `rgba(126,240,214,${0.42 + Math.sin(t * 2) * 0.1})`);
    g.addColorStop(1, 'rgba(126,240,214,0)');
    ctx.fillStyle = g;
    ctx.fillRect(e(-0.1), e(-0.1), e(1.2), e(1.2));
  }
  ctx.lineWidth = Math.max(1.5, e(0.045));
  ctx.lineJoin = 'round';
  ctx.strokeStyle = abierto ? '#4f7f7a' : '#7ef0d6';
  ctx.fillStyle = abierto ? '#1b1830' : '#2a2150';
  ctx.beginPath();
  ctx.moveTo(e(0.1), e(0.84));
  // Cinco espinas; abierto, solo queda la valva de abajo.
  const alto = abierto ? 0.56 : 0.12;
  for (const [x, y] of [[0.06, 0.5], [0.2, 0.52], [0.24, 0.22], [0.38, 0.32], [0.5, 0], [0.62, 0.32], [0.76, 0.22], [0.8, 0.52], [0.94, 0.5]] as const) ctx.lineTo(e(x), e(abierto ? Math.max(alto, y + 0.1) : alto + y * 0.8));
  ctx.lineTo(e(0.9), e(0.84));
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (abierto) return;
  ctx.fillStyle = '#e9fff8';
  ctx.beginPath();
  ctx.moveTo(e(0.27), e(0.6));
  ctx.quadraticCurveTo(e(0.5), e(0.38), e(0.73), e(0.6));
  ctx.quadraticCurveTo(e(0.5), e(0.8), e(0.27), e(0.6));
  ctx.fill();
  ctx.fillStyle = '#140d2b';
  ctx.beginPath();
  ctx.ellipse(e(0.5), e(0.595), e(0.05), e(0.095), 0, 0, TAU);
  ctx.fill();
}
/** Hoja suelta con la esquina doblada, en una casilla de lado `c`. */
export function pintaPagina(ctx: Ctx, c: number): void {
  const e = (x: number) => x * c;
  ctx.save();
  ctx.translate(e(0.5), e(0.5));
  ctx.rotate(-0.17);
  ctx.translate(e(-0.5), e(-0.5));
  ctx.beginPath();
  ctx.moveTo(e(0.27), e(0.17));
  ctx.lineTo(e(0.6), e(0.17));
  ctx.lineTo(e(0.75), e(0.32));
  ctx.lineTo(e(0.75), e(0.82));
  ctx.lineTo(e(0.27), e(0.82));
  ctx.closePath();
  ctx.fillStyle = '#f2e2b8';
  ctx.fill();
  ctx.strokeStyle = '#3f2c12';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(1, e(0.04));
  ctx.stroke();
  ctx.fillStyle = '#c3a468';
  ctx.beginPath();
  ctx.moveTo(e(0.6), e(0.17));
  ctx.lineTo(e(0.6), e(0.32));
  ctx.lineTo(e(0.75), e(0.32));
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  for (const [y, x] of [[0.42, 0.67], [0.52, 0.62], [0.62, 0.67], [0.72, 0.5]] as const) {
    ctx.moveTo(e(0.35), e(y));
    ctx.lineTo(e(x), e(y));
  }
  ctx.strokeStyle = '#6b4a22';
  ctx.stroke();
  ctx.restore();
}
export function pintaSuelto(ctx: Ctx, s: EnSuelo, c: number, t: number): void {
  const e = (x: number) => x * c;
  const y = Math.sin(t * 2.4 + s.p) * e(0.03);
  ctx.fillStyle = 'rgba(3,5,12,.45)';
  ctx.beginPath();
  ctx.ellipse(e(0.5), e(0.78), e(0.22), e(0.07), 0, 0, TAU);
  ctx.fill();
  if (s.tipo === 'aceite') {
    ctx.save();
    ctx.translate(0, y);
    ctx.fillStyle = '#e8eef0';
    ctx.fillRect(e(0.44), e(0.26), e(0.12), e(0.12));
    ctx.fillStyle = '#ffb938';
    ctx.beginPath();
    ctx.roundRect(e(0.34), e(0.38), e(0.32), e(0.36), e(0.08));
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.65)';
    ctx.fillRect(e(0.39), e(0.44), e(0.05), e(0.2));
    ctx.strokeStyle = '#4b2c06';
    ctx.lineWidth = Math.max(1, e(0.035));
    ctx.beginPath();
    ctx.roundRect(e(0.34), e(0.38), e(0.32), e(0.36), e(0.08));
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (s.tipo === 'pagina') {
    ctx.save();
    ctx.translate(0, y);
    pintaPagina(ctx, c);
    ctx.restore();
    return;
  }
  if (s.tipo !== 'objeto') {
    for (const [a, b, r] of [[0.38, 0.66, 0.1], [0.6, 0.68, 0.09], [0.49, 0.54, 0.11]] as const) {
      const g = ctx.createRadialGradient(e(a - 0.03), e(b - 0.04), 0, e(a), e(b), e(r));
      g.addColorStop(0, '#ffffff');
      g.addColorStop(1, '#9fb4cf');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(e(a), e(b), e(r), 0, TAU);
      ctx.fill();
    }
    return;
  }
  // Objeto: peana cuya forma cambia con la rareza, además del color.
  const o = objeto(s.id);
  const col = COLOR_RAREZA[o.rareza];
  const lados = { comun: 0, raro: 4, epico: 6, abisal: 3 }[o.rareza];
  ctx.strokeStyle = col;
  ctx.lineWidth = Math.max(1.5, e(0.05));
  ctx.beginPath();
  if (!lados) ctx.arc(e(0.5), e(0.5), e(0.4), 0, TAU);
  else
    for (let i = 0; i <= lados; i++) {
      const a = -Math.PI / 2 + (i * TAU) / lados;
      ctx.lineTo(e(0.5) + Math.cos(a) * e(0.44), e(0.5) + Math.sin(a) * e(0.44));
    }
  ctx.fillStyle = 'rgba(8,12,22,.6)';
  ctx.fill();
  ctx.stroke();
  ctx.save();
  ctx.translate(e(0.18), e(0.18) + y);
  pintaIcono(ctx, o.icono, e(0.64), col);
  ctx.restore();
}

/** Superficie en una casilla; el origen está en su esquina. Con `t` fijo no se mueve (movimiento reducido). */
export function pintaSuperficie(ctx: Ctx, s: number, p: number, c: number, t: number, turnos: number): void {
  const e = (x: number) => x * c;
  const f = ruido(p, 1) * TAU;
  ctx.save();
  if (turnos <= 1) ctx.globalAlpha = 0.55; // a punto de acabarse
  switch (s) {
    case S.fuego:
      ctx.fillStyle = 'rgba(255,110,30,.32)';
      ctx.fillRect(0, 0, c, c);
      for (let i = 0; i < 4; i++) {
        const x = 0.16 + i * 0.22 + Math.sin(t * 3 + f + i) * 0.03;
        const h = 0.42 + Math.sin(t * 8 + f + i * 2.1) * 0.1 + (i % 2) * 0.14;
        const y = 0.92 - (i % 2) * 0.1;
        for (const [k, col] of [[1, '#ff6a1f'], [0.55, '#ffd35a']] as const) {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.moveTo(e(x), e(y - h * k));
          ctx.quadraticCurveTo(e(x + 0.15 * k), e(y - h * 0.35 * k), e(x), e(y));
          ctx.quadraticCurveTo(e(x - 0.15 * k), e(y - h * 0.35 * k), e(x), e(y - h * k));
          ctx.fill();
        }
      }
      break;
    case S.aceite:
      ctx.fillStyle = 'rgba(26,16,8,.78)';
      ctx.beginPath();
      ctx.ellipse(e(0.48), e(0.52), e(0.48), e(0.4), f, 0, TAU);
      ctx.ellipse(e(0.62 + Math.sin(t * 0.9 + f) * 0.05), e(0.6 + Math.cos(t * 0.7 + f) * 0.04), e(0.36), e(0.3), 0, 0, TAU);
      ctx.fill();
      ctx.lineWidth = Math.max(1, e(0.045));
      for (const [k, col] of [[0.3, 'rgba(255,170,70,.75)'], [0.22, 'rgba(130,220,190,.6)'], [0.14, 'rgba(190,130,230,.6)']] as const) {
        ctx.strokeStyle = col;
        ctx.beginPath();
        // Las irisaciones giran despacio y respiran.
        const g = k * (1 + Math.sin(t * 1.3 + f + k * 20) * 0.14);
        ctx.ellipse(e(0.48), e(0.5), e(g), e(g * 0.55), 0.5 + f + t * 0.25, 0.3 + Math.sin(t + f) * 0.4, 2.6);
        ctx.stroke();
      }
      break;
    case S.resplandor: {
      const a = 0.24 + Math.sin(t * 2 + f) * 0.06;
      ctx.fillStyle = `rgba(255,246,196,${a})`;
      ctx.fillRect(0, 0, c, c);
      ctx.strokeStyle = 'rgba(255,250,220,.85)';
      ctx.lineWidth = Math.max(1, e(0.035));
      ctx.beginPath();
      for (const [x, y, r] of [[0.3, 0.32, 0.1], [0.7, 0.62, 0.13]] as const) {
        const k = r * (0.8 + Math.sin(t * 3 + f + x * 9) * 0.3);
        ctx.moveTo(e(x - k), e(y));
        ctx.lineTo(e(x + k), e(y));
        ctx.moveTo(e(x), e(y - k));
        ctx.lineTo(e(x), e(y + k));
      }
      ctx.stroke();
      break;
    }
    case S.tinta:
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = i % 2 ? 'rgba(30,24,52,.72)' : 'rgba(12,10,26,.72)';
        ctx.beginPath();
        ctx.arc(e(0.5 + Math.cos(f + i * 1.3 + t * 0.4) * 0.27), e(0.5 + Math.sin(f + i * 1.3 + t * 0.4) * 0.27), e(0.32), 0, TAU);
        ctx.fill();
      }
      break;
    case S.esporas:
      ctx.fillStyle = 'rgba(150,200,60,.2)';
      ctx.fillRect(0, 0, c, c);
      for (let i = 0; i < 6; i++) {
        const y = (ruido(p, 20 + i) + 1 - ((t * 0.12 + ruido(p, 30 + i)) % 1)) % 1;
        ctx.fillStyle = i % 2 ? '#d7ef6a' : '#8fbf3a';
        ctx.beginPath();
        ctx.arc(e(0.1 + ruido(p, 10 + i) * 0.8), e(y), e(0.045 + (i % 3) * 0.018), 0, TAU);
        ctx.fill();
      }
      break;
    case S.sal:
      for (let i = 0; i < 9; i++) {
        const x = e(0.1 + ruido(p, 40 + i) * 0.8);
        const y = e(0.1 + ruido(p, 50 + i) * 0.8);
        const r = e(0.05 + ruido(p, 60 + i) * 0.05);
        ctx.fillStyle = i % 3 ? 'rgba(240,246,255,.9)' : 'rgba(180,200,225,.9)';
        ctx.beginPath();
        ctx.moveTo(x, y - r);
        ctx.lineTo(x + r, y);
        ctx.lineTo(x, y + r);
        ctx.lineTo(x - r, y);
        ctx.fill();
        // Cada grano destella cuando le toca.
        const b = Math.sin(t * 1.7 + ruido(p, 70 + i) * TAU) * 5 - 4;
        if (b > 0) {
          ctx.strokeStyle = `rgba(255,255,255,${b})`;
          ctx.lineWidth = Math.max(1, e(0.03));
          ctx.beginPath();
          for (const [u, v] of [[1, 0], [0, 1]] as const) {
            ctx.moveTo(x - u * r * 2.2, y - v * r * 2.2);
            ctx.lineTo(x + u * r * 2.2, y + v * r * 2.2);
          }
          ctx.stroke();
        }
      }
      break;
  }
  ctx.restore();
}

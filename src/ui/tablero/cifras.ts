// Dónde y a qué tamaño van las cifras del tablero. Sin dibujo: se prueba sin navegador.
import { distancia, xDe, yDe } from '../../nucleo/rejilla.ts';
import { LADO } from '../../nucleo/tipos.ts';

export interface Golpe {
  /** Daño que caerá en la casilla. */
  n: number;
  /** Turnos que faltan; 1 = el próximo. */
  en: number;
}
export interface Etiqueta extends Golpe {
  p: number;
  /** La zona incluye tu casilla: la cifra va aparte, junto a ti. */
  mia: boolean;
}

/** Aumento de las cifras: sigue al tamaño de texto y ayuda en tableros diminutos. `cCss`: casilla en píxeles CSS. */
export function escalaCifras(escalaTexto: number, cCss: number): number {
  return Math.min(1.9, Math.max(1, escalaTexto) * Math.max(1, Math.min(1.3, 30 / cCss)));
}

/** Una etiqueta por cada grupo de casillas contiguas (también en diagonal) que recibe lo mismo. */
export function etiquetasZona(golpes: ReadonlyMap<number, Golpe>, yo: number, ocupadas: ReadonlySet<number>): Etiqueta[] {
  const vistas = new Set<number>();
  const salida: Etiqueta[] = [];
  for (const [inicio, g] of golpes) {
    if (vistas.has(inicio)) continue;
    const grupo = [inicio];
    vistas.add(inicio);
    for (let i = 0; i < grupo.length; i++) {
      const x = xDe(grupo[i]!);
      const y = yDe(grupo[i]!);
      for (let v = Math.max(0, y - 1); v <= Math.min(LADO - 1, y + 1); v++)
        for (let u = Math.max(0, x - 1); u <= Math.min(LADO - 1, x + 1); u++) {
          const p = v * LADO + u;
          const o = golpes.get(p);
          if (!o || vistas.has(p) || o.n !== g.n || o.en !== g.en) continue;
          vistas.add(p);
          grupo.push(p);
        }
    }
    if (grupo.includes(yo)) {
      salida.push({ ...g, p: yo, mia: true });
      continue;
    }
    // La más céntrica que no tape a nadie.
    const mx = grupo.reduce((s, p) => s + xDe(p), 0) / grupo.length;
    const my = grupo.reduce((s, p) => s + yDe(p), 0) / grupo.length;
    const coste = (p: number) => (ocupadas.has(p) ? 1000 : 0) + (xDe(p) - mx) ** 2 + (yDe(p) - my) ** 2;
    salida.push({ ...g, p: grupo.reduce((a, b) => (coste(b) < coste(a) ? b : a)), mia: false });
  }
  return salida;
}

/** Desvío, en casillas desde tu centro, de la cifra que vas a recibir: nunca sobre tu cuerpo y, si puede ser, tampoco sobre un vecino. */
export function lugarCifra(yo: number, ocupadas: ReadonlySet<number>, escala = 1): [number, number] {
  const a = 0.62 + escala * 0.19;
  const lados: [number, number, [number, number]][] = [[0, -1, [0, -a]], [0, 1, [0, a]], [1, 0, [0.62 + escala * 0.35, 0]], [-1, 0, [-0.62 - escala * 0.35, 0]]];
  for (const [dx, dy, d] of lados) {
    const x = xDe(yo) + dx;
    const y = yDe(yo) + dy;
    if (x >= 0 && y >= 0 && x < LADO && y < LADO && !ocupadas.has(y * LADO + x)) return d;
  }
  return lados[0]![2];
}

/** El dibujo de un jefe en `jefe` (alto `alto`, en casillas) cubre a quien esté en `p`. Los de su fila y los de abajo se pintan delante. */
export function tapa(jefe: number, p: number, alto: number): boolean {
  const dy = yDe(jefe) - yDe(p);
  return p !== jefe && dy > 0 && dy < alto && Math.abs(xDe(jefe) - xDe(p)) <= 1 && distancia(jefe, p) <= 3;
}

import { describe, expect, it } from 'vitest';
import { Secuencia } from '../src/ui/tablero/efectos.ts';
import { escalaCifras, etiquetasZona, lugarCifra, tapa, type Golpe } from '../src/ui/tablero/cifras.ts';
import { rombo } from '../src/nucleo/rejilla.ts';
import { avisos, ruido } from '../src/ui/tablero/paleta.ts';
import { Azar } from '../src/nucleo/azar.ts';
import { esPisoJefe, generaPlanta } from '../src/nucleo/mapa.ts';
import { esSolido, xDe, yDe } from '../src/nucleo/rejilla.ts';
import { CASILLAS, LADO, S, T } from '../src/nucleo/tipos.ts';
import { pintaSuperficie } from '../src/ui/tablero/rasgos.ts';
import { aumento, casillaDe, encuadra, RADIO_MARCO } from '../src/ui/tablero/encuadre.ts';
import { AJUSTES_BASE } from '../src/ui/ajustes.ts';

describe('animación del tablero', () => {
  it('ejecuta los tramos en orden, empieza cada uno una vez y acaba en 1', () => {
    const s = new Secuencia();
    const visto: string[] = [];
    let ultimo = 0;
    s.pon({ ini: 50, dur: 50, alEmpezar: () => visto.push('b'), paso: (k) => (ultimo = k) });
    s.pon({ ini: 0, dur: 60, alEmpezar: () => visto.push('a'), paso: () => {} });
    expect(s.fin).toBe(100);
    s.avanza(30);
    expect(visto).toEqual(['a']);
    s.avanza(30);
    s.avanza(500);
    expect(visto).toEqual(['a', 'b']);
    expect(ultimo).toBe(1);
    expect(s.activa).toBe(false);
  });
  it('la escala acelera el tiempo', () => {
    const s = new Secuencia();
    s.escala = 4;
    s.pon({ ini: 0, dur: 100, paso: () => {} });
    s.avanza(26);
    expect(s.activa).toBe(false);
  });
});

describe('avisos', () => {
  it('cada paleta distingue peligro y beneficio, y el ruido es estable', () => {
    for (const paleta of ['normal', 'rojoverde', 'azulamarillo'] as const) {
      const a = avisos({ ...AJUSTES_BASE, paleta });
      expect(a.peligro).not.toBe(a.bueno);
    }
    expect(ruido(33, 2)).toBe(ruido(33, 2));
    expect(ruido(33, 2)).not.toBe(ruido(34, 2));
  });
});

describe('cifras del tablero', () => {
  const C = 10 * 21 + 10;
  const zona = (l: number[], n = 14, en = 1) => new Map<number, Golpe>(l.map((p) => [p, { n, en }]));
  it('una zona de 13 casillas lleva una sola cifra, en el centro', () => {
    expect(etiquetasZona(zona(rombo(C, 2)), 0, new Set())).toEqual([{ p: C, n: 14, en: 1, mia: false }]);
  });
  it('evita tapar a quien está en el centro y une las diagonales', () => {
    const [e, ...resto] = etiquetasZona(zona(rombo(C, 2), 5, 2), 0, new Set([C]));
    expect(resto).toHaveLength(0);
    expect(e!.p).not.toBe(C);
    expect(etiquetasZona(zona([C, C + 22, C + 44]), 0, new Set())).toHaveLength(1);
  });
  it('separa las partes con distinto daño o distinto plazo y las zonas alejadas', () => {
    const m = zona([C, C + 1, C + 2]);
    m.set(C + 1, { n: 20, en: 1 });
    expect(etiquetasZona(m, 0, new Set())).toHaveLength(3);
    expect(etiquetasZona(zona([C, C + 5]), 0, new Set())).toHaveLength(2);
    // El borde derecho no toca el izquierdo de la fila siguiente.
    expect(etiquetasZona(zona([9 * 21 + 20, 10 * 21]), 0, new Set())).toHaveLength(2);
  });
  it('si la zona te alcanza, la cifra es la tuya y cae fuera de tu cuerpo', () => {
    expect(etiquetasZona(zona(rombo(C, 1)), C + 1, new Set([C + 1]))).toEqual([{ p: C + 1, n: 14, en: 1, mia: true }]);
    for (const oc of [[], [C - 21], [C - 21, C + 21], [C - 21, C + 21, C + 1], [C - 21, C + 21, C + 1, C - 1]]) {
      const [x, y] = lugarCifra(C, new Set(oc));
      expect(Math.max(Math.abs(x), Math.abs(y))).toBeGreaterThan(0.7);
      const vecino = C + Math.sign(x) + Math.sign(y) * 21;
      if (oc.length < 4) expect(oc).not.toContain(vecino);
    }
    expect(lugarCifra(10, new Set())[1]).toBeGreaterThan(0);
  });
  it('las cifras crecen con el texto y en pantallas pequeñas, con tope', () => {
    expect(escalaCifras(1, 40)).toBe(1);
    expect(escalaCifras(0.85, 40)).toBe(1);
    expect(escalaCifras(1.5, 40)).toBe(1.5);
    expect(escalaCifras(1, 18)).toBeCloseTo(1.3);
    expect(escalaCifras(1.5, 18)).toBe(1.9);
  });
  it('un jefe tapa a quien queda detrás, no a los de su fila ni a los de delante', () => {
    expect(tapa(C, C - 21, 2.2)).toBe(true);
    expect(tapa(C, C - 42, 2.2)).toBe(true);
    expect(tapa(C, C - 63, 2.2)).toBe(false);
    expect(tapa(C, C - 23, 2.2)).toBe(false);
    expect(tapa(C, C + 1, 2.2)).toBe(false);
    expect(tapa(C, C + 21, 2.2)).toBe(false);
  });
});

describe('encuadre', () => {
  it('las plantas sin jefe se acercan al menos un 15 %; las de jefe, no', () => {
    for (let piso = 0; piso < 15; piso++) {
      const k = aumento(generaPlanta(new Azar(piso + 3), piso).nivel);
      if (esPisoJefe(piso)) expect(k).toBe(1);
      else expect(k).toBeGreaterThanOrEqual(1.15);
    }
  });
  it('todo el suelo cabe dentro del marco y el centro de cada casilla la señala', () => {
    for (let piso = 0; piso < 15; piso++)
      for (const tam of [390, 700, 1500]) {
        const { nivel: n } = generaPlanta(new Azar(piso * 7 + 1), piso);
        const e = encuadra(tam, aumento(n));
        const m = tam / 2;
        for (let p = 0; p < CASILLAS; p++) {
          if (esSolido(n.terreno[p]!)) continue;
          const x = e.margen + xDe(p) * e.c;
          const y = e.margen + yDe(p) * e.c;
          for (const [u, v] of [[0.02, 0.02], [0.98, 0.02], [0.5, 0.5], [0.98, 0.98]] as const) expect(casillaDe(e, x + u * e.c, y + v * e.c)).toBe(p);
          if (!n.esJefe) expect(Math.hypot(Math.abs(x + e.c / 2 - m) + e.c / 2, Math.abs(y + e.c / 2 - m) + e.c / 2)).toBeLessThan((RADIO_MARCO + 0.1) * e.marco);
        }
        expect(casillaDe(e, 2, 2)).toBe(-1);
      }
  });
  it('un guardado con suelo hasta el borde se ve entero', () => {
    const terreno = new Array<number>(CASILLAS).fill(T.muro);
    terreno[10 * LADO + 1] = T.suelo;
    const k = aumento({ terreno, esJefe: false });
    expect(9.5 * k).toBeLessThan(RADIO_MARCO);
  });
});

describe('superficies animadas (T105)', () => {
  /** Contexto que solo apunta lo que se le pide dibujar. */
  const dibuja = (s: number, t: number) => {
    const l: string[] = [];
    const ctx = new Proxy({}, { get: (_, m) => (...a: unknown[]) => void l.push(`${String(m)}(${a.join()})`), set: (_, m, v) => (l.push(`${String(m)}=${v}`), true) });
    pintaSuperficie(ctx as CanvasRenderingContext2D, s, 100, 40, t, 9);
    return l.join('\n');
  };
  it.each(['fuego', 'aceite', 'tinta', 'esporas', 'sal', 'resplandor'] as const)('%s se mueve con el tiempo y se queda quieta con el reloj parado', (n) => {
    const vistos = new Set([0, 0.4, 0.8, 1.2, 1.6, 2].map((t) => dibuja(S[n], t)));
    expect(vistos.size).toBeGreaterThan(3);
    expect(dibuja(S[n], 1)).toBe(dibuja(S[n], 1));
  });
});

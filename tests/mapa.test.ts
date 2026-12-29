import { describe, expect, it } from 'vitest';
import { Azar } from '../src/nucleo/azar.ts';
import { esPisoJefe, generaPlanta } from '../src/nucleo/mapa.ts';
import { distancias, distancia, esSolido, hayLinea, LADOS_VISTA, rombo, trazo, VECINOS, xDe, yDe } from '../src/nucleo/rejilla.ts';
import { CASILLAS, LADO, T } from '../src/nucleo/tipos.ts';

const NOMBRES = ['galeria', 'viviendas', 'maquinas', 'coral', 'fosa'];

describe('rejilla', () => {
  it('vecinos y distancia respetan los bordes', () => {
    expect([...VECINOS[0]!].sort((a, b) => a - b)).toEqual([1, LADO]);
    expect(VECINOS[LADO - 1]).not.toContain(LADO);
    expect(VECINOS[LADO * 5 + 5]).toHaveLength(4);
    expect(distancia(0, LADO * 2 + 3)).toBe(5);
    expect(rombo(LADO * 10 + 10, 2)).toHaveLength(13);
  });
  it('el trazo es simétrico y no incluye los extremos', () => {
    const a = new Azar(4);
    for (let i = 0; i < 500; i++) {
      const p = a.entero(0, CASILLAS - 1);
      const q = a.entero(0, CASILLAS - 1);
      expect(trazo(p, q)).toEqual(trazo(q, p));
      expect(trazo(p, q)).not.toContain(p);
      expect(trazo(p, q)).not.toContain(q);
    }
  });
});

describe('generación de plantas', () => {
  for (let b = 0; b < 5; b++) {
    it(`${NOMBRES[b]}: 200 semillas conexas, cerradas y con todo alcanzable`, () => {
      for (let s = 0; s < 200; s++) {
        const piso = b * 3 + (s % 3);
        const { nivel: n, puestos } = generaPlanta(new Azar(s * 31 + b), piso);
        const rasgos = new Set(n.rasgos.map((r) => r.p));
        const pasa = (p: number) => !esSolido(n.terreno[p]!) && n.terreno[p] !== T.sima && !rasgos.has(p);
        const d = distancias(n.entrada, pasa);
        for (let p = 0; p < CASILLAS; p++) {
          const borde = xDe(p) === 0 || yDe(p) === 0 || xDe(p) === LADO - 1 || yDe(p) === LADO - 1;
          if (borde) expect(esSolido(n.terreno[p]!)).toBe(true);
          if (pasa(p)) expect(d[p]).toBeGreaterThanOrEqual(0);
        }
        expect(n.terreno[n.salida]).toBe(T.escalera);
        expect(d[n.salida]).toBeGreaterThanOrEqual(esPisoJefe(piso) ? 14 : 11);
        for (const r of n.rasgos) expect(VECINOS[r.p]!.some((v) => d[v]! >= 0)).toBe(true);
        for (const p of puestos) expect(d[p]).toBeGreaterThanOrEqual(6);
        expect(puestos.length).toBeGreaterThan(30);
        if (!esPisoJefe(piso)) {
          expect(n.rasgos.filter((r) => r.tipo === 'cofre').length).toBeGreaterThanOrEqual(2);
          expect(n.rasgos.filter((r) => r.tipo === 'fanal').length).toBeGreaterThanOrEqual(1);
          expect(n.rasgos.some((r) => !['cofre', 'fanal'].includes(r.tipo))).toBe(true);
        } else {
          const centro = rombo(LADO * 10 + 10, 3).filter((p) => pasa(p)).length;
          expect(centro).toBeGreaterThanOrEqual(20);
        }
      }
    });
  }
  it('la marea acaba junto a la salida y nunca la incluye', () => {
    for (let s = 0; s < 60; s++) {
      const { nivel: n } = generaPlanta(new Azar(s), s % 15);
      expect(n.ordenMarea).not.toContain(n.salida);
      expect(distancia(n.ordenMarea.at(-1)!, n.salida)).toBe(1);
    }
  });
  it('la línea de visión es simétrica en 200 mapas', () => {
    const a = new Azar(9);
    for (let s = 0; s < 200; s++) {
      const { nivel: n } = generaPlanta(new Azar(s), s % 15);
      for (let i = 0; i < 40; i++) {
        const p = a.entero(0, CASILLAS - 1);
        const q = a.entero(0, CASILLAS - 1);
        if (distancia(p, q) <= LADOS_VISTA) expect(hayLinea(n, p, q)).toBe(hayLinea(n, q, p));
      }
    }
  });
  it('misma semilla, misma planta', () => {
    expect(generaPlanta(new Azar(5), 4)).toEqual(generaPlanta(new Azar(5), 4));
  });
});

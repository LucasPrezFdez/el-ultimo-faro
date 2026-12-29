import { describe, expect, it } from 'vitest';
import { Azar, semillaDeTexto } from '../src/nucleo/azar.ts';

describe('Azar', () => {
  it('repite la secuencia con la misma semilla y al restaurar el estado', () => {
    const a = new Azar(7);
    const b = new Azar(7);
    const s = Array.from({ length: 50 }, () => a.real());
    expect(Array.from({ length: 50 }, () => b.real())).toEqual(s);
    const c = new Azar(a.estado);
    expect(c.real()).toBe(a.real());
  });
  it('entero cubre los dos extremos sin salirse', () => {
    const a = new Azar(1);
    const v = new Set(Array.from({ length: 500 }, () => a.entero(2, 5)));
    expect([...v].sort()).toEqual([2, 3, 4, 5]);
  });
  it('pesado respeta los pesos y nunca elige peso cero', () => {
    const a = new Azar(3);
    const n = { x: 0, y: 0, z: 0 };
    for (let i = 0; i < 4000; i++) n[a.pesado(['x', 'y', 'z'] as const, (t) => ({ x: 1, y: 3, z: 0 })[t])]++;
    expect(n.z).toBe(0);
    expect(n.y / n.x).toBeGreaterThan(2.5);
    expect(n.y / n.x).toBeLessThan(3.5);
  });
  it('la semilla de texto es estable y distingue textos', () => {
    expect(semillaDeTexto('faro')).toBe(semillaDeTexto('faro'));
    expect(semillaDeTexto('faro')).not.toBe(semillaDeTexto('faros'));
  });
});

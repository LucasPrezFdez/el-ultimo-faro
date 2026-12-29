import { describe, expect, it } from 'vitest';
import { Secuencia } from '../src/ui/tablero/efectos.ts';
import { avisos, ruido } from '../src/ui/tablero/paleta.ts';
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

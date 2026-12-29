import { describe, expect, it } from 'vitest';
import { creaBot, juega } from '../src/bots/bots.ts';
import { CLASES } from '../src/datos/catalogo.ts';
import { Juego } from '../src/nucleo/motor.ts';

// Muestra pequeña y fija: no mide el equilibrio fino (para eso está tools/simular.ts),
// solo avisa si un cambio lo rompe del todo.
const tanda = (nivel: 'novato' | 'medio' | 'experto', n: number) =>
  Array.from({ length: n }, (_, i) => juega(Juego.nueva(7777 + i, CLASES[i % CLASES.length]!.id), creaBot(nivel, i)));

describe('equilibrio a grandes rasgos', () => {
  it('ningún nivel se bloquea y jugar mejor lleva más abajo', { timeout: 240_000 }, () => {
    const media = (l: { piso: number }[]) => l.reduce((a, x) => a + x.piso, 0) / l.length;
    const novato = tanda('novato', 60);
    const medio = tanda('medio', 36);
    const experto = tanda('experto', 24);
    for (const r of [...novato, ...medio, ...experto]) expect(r.bloqueo).toBe(false);
    expect(media(medio)).toBeGreaterThan(media(novato) + 2);
    expect(media(experto)).toBeGreaterThan(media(medio) + 0.5);
    const gana = experto.filter((r) => r.gana).length / experto.length;
    expect(gana).toBeGreaterThan(0.2);
    expect(gana).toBeLessThan(0.8);
    expect(novato.filter((r) => r.gana).length).toBeLessThanOrEqual(3);
  });
});

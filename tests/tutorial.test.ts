import { describe, expect, it } from 'vitest';
import { distancia, distancias, esSolido, VECINOS } from '../src/nucleo/rejilla.ts';
import type { Accion } from '../src/nucleo/tipos.ts';
import { caminoHasta } from '../src/ui/exploracion.ts';
import { avanza, creaTutorial, LUGAR, memoriaNueva, PASOS, recuerda } from '../src/ui/tutorial.ts';
import { zonaAmenazada } from '../src/ui/narrador.ts';
import { valida } from '../src/ui/guardado.ts';
import { CONSEJOS, consejoPara } from '../src/ui/consejos.ts';
import { Juego } from '../src/nucleo/motor.ts';

describe('tutorial', () => {
  it('la planta está conectada y es una partida válida', () => {
    const j = creaTutorial();
    const d = distancias(LUGAR.entrada, (p) => !esSolido(j.nivel.terreno[p]!) && j.rasgoEn(p) < 0);
    for (const p of [LUGAR.meta, LUGAR.primero, LUGAR.segundo, LUGAR.salida]) expect(d[p]).toBeGreaterThan(0);
    for (const p of [LUGAR.cofre, LUGAR.fanal]) expect(VECINOS[p]!.some((q) => d[q]! > 0)).toBe(true);
    expect(valida(JSON.parse(JSON.stringify(j.g)))).toHaveProperty('partida');
  });

  it('se puede completar siguiendo los pasos en orden', () => {
    const j = creaTutorial();
    const m = memoriaNueva();
    let i = 0;
    const orden: string[] = [];
    let zona = 0;
    let herido = false;
    const haz = (a: Accion) => {
      recuerda(m, j.actua(a), j);
      i = avanza(i, j, m);
    };
    const hacia = (p: number): Accion => {
      j.nivel.explorado.fill(1); // el camino guiado no depende de haber mirado
      const c = caminoHasta(j, p, true);
      return c?.length ? { t: 'mover', a: c[0]! } : { t: 'esperar' };
    };
    for (let k = 0; k < 400 && i < PASOS.length; k++) {
      const id = PASOS[i]!.id;
      if (orden.at(-1) !== id) orden.push(id);
      if (id === 'esquivar') zona = Math.max(zona, zonaAmenazada(j).size);
      if (id === 'cauterizar' && m.sucesos.length) {
        const s = m.sucesos.splice(0)[0]!;
        expect(s.t === 'dano' && s.n > 0 && s.causa).toMatch(/cascote/);
        herido = true;
      }
      if (j.eleccion) haz({ t: 'elegir', i: 0 });
      else if (id === 'mover') haz(hacia(LUGAR.meta));
      else if (id === 'farol') haz({ t: 'farol', modo: 2 });
      else if (id === 'apagar') haz({ t: 'farol', modo: 0 });
      else if (id === 'acechar') {
        // A dos casillas, sin que haya despertado, Destello lo alcanza por sorpresa.
        const s = j.enemigos()[0]!;
        if (distancia(s.p, j.jug.p) > 2) haz(hacia(s.p));
        else {
          expect(s.alerta).toBe(0);
          const a = j.apuntables(j.hab(0)).find((q) => j.casillas(j.hab(0), q).includes(s.p))!;
          haz({ t: 'habilidad', i: 0, a });
          expect(j.enemigos()).toHaveLength(0);
        }
      } else if (id === 'cauterizar') haz({ t: 'cauterizar' });
      else if (id === 'cofre') haz(hacia(LUGAR.cofre));
      else if (id === 'bajar') {
        if (j.jug.p === LUGAR.salida) {
          m.bajado = true;
          i = avanza(i, j, m);
        } else haz(hacia(LUGAR.salida));
      } else {
        m.examinado = true;
        const z = zonaAmenazada(j);
        const huida = VECINOS[j.jug.p]!.find((q) => j.libre(q) && !z.has(q));
        const cerca = j.golpeables()[0];
        const meta = [...j.enemigos()].sort((a, b) => a.id - b.id)[0]!;
        if (z.has(j.jug.p) && huida !== undefined) haz({ t: 'mover', a: huida });
        else if (cerca) haz({ t: 'golpear', a: cerca.p });
        else haz(hacia(meta.p));
      }
      expect(j.g.estado).toBe('jugando');
    }
    expect(i).toBe(PASOS.length);
    expect(orden.slice(0, 2)).toEqual(['mover', 'farol']);
    expect(orden.slice(-5)).toEqual(['cauterizar', 'apagar', 'acechar', 'cofre', 'bajar']);
    expect(zona).toBeGreaterThanOrEqual(4);
    expect(herido).toBe(true);
  });

  it('los textos existen en teclado y táctil', () => {
    for (const p of PASOS) for (const tac of [true, false]) expect(p.texto((o) => `<${o}>`, tac).length).toBeGreaterThan(30);
  });
});

describe('consejos', () => {
  it('cada uno sale una vez y ninguno se repite', () => {
    expect(new Set(CONSEJOS.map((c) => c.id)).size).toBe(CONSEJOS.length);
    const j = Juego.nueva(1, 'farero');
    j.jug.vida = 5;
    const c = consejoPara(j, []);
    expect(c?.id).toBe('vida');
    expect(consejoPara(j, ['vida'])?.id).not.toBe('vida');
  });
});

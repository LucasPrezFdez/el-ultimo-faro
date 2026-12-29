import { describe, expect, it } from 'vitest';
import { ALIADOS, CLASES, ENEMIGOS, HABILIDADES, JEFES, OBJETOS, PACTOS } from '../src/datos/catalogo.ts';
import { comparaLineas, describeEnemigo, describeHabilidad, describeIntencion, describeObjeto, describePacto, EXPLICA_ESTADO, NOMBRE_ESTADO, NOMBRE_STAT } from '../src/datos/textos.ts';
import { Juego } from '../src/nucleo/motor.ts';

function sano(l: string[], quien: string): void {
  expect(l.length, quien).toBeGreaterThan(0);
  for (const f of l) {
    expect(f, quien).not.toMatch(/undefined|NaN|null|\[object|  | ,|\.\.|: ?\.|\(\)|-\d/);
    expect(f, quien).toMatch(/^[«A-ZÁÉÍÓÚÑ+−\d][\s\S]*\.$/);
    expect(f, quien).not.toMatch(/\b1 (turnos|casillas|perlas|veces)\b|\b([02-9]|\d{2,}) (turno|casilla|perla|vez)\b|\bde el\b|\ba el\b/);
  }
}

describe('textos generados', () => {
  it('habilidades, en sus tres niveles', () => {
    for (const h of HABILIDADES) for (const n of [1, 2, 3]) sano(describeHabilidad(h.id, n), `${h.id}:${n}`);
  });
  it('objetos y pactos', () => {
    for (const o of OBJETOS) sano(describeObjeto(o.id), o.id);
    for (const p of PACTOS) sano(describePacto(p.id), p.id);
  });
  it('enemigos, jefes y aliados', () => {
    for (const e of [...ENEMIGOS, ...JEFES, ...ALIADOS]) sano(describeEnemigo(e.id), e.id);
  });
  it('estados y estadísticas tienen nombre y explicación', () => {
    for (const [k, v] of Object.entries(NOMBRE_ESTADO)) {
      expect(v).toBeTruthy();
      sano([EXPLICA_ESTADO[k as keyof typeof EXPLICA_ESTADO]], k);
    }
    for (const v of Object.values(NOMBRE_STAT)) expect(v).toBeTruthy();
  });
  it('una frase concreta dice los números de los datos', () => {
    expect(describeObjeto('frasco_aceite')).toEqual(['Recuperas 25 de luz.', 'Un solo uso.']);
    expect(describeHabilidad('com_soplar')).toEqual(['No cuesta luz y tarda 12 turnos en recargarse.', 'Hasta 2 veces por planta.', 'Recuperas 14 de luz.']);
    expect(describeHabilidad('far_vigilia').join(' ')).toContain('hasta un máximo de 10');
    expect(describeHabilidad('com_lanzar', 3).join(' ')).not.toBe(describeHabilidad('com_lanzar', 1).join(' '));
  });
  it('una mejora se lee como antes → después', () => {
    expect(comparaLineas(['Cuesta 5 de luz.', 'Ganas 9 de escudo.'], ['Cuesta 5 de luz.', 'Ganas 12 de escudo.'])).toEqual([{ texto: 'Cuesta 5 de luz.', cambia: false }, { texto: 'Ganas 9 → 12 de escudo.', cambia: true }]);
    expect(comparaLineas(['Pega 3.'], ['Pega 4.'])[0]!.texto).toBe('Pega 3 → 4.');
    // Ninguna mejora del catálogo queda sin contar qué cambia.
    for (const h of HABILIDADES) for (const n of [2, 3]) expect(comparaLineas(describeHabilidad(h.id, n - 1), describeHabilidad(h.id, n)).some((x) => x.cambia), `${h.id} ${n}`).toBe(true);
  });
  it('las intenciones se leen en partida y dan el daño real', () => {
    let conDano = 0;
    for (let s = 0; s < 30; s++) {
      const j = Juego.nueva(s, CLASES[s % 6]!.id, 0.05);
      for (let k = 0; k < 80 && j.g.estado === 'jugando'; k++) {
        const e = j.enemigos()[0];
        if (!e) break;
        // Se acerca al primer enemigo para provocarlo.
        if (k === 0) e.alerta = 2;
        j.actua({ t: 'esperar' });
        for (const x of j.g.seres) {
          const f = describeIntencion(j, x);
          sano([f], x.def);
          const d = j.danoIntencion(x);
          if (x.bando === 'enemigo' && j.ve(x) === 2 && x.alerta === 2 && d > 0 && !j.tiene(x, 'aturdido')) {
            expect(f).toContain(`${d} de daño`);
            conDano++;
          }
        }
      }
    }
    expect(conDano).toBeGreaterThan(5);
  });
});

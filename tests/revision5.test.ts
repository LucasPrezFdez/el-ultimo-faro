// Quinta revisión: lo que se anuncia como esquivable se tiene que poder esquivar andando.
import { describe, expect, it } from 'vitest';
import { ENEMIGOS, JEFES } from '../src/datos/catalogo.ts';
import { EQ } from '../src/nucleo/equilibrio.ts';
import { faseDe, planifica } from '../src/nucleo/ia.ts';
import type { DefJefe } from '../src/nucleo/tipos.ts';
import { paso } from '../src/nucleo/rejilla.ts';
import { amenazas } from '../src/ui/prevision.ts';
import { avanza, creaTutorial, LUGAR, memoriaNueva, PASOS } from '../src/ui/tutorial.ts';
import { caminoHasta } from '../src/ui/exploracion.ts';
import { AJUSTES_BASE } from '../src/ui/ajustes.ts';
import { avisos } from '../src/ui/tablero/paleta.ts';
import { C, pon, sala } from './ayudas.ts';

describe('salir andando de las zonas marcadas', () => {
  const casos = [...ENEMIGOS, ...JEFES].flatMap((d) => Array.from({ length: 1 + ('fases' in d ? (d as DefJefe).fases.length : 0) }, (_, fase) => ({ d, fase })));
  let vistas = 0;
  for (const { d, fase } of casos)
    it(`${d.id} fase ${fase}`, () => {
      for (const lejos of [1, 2, 3, 4]) {
        const n = faseDe({ ...pon(sala(), d.id, C), fase }).length;
        for (let i = 0; i < n; i++) {
          const j = sala();
          j.jug.p = C + lejos;
          const s = pon(j, d.id, C, { alerta: 2 });
          s.fase = fase;
          // Solo queda lista la habilidad que se prueba.
          s.recargas = Array.from({ length: n }, (_, k) => (k === i ? 0 : 9));
          j.refresca();
          planifica(j, s);
          const h = faseDe(s)[i]!;
          if (s.intencion.tipo !== 'habilidad' || s.intencion.hab !== i || h.modo !== 'fijado' || (h.forma !== 'area' && h.forma !== 'nova') || !h.efectos.some((e) => e.t === 'dano')) continue;
          vistas++;
          let borde = [j.jug.p];
          const visto = new Set(borde);
          for (let k = 0; k < (h.carga ?? 1); k++) {
            borde = borde.flatMap((p) => [1, -1, 21, -21].map((x) => paso(p, x)).filter((q) => q >= 0 && !visto.has(q) && j.libre(q)));
            for (const q of borde) visto.add(q);
          }
          // Las ondas flojas anchas atraen, no rematan: se responde de otro modo.
          const esc = h.efectos.reduce((t, e) => t + (e.t === 'dano' ? (e.esc ?? 0) : 0), 0);
          if (esc >= 1.3) expect([...visto].some((q) => !s.intencion.casillas.includes(q)), `${h.id} a ${lejos}`).toBe(true);
        }
      }
    });
  it('se han probado zonas de verdad', () => expect(vistas).toBeGreaterThan(40));
});

it('a oscuras, el golpe de un jefe sobre tu casilla se anuncia', () => {
  const j = sala();
  j.jug.p = C + 2;
  const s = pon(j, 'luz_falsa', C, { alerta: 2 });
  j.jug.farol = 0;
  s.intencion = { tipo: 'habilidad', hab: faseDe(s).findIndex((h) => h.modo === 'fijado'), casillas: [j.jug.p], en: 1, objetivo: -1 };
  j.refresca();
  expect(j.ve(s)).toBeLessThan(2);
  expect(amenazas(j).map((a) => a.ser.id)).toEqual([s.id]);
});

it('cada buhonero lleva un número contado de medidas de aceite', () => {
  const j = sala();
  j.jug.perlas = 999;
  j.jug.luz = 5;
  j.nivel.rasgos = [{ tipo: 'mercader', p: j.jug.p + 1, usado: false, venta: [] }];
  j.refresca();
  j.actua({ t: 'mover', a: j.jug.p + 1 });
  let n = 0;
  for (let k = 0; k < 8 && j.eleccion; k++) {
    j.jug.luz = Math.min(j.jug.luz, 5);
    const i = j.eleccion.opciones.findIndex((o) => o.accion.t === 'aceite');
    if (i < 0 || j.actua({ t: 'elegir', i }).some((x) => x.t === 'invalida')) break;
    n++;
  }
  expect(n).toBe(EQ.aceiteMax);
  expect(j.eleccion!.opciones.some((o) => o.texto === 'Aceite agotado' && !o.disponible)).toBe(true);
});

describe('aprendizaje', () => {
  it('la primera casilla señalada se alcanza de un toque y no se hereda ninguna cámara', () => {
    const j = creaTutorial();
    expect(caminoHasta(j, LUGAR.meta, true)?.at(-1)).toBe(LUGAR.meta);
    expect(j.nivel.camara).toBeUndefined();
  });
  it('matar sin esquivar no completa el paso de esquivar: llega otro enemigo', () => {
    const j = creaTutorial();
    const m = memoriaNueva();
    const i = PASOS.findIndex((p) => p.id === 'esquivar');
    j.g.seres = [];
    j.jug.p = LUGAR.segundo;
    j.jug.vida = 5;
    expect(avanza(i, j, m)).toBe(i);
    expect(j.enemigos()).toHaveLength(1);
    expect(j.jug.vida).toBe(j.vidaMax());
    m.esquivado = true;
    expect(PASOS[avanza(i, j, m)]!.id).toBe('vencer');
  });
});

it('el contorno del peligro contrasta 3:1 con el filo que lo rodea, en todos los colores', () => {
  const lum = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((t, v, i) => t + v * [0.2126, 0.7152, 0.0722][i]!, 0);
  const contraste = (a: string, b: string) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  for (const paleta of ['normal', 'rojoverde', 'azulamarillo'] as const) for (const altoContraste of [false, true]) {
    const av = avisos({ ...AJUSTES_BASE, paleta, altoContraste });
    expect(contraste(av.peligro, av.tinta)).toBeGreaterThanOrEqual(3);
  }
});

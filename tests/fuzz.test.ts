import { describe, expect, it } from 'vitest';
import { CLASES, defSer } from '../src/datos/catalogo.ts';
import { Azar } from '../src/nucleo/azar.ts';
import { Juego, MAX_CONSUMIBLES, MAX_RELIQUIAS } from '../src/nucleo/motor.ts';
import { esSolido } from '../src/nucleo/rejilla.ts';
import { T, type Accion } from '../src/nucleo/tipos.ts';

/** Una acción cualquiera, casi siempre con sentido pero a veces absurda. */
export function accionAlAzar(j: Juego, a: Azar): Accion {
  if (j.eleccion) return { t: 'elegir', i: a.entero(0, j.eleccion.opciones.length - 1) };
  const g = j.golpeables();
  const r = a.real();
  if (r < 0.03) return { t: 'mover', a: a.entero(0, 440) };
  if (g.length && r < 0.4) return { t: 'golpear', a: a.elige(g).p };
  if (r < 0.55) {
    const i = a.entero(0, j.jug.habilidades.length - 1);
    const h = j.hab(i);
    const l = h.tipo === 'activa' ? j.apuntables(h) : [];
    if (l.length) return { t: 'habilidad', i, a: a.elige(l) };
  }
  if (r < 0.6 && j.jug.consumibles.length) return { t: 'consumir', i: a.entero(0, j.jug.consumibles.length - 1), a: j.jug.p };
  if (r < 0.63) return { t: 'farol', modo: a.elige([0, 1, 2] as const) };
  if (r < 0.68) return { t: 'cauterizar' };
  if (r < 0.7) return { t: 'esperar' };
  if (j.jug.p === j.nivel.salida) return { t: 'bajar' };
  return { t: 'mover', a: j.jug.p + a.elige([-21, 1, 21, -1]) };
}

export function invariantes(j: Juego): void {
  const { jugador: p, nivel: n, seres } = j.g;
  const ok = (c: boolean, m: string) => {
    if (!c) throw new Error(`Invariante rota: ${m} (semilla ${j.g.semilla}, turno ${j.g.turno})`);
  };
  ok(p.vida >= 0 && p.vida <= j.vidaMax(), `vida ${p.vida}/${j.vidaMax()}`);
  ok(p.luz >= 0 && p.luz <= j.luzMax(), `luz ${p.luz}/${j.luzMax()}`);
  ok(Number.isInteger(p.vida), 'vida no entera');
  ok(p.perlas >= 0, 'perlas negativas');
  ok(!(p.luz <= 0 && p.farol > 0), 'farol encendido sin luz');
  ok(p.reliquias.length <= MAX_RELIQUIAS && p.consumibles.length <= MAX_CONSUMIBLES, 'huecos');
  ok(p.escudo >= 0, 'escudo');
  if (j.g.estado === 'jugando') ok(p.vida > 0, 'sin vida pero jugando');
  ok(!esSolido(n.terreno[p.p]!), 'jugador en un muro');
  const sitios = new Set([p.p]);
  for (const s of seres) {
    ok(s.vida > 0 && s.vida <= s.vidaMax, `${s.def} vida ${s.vida}/${s.vidaMax}`);
    ok(!sitios.has(s.p), `dos seres en ${s.p}`);
    sitios.add(s.p);
    ok(!esSolido(n.terreno[s.p]!), `${s.def} en un muro`);
    if (n.terreno[s.p] === T.sima) ok(defSer(s.def).rasgos?.includes('vuela') ?? false, `${s.def} sobre una sima`);
  }
}

describe('fuzzing del motor', () => {
  for (const c of CLASES) {
    it(`${c.id}: acciones al azar sin romper invariantes`, () => {
      let hechas = 0;
      for (let s = 0; hechas < 4000; s++) {
        const a = new Azar(s * 97 + 5);
        const j = Juego.nueva(s, c.id);
        // Vida extra para llegar a plantas profundas y ver más contenido.
        if (s % 2) j.g.ayuda = 0.05;
        for (let k = 0; k < 900 && j.g.estado === 'jugando'; k++) {
          j.actua(accionAlAzar(j, a));
          invariantes(j);
          hechas++;
          // Un atajo hacia abajo de vez en cuando.
          if (s % 2 && k % 60 === 59 && !j.eleccion && !j.jefeVivo() && !j.serEn(j.nivel.salida)) j.jug.p = j.nivel.salida;
        }
      }
    });
  }
  it('guardar y restaurar a mitad de partida no cambia el futuro', () => {
    for (let s = 0; s < 12; s++) {
      const j = Juego.nueva(s, CLASES[s % 6]!.id);
      const a = new Azar(s);
      for (let k = 0; k < 120; k++) j.actua(accionAlAzar(j, a));
      const k2 = new Juego(JSON.parse(JSON.stringify(j.g)));
      const b = new Azar(a.estado);
      for (let k = 0; k < 120; k++) {
        const x = accionAlAzar(j, a);
        expect(accionAlAzar(k2, b)).toEqual(x);
        expect(k2.actua(x)).toEqual(j.actua(x));
      }
      expect(k2.g).toEqual(j.g);
    }
  });
  it('un clon no altera el original', () => {
    const j = Juego.nueva(3, 'medium');
    const a = new Azar(1);
    for (let k = 0; k < 60; k++) j.actua(accionAlAzar(j, a));
    const foto = JSON.stringify(j.g);
    const c = j.clona();
    for (let k = 0; k < 200; k++) c.actua(accionAlAzar(c, a));
    expect(JSON.stringify(j.g)).toBe(foto);
  });
});

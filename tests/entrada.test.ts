import { describe, expect, it } from 'vitest';
import { CLASES, ENEMIGOS } from '../src/datos/catalogo.ts';
import { Juego } from '../src/nucleo/motor.ts';
import { distancia, VECINOS } from '../src/nucleo/rejilla.ts';
import { S, T } from '../src/nucleo/tipos.ts';
import { caminoHasta, exploraPaso, peligrosa } from '../src/ui/exploracion.ts';
import { describeHabilidad } from '../src/datos/textos.ts';
import { C, pon, sala } from './ayudas.ts';
import { fichaCasilla, leeEntorno, narra, rumbo } from '../src/ui/narrador.ts';
import { cifrasReales, previsionDano, previsionGolpe } from '../src/ui/prevision.ts';
import { asigna, ordenDe, ORDENES, sanea, teclaDe, teclaPara, type Mapa } from '../src/ui/teclas.ts';

describe('teclas', () => {
  it('de fábrica no hay conflictos y las flechas mueven', () => {
    expect(new Set(ORDENES.map((o) => o.tecla)).size).toBe(ORDENES.length);
    expect(ordenDe({}, 'arrowup')).toBe('arriba');
    expect(ordenDe({}, 'may+d2')).toBe('con2');
  });
  it('reasignar una tecla ocupada las intercambia', () => {
    const r = asigna({}, 'farol', 'c') as { mapa: Mapa; cambiada: string };
    expect(r.cambiada).toBe('cauterizar');
    expect(ordenDe(r.mapa, 'c')).toBe('farol');
    expect(ordenDe(r.mapa, 'f')).toBe('cauterizar');
    const usadas = ORDENES.map((o) => teclaPara(r.mapa, o.id));
    expect(new Set(usadas).size).toBe(usadas.length);
  });
  it('protege las reservadas y sanea mapas rotos', () => {
    expect(asigna({}, 'farol', 'escape')).toHaveProperty('error');
    expect(asigna({}, 'farol', 'arrowup')).toHaveProperty('error');
    expect(sanea({ farol: 'c', nada: 'z' })).toEqual({});
    expect(sanea({ farol: 'k', nada: 'z' })).toEqual({ farol: 'k' });
  });
  it('los dígitos no dependen de la distribución', () => {
    expect(teclaDe({ key: '"', code: 'Digit2', shiftKey: true })).toBe('may+d2');
    expect(teclaDe({ key: '2', code: 'Numpad2', shiftKey: false })).toBe('d2');
    expect(teclaDe({ key: 'W', code: 'KeyW', shiftKey: true })).toBe('w');
  });
});

describe('caminos', () => {
  it('el camino es contiguo, conocido y sin peligros', () => {
    for (let s = 0; s < 60; s++) {
      const j = Juego.nueva(s, CLASES[s % 6]!.id);
      j.nivel.explorado = j.nivel.terreno.map((t) => (t ? 1 : 0));
      j.g.seres = [];
      const c = caminoHasta(j, j.nivel.salida);
      expect(c).not.toBeNull();
      let p = j.jug.p;
      for (const q of c!) {
        expect(VECINOS[p]).toContain(q);
        expect(peligrosa(j, q)).toBe(false);
        p = q;
      }
      expect(p).toBe(j.nivel.salida);
    }
  });
  it('no propone caminos por lo desconocido', () => {
    const j = Juego.nueva(2, 'farero');
    expect(caminoHasta(j, j.nivel.salida)).toBeNull();
  });
  it('explorar solo recorre la planta sin tocar rasgos ni peligros y siempre termina', () => {
    for (let s = 0; s < 40; s++) {
      const j = Juego.nueva(s, 'farero');
      j.g.seres = [];
      j.nivel.marea = 9999;
      let pasos = 0;
      let e = exploraPaso(j);
      while ('paso' in e) {
        expect(peligrosa(j, e.paso)).toBe(false);
        j.jug.luz = 50;
        j.actua({ t: 'mover', a: e.paso });
        if (++pasos > 900) throw new Error(`no termina (semilla ${s})`);
        // Al llegar a un rasgo se da por visto para seguir.
        e = exploraPaso(j);
        if ('alto' in e && e.alto.startsWith('Has llegado')) {
          for (const r of j.nivel.rasgos) if (distancia(r.p, j.jug.p) === 1) r.usado = true;
          e = exploraPaso(j);
        }
      }
      expect(e.alto).toMatch(/escalera/);
      expect(j.jug.p).toBe(j.nivel.salida);
    }
  });
  it('se detiene con enemigos a la vista', () => {
    const j = Juego.nueva(1, 'farero');
    j.invoca(j.enemigos()[0]!.def, VECINOS[j.jug.p]!.find((q) => j.libre(q))!, 'enemigo', -1);
    j.refresca();
    expect(exploraPaso(j)).toHaveProperty('alto');
  });
});

describe('previsión', () => {
  it('el daño previsto coincide con el real sin crítico', () => {
    let probadas = 0;
    for (let s = 0; s < 80 && probadas < 25; s++) {
      const j = Juego.nueva(s, 'farero');
      const base = j.enemigos()[0];
      const p = VECINOS[j.jug.p]!.find((q) => j.libre(q));
      if (!base || p === undefined) continue;
      const e = j.invoca(base.def, p, 'enemigo', -1)!;
      e.vida = e.vidaMax = 500;
      j.refresca();
      const h = j.hab(0);
      const zona = j.casillas(h, p);
      const pre = previsionDano(j, h, zona, 'habilidad').get(p)!;
      const golpe = previsionGolpe(j, p);
      const primero = (c: Juego) => c.sucesos.find((x) => x.t === 'dano' && x.id === e.id) as { n: number; critico?: boolean; absorbido?: number };
      const a = new Juego(structuredClone(j.g));
      a.actua({ t: 'habilidad', i: 0, a: p });
      const b = new Juego(structuredClone(j.g));
      b.actua({ t: 'golpear', a: p });
      if (!primero(a).critico) expect(primero(a).n).toBe(pre);
      if (!primero(b).critico) expect(primero(b).n).toBe(golpe);
      probadas++;
    }
    expect(probadas).toBeGreaterThan(20);
  });
});

describe('narrador', () => {
  it('orienta con puntos cardinales', () => {
    expect(rumbo(21 * 5 + 5, 21 * 2 + 7)).toBe('3 al norte y 2 al este');
  });
  it('la ficha no revela lo que no se ve', () => {
    const j = Juego.nueva(4, 'farero');
    for (const s of j.enemigos()) {
      const f = fichaCasilla(j, s.p);
      if (j.ve(s) === 0) expect(f.ser).toBeUndefined();
    }
    expect(fichaCasilla(j, j.nivel.salida).titulo).toBe(j.nivel.explorado[j.nivel.salida] ? 'Escalera' : 'Sin explorar');
  });
  it('lee vida, enemigos con dirección y avisa si estás en una zona marcada', () => {
    const j = Juego.nueva(4, 'farero');
    const p = VECINOS[j.jug.p]!.find((q) => j.libre(q))!;
    const e = j.invoca(j.enemigos()[0]!.def, p, 'enemigo', -1)!;
    e.intencion = { tipo: 'habilidad', hab: 0, casillas: [j.jug.p], en: 1, objetivo: -1 };
    j.refresca();
    const t = leeEntorno(j);
    expect(t).toMatch(/Vida \d+ de \d+/);
    expect(t).toMatch(/1 al (norte|sur|este|oeste)/);
    expect(t.includes('zona marcada')).toBe(j.habsDe(e)[0]!.modo === 'fijado');
  });
  it('agrupa el daño y nombra a los caídos', () => {
    const j = Juego.nueva(4, 'farero');
    const l = narra([{ t: 'dano', id: 5, p: 1, n: 3, tipo: 'fisico' }, { t: 'dano', id: 5, p: 1, n: 4, tipo: 'fuego' }, { t: 'muere', id: 6, p: 2, def: 'x' }, { t: 'dano', id: 6, p: 2, n: 9, tipo: 'fisico' }], j, (i) => `Ser${i}`).map((x) => x.texto);
    expect(l).toEqual(['Ser5 pierde 7 de vida.', 'Ser6 cae.']);
  });
  it('los peligros del terreno aparecen en la ficha', () => {
    const j = Juego.nueva(4, 'farero');
    const p = VECINOS[j.jug.p]!.find((q) => j.nivel.terreno[q] === T.suelo && !j.nivel.suelo.some((x) => x.p === q))!;
    j.nivel.superficie[p] = S.fuego;
    j.nivel.supTurnos[p] = 3;
    expect(fichaCasilla(j, p).lineas.join(' ')).toMatch(/Fuego \(3 turnos\)/);
  });
});

describe('previsión y cifras reales', () => {
  const aOscuras = (ids: string[]) => {
    const j = sala('contrabandista');
    j.jug.habilidades = ids.map((id) => ({ id, nivel: 1, recarga: 0 }));
    j.jug.farol = 0;
    j.refresca();
    expect(j.oscuro()).toBe(true);
    // La previsión no cuenta críticos: aquí no puede haberlos.
    const stat = j.stat.bind(j);
    j.stat = (k) => (k === 'critico' ? 0 : stat(k));
    return j;
  };
  const heridas = (f: () => ReturnType<Juego['actua']>) => {
    const m = new Map<number, number>();
    for (const s of f()) if (s.t === 'dano' && s.id >= 0 && s.tipo !== 'veneno' && !s.critico) m.set(s.id, (m.get(s.id) ?? 0) + s.n);
    return m;
  };
  it('Puñalada a un desprevenido: la sorpresa solo dobla el primer daño', () => {
    const j = aOscuras(['con_punalada']);
    const s = pon(j, ENEMIGOS[0]!.id, C + 1, { vida: 500, alerta: 0 });
    j.refresca();
    const h = j.hab(0);
    const pre = previsionDano(j, h, [s.p], 'habilidad').get(s.p);
    const real = heridas(() => j.actua({ t: 'habilidad', i: 0, a: s.p })).get(s.id);
    expect(pre).toBeGreaterThan(0);
    expect(pre).toBe(real);
  });
  it('en zona, el primer herido alerta a los que tiene al lado', () => {
    const j = aOscuras(['con_cuchillos']);
    const l = [C + 1, C + 2, C - 1].map((p) => pon(j, ENEMIGOS[0]!.id, p, { vida: 500, alerta: 0 }));
    j.refresca();
    const zona = j.casillas(j.hab(0), C);
    const pre = previsionDano(j, j.hab(0), zona, 'habilidad');
    const casa = new Map(l.map((s) => [s.p, s.id]));
    const real = heridas(() => j.actua({ t: 'habilidad', i: 0, a: C }));
    expect(pre.size).toBeGreaterThan(1);
    for (const [p, n] of pre) expect(real.get(casa.get(p)!)).toBe(n);
  });
  it('la ficha enseña el coste y la recarga con lo que llevas', () => {
    const j = sala('farero');
    j.jug.habilidades = [{ id: 'far_destello', nivel: 1, recarga: 0 }];
    const base = describeHabilidad('far_destello', 1)[0];
    expect(describeHabilidad('far_destello', 1, cifrasReales(j, j.hab(0)))[0]).toBe(base);
    j.jug.abrigo = 'peto_remachado';
    j.jug.pactos = ['pacto_prisa'];
    j.refresca();
    const c = cifrasReales(j, j.hab(0));
    expect(describeHabilidad('far_destello', 1, c)[0]).toBe('Cuesta 8 de luz y tarda 3 turnos en recargarse.');
    j.actua({ t: 'habilidad', i: 0, a: C + 1 });
    expect(j.jug.luz).toBeLessThanOrEqual(j.luzMax() - c.luz);
    expect(j.jug.habilidades[0]!.recarga).toBe(c.recarga);
  });
  it('la ficha del agua profunda avisa del gasto de luz y del Buzo', () => {
    const j = sala('buzo');
    j.nivel.terreno[C + 1] = T.profunda;
    j.nivel.explorado[C + 1] = 1;
    expect(fichaCasilla(j, C + 1).lineas.join(' ')).toMatch(/gasta 1 de luz.*Buzo.*mientras le quede luz/);
  });
});

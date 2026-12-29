import { describe, expect, it } from 'vitest';
import { CLASES, ENEMIGOS, HABILIDADES, objeto, OBJETOS } from '../src/datos/catalogo.ts';
import { Juego } from '../src/nucleo/motor.ts';
import { distancia, VECINOS } from '../src/nucleo/rejilla.ts';
import { S, T, type Estado } from '../src/nucleo/tipos.ts';
import { caminoHasta, exploraPaso, peligrosa, recogido } from '../src/ui/exploracion.ts';
import { describeHabilidad } from '../src/datos/textos.ts';
import { C, pon, sala } from './ayudas.ts';
import { fichaCasilla, leeEntorno, narra, rumbo } from '../src/ui/narrador.ts';
import { afectaSinApuntar, amenazas, cifrasReales, previsionDano, previsionGolpe, protagonista, zonaPrevista } from '../src/ui/prevision.ts';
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
  it('una orden nueva no tira las teclas que ya se habían cambiado (T137)', () => {
    const g = teclaPara({}, 'golpear');
    const m = sanea({ farol: g });
    expect(m.farol).toBe(g);
    expect(m.golpear).toBeDefined();
    expect(new Set(ORDENES.map((o) => teclaPara(m, o.id))).size).toBe(ORDENES.length);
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
  it('sabe qué se acaba de recoger, para detenerse (T120)', () => {
    const j = sala();
    const id = OBJETOS.find((o) => o.hueco === 'consumible')!.id;
    j.jug.consumibles = [];
    j.jug.luz = 10;
    j.nivel.suelo = [{ p: C + 1, tipo: 'objeto', id }, { p: C + 2, tipo: 'aceite', n: 5 }];
    const da = (p: number) => {
      const antes = j.nivel.suelo;
      return recogido(antes, j, j.actua({ t: 'mover', a: p }));
    };
    expect(da(C + 1)).toBe(objeto(id).nombre);
    expect(da(C + 2)).toBe('aceite');
    expect(da(C + 3)).toBe('');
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
  it('dice de qué viene el daño y calla los estados que ya tenías', () => {
    const j = Juego.nueva(4, 'farero');
    const t = (s: Parameters<typeof narra>[0], previos?: Set<Estado>) => narra(s, j, () => 'Rata', previos).map((x) => x.texto);
    const marea = { t: 'dano', id: -1, p: 1, n: 4, tipo: 'frio', causa: 'la marea' } as const;
    expect(t([marea])).toEqual(['La marea te quita 4.']);
    expect(t([{ ...marea, causa: 'las quemaduras' }])).toEqual(['Las quemaduras te quitan 4.']);
    expect(t([{ ...marea, n: 0, absorbido: 4, causa: 'el vapor' }])).toEqual(['Tu escudo para el golpe del vapor.']);
    const mojado = { t: 'estado', id: -1, p: 1, e: 'mojado' } as const;
    expect(t([mojado, mojado])).toHaveLength(1);
    expect(t([mojado], new Set<Estado>(['mojado']))).toEqual([]);
  });
  it('la caída se cuenta al final, aunque haya señales detrás', () => {
    const j = Juego.nueva(4, 'farero');
    const l = narra([{ t: 'fin', resultado: 'derrota' }, { t: 'dano', id: -1, p: 1, n: 3, tipo: 'fisico' }], j, () => 'x').map((x) => x.texto);
    expect(l).toHaveLength(2);
    expect(l[1]).toMatch(/Has caído/);
  });
  it('los peligros del terreno aparecen en la ficha', () => {
    const j = Juego.nueva(4, 'farero');
    const p = VECINOS[j.jug.p]!.find((q) => j.nivel.terreno[q] === T.suelo && !j.nivel.suelo.some((x) => x.p === q))!;
    j.nivel.superficie[p] = S.fuego;
    j.nivel.supTurnos[p] = 3;
    expect(fichaCasilla(j, p).lineas.join(' ')).toMatch(/Fuego \(3 turnos\)/);
  });
});

describe('amenaza', () => {
  it('manda quien más daño hará, no el más cercano, y se suma lo de todos', () => {
    const j = sala();
    const def = ENEMIGOS.find((e) => e.habilidades[0]!.modo === 'fijado' && !e.rasgos?.length && (e.habilidades[0]!.uso ?? 'atacar') === 'atacar' && e.habilidades[0]!.efectos.some((x) => x.t === 'dano'))!;
    const prepara = (p: number, ataque: number, zona: number[]) => {
      const s = pon(j, def.id, p, { vida: 50, ataque, alerta: 2 });
      s.intencion = { tipo: 'habilidad', hab: 0, casillas: zona, en: 1, objetivo: -1 };
      return s;
    };
    const cerca = prepara(C + 1, 5, [C]);
    const lejos = prepara(C + 3, 30, [C]);
    const otro = prepara(C - 1, 90, [C - 2]);
    j.refresca();
    expect(amenazas(j).map((a) => a.ser.id)).toEqual([lejos.id, cerca.id]);
    expect(protagonista(j)?.id).toBe(lejos.id);
    lejos.intencion.en = 2;
    expect(protagonista(j)?.id).toBe(cerca.id);
    cerca.intencion.casillas = [];
    expect(amenazas(j)).toEqual([]);
    expect([cerca.id, otro.id]).toContain(protagonista(j)?.id);
  });
  it('coincide con lo que pega de verdad quien te sigue', () => {
    const j = sala();
    const stat = j.stat.bind(j);
    j.stat = (k) => (k === 'esquiva' ? 0 : stat(k));
    const def = ENEMIGOS.find((e) => e.conducta === 'cuerpo' && !e.rasgos?.length && e.habilidades.length === 1 && e.habilidades[0]!.modo === 'seguido')!;
    pon(j, def.id, C + 1, { vida: 90, alerta: 2 });
    let vistas = 0;
    for (let k = 0; k < 6; k++) {
      const n = amenazas(j).reduce((x, a) => x + a.dano, 0);
      const v = (j.jug.vida = j.vidaMax());
      j.actua({ t: 'esperar' });
      if (n) vistas++;
      if (n) expect(v - j.jug.vida).toBeGreaterThanOrEqual(n);
    }
    expect(vistas).toBeGreaterThan(0);
  });
  it('el suelo sin nada no tapa la ficha; lo que importa, sí', () => {
    const j = sala();
    expect(fichaCasilla(j, C + 2).banal).toBe(true);
    j.superficie('fuego', [C + 2], 3);
    expect(fichaCasilla(j, C + 2).banal).toBe(false);
  });
});

describe('previsión y cifras reales', () => {
  it('la ficha dice en cifras lo que quita a quien no tiene defensas', () => {
    const j = sala();
    const def = ENEMIGOS.find((e) => !e.rasgos?.length && !e.resiste && !e.armadura)!;
    const s = pon(j, def.id, C + 1, { vida: 500, alerta: 2 });
    for (const id of ['far_destello', 'com_tajo']) {
      j.jug.habilidades = [{ id, nivel: 1, recarga: 0 }];
      const h = j.hab(0);
      const e = h.efectos!.find((x) => x.t === 'dano')!;
      const n = cifrasReales(j, h).dano(e as never);
      expect(n).toBe(previsionDano(j, { ...h, efectos: [e] }, [s.p], 'habilidad').get(s.p));
      expect(describeHabilidad(id, 1, cifrasReales(j, h)).join(' ')).toContain(`: ${n} (`);
    }
  });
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
  // Todo lo que hiere sin apuntar: ahora mismo, dos consumibles y «Rasgar el velo».
  const sueltos = [...OBJETOS.filter((o) => o.hueco === 'consumible'), ...HABILIDADES.filter((h) => h.tipo === 'activa')].filter((x) => afectaSinApuntar(x) && x.efectos!.some((e) => e.t === 'dano'));
  it.each(sueltos.flatMap((x) => [[x.id, 90], [x.id, 5]] as const))('%s con %i de luz: se ve a quién daña y cuánto antes de gastarlo (T111)', (id, luz) => {
    const j = sala('medium');
    const stat = j.stat.bind(j);
    j.stat = (k) => (k === 'critico' ? 0 : stat(k));
    const l = [C + 1, C - 42, C + 4].map((p) => pon(j, ENEMIGOS[0]!.id, p, { vida: 500, alerta: 2, quieto: true }));
    j.jug.luz = luz;
    const cosa = sueltos.find((x) => x.id === id)!;
    const esObjeto = 'hueco' in cosa;
    if (esObjeto) j.jug.consumibles = [id];
    else j.jug.habilidades = [{ id, nivel: 1, recarga: 0 }];
    j.refresca();
    const def = esObjeto ? cosa : j.hab(0);
    const a = cosa.forma === 'casilla' ? C - 1 : C;
    const casillas = j.casillas(def, a);
    const pre = previsionDano(j, def, casillas, esObjeto ? 'consumible' : 'habilidad');
    if (luz === 90) expect(pre.size).toBeGreaterThan(0);
    const zona = zonaPrevista(j, def, casillas);
    for (const p of pre.keys()) expect(zona).toContain(p);
    const real = heridas(() => j.actua(esObjeto ? { t: 'consumir', i: 0, a } : { t: 'habilidad', i: 0, a }));
    expect(l.map((s) => pre.get(s.p) ?? 0)).toEqual(l.map((s) => real.get(s.id) ?? 0));
  });
  it('a oscuras se sabe si van a golpear, pero no quién ni cuánto', () => {
    const j = aOscuras([]);
    const s = pon(j, ENEMIGOS[0]!.id, C + 2, { vida: 50, alerta: 2 });
    j.refresca();
    expect(j.ve(s)).toBe(1);
    const hab = j.habsDe(s).findIndex((h) => h.efectos.some((e) => e.t === 'dano'));
    const lee = (tipo: 'mover' | 'habilidad', en = 1) => {
      s.intencion = { tipo, hab: Math.max(0, hab), casillas: [C], en, objetivo: -1 };
      return `${fichaCasilla(j, s.p).lineas.join(' ')} ${leeEntorno(j)}`;
    };
    expect(lee('habilidad')).toMatch(/va a golpear/);
    expect(lee('habilidad')).not.toContain(ENEMIGOS[0]!.nombre);
    expect(lee('habilidad')).not.toMatch(/\d+ de daño/);
    expect(lee('habilidad', 2)).not.toMatch(/va a golpear/);
    expect(lee('mover')).toMatch(/Sabe que estás aquí/);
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

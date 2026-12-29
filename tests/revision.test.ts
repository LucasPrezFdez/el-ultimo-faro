// Segunda revisión: lo que la interfaz promete coincide con lo que pasa.
import { describe, expect, it } from 'vitest';
import { ALIADOS, CLASES, ENEMIGOS, HABILIDADES, JEFES, OBJETOS } from '../src/datos/catalogo.ts';
import { conArticulo, de, describeEnemigo, describeHabilidad, describeIntencion, describeObjeto, turnosHasta } from '../src/datos/textos.ts';
import { Juego } from '../src/nucleo/motor.ts';
import { distancia } from '../src/nucleo/rejilla.ts';
import { S, T, type Suceso } from '../src/nucleo/tipos.ts';
import { avisoReservas, caminoHasta, enCombate, exploraPaso, quedaPorDescubrir, reservas } from '../src/ui/exploracion.ts';
import { tipoObjeto } from '../src/ui/fichas.ts';
import { anotaHeridas, textoHerida, type Herida } from '../src/ui/historial.ts';
import { fichaCasilla, narra, queIlumina, relativo } from '../src/ui/narrador.ts';
import { amenazas, porQue, preve, preveGolpe, riesgo, soloHiere, textoPrevision } from '../src/ui/prevision.ts';
import { conPunto } from '../src/ui/texto.ts';
import { creaTutorial, LUGAR, memoriaNueva, PASOS } from '../src/ui/tutorial.ts';
import { C, pon, sala } from './ayudas.ts';

const LLANO = ENEMIGOS.find((e) => !e.rasgos?.length && e.conducta === 'cuerpo' && e.habilidades[0]!.modo === 'seguido' && e.habilidades[0]!.forma === 'ser' && (e.habilidades[0]!.uso ?? 'atacar') === 'atacar' && e.habilidades[0]!.efectos.some((x) => x.t === 'dano'))!;
const sinAzar = (j: Juego): Juego => {
  const stat = j.stat.bind(j);
  j.stat = (k) => (k === 'critico' || k === 'esquiva' ? 0 : stat(k));
  return j;
};
const deDano = (s: readonly Suceso[], id: number) => s.flatMap((x) => (x.t === 'dano' && x.id === id ? [x] : []));

describe('previsión con choque, escudo y estados (T243)', () => {
  const lanza = (id: string, prepara: (j: Juego) => ReturnType<typeof pon>) => {
    const j = sinAzar(sala());
    j.jug.habilidades = [{ id, nivel: 1, recarga: 0 }];
    const s = prepara(j);
    j.refresca();
    const h = j.hab(0);
    const a = j.apuntables(h).find((p) => j.casillas(h, p).includes(s.p))!;
    const r = preve(j, h, j.casillas(h, a), 'habilidad').get(s.p)!;
    const l = deDano(j.actua({ t: 'habilidad', i: 0, a }), s.id);
    return { r, vida: l.reduce((n, x) => n + x.n, 0), escudo: l.reduce((n, x) => n + (x.absorbido ?? 0), 0) };
  };
  const empujan = HABILIDADES.filter((h) => h.tipo === 'activa' && h.efectos!.some((e) => e.t === 'empuja') && h.efectos!.some((e) => e.t === 'dano') && !h.efectos!.some((e) => e.t === 'embiste'));
  it.each(empujan.map((h) => h.id))('%s contra un muro cuenta el choque', (id) => {
    const { r, vida } = lanza(id, (j) => {
      j.nivel.terreno[C + 2] = T.muro;
      return pon(j, LLANO.id, C + 1, { vida: 500, alerta: 2, quieto: true });
    });
    expect(r.choque).toBeGreaterThan(0);
    expect(r.vida + r.luego).toBe(vida);
    expect(textoPrevision(r)).toContain(`${r.choque} por el choque`);
  });
  it('separa lo que para el escudo', () => {
    const { r, vida, escudo } = lanza('far_destello', (j) => pon(j, LLANO.id, C + 1, { vida: 500, escudo: 3, alerta: 2, quieto: true }));
    expect([r.vida, r.escudo]).toEqual([vida, escudo]);
    expect(r.escudo).toBe(3);
    expect(textoPrevision(r)).toMatch(/ de vida.*, 3 al escudo/);
  });
  it('suma lo que arderá al empezar su turno', () => {
    const id = HABILIDADES.find((h) => h.tipo === 'activa' && h.forma === 'ser' && h.efectos!.some((e) => e.t === 'dano') && h.efectos!.some((e) => e.t === 'estado' && e.e === 'quemado' && e.prob === undefined))?.id;
    const conFuego = id ?? 'far_destello';
    const { r, vida } = lanza(conFuego, (j) => pon(j, LLANO.id, C + 1, { vida: 500, alerta: 2, estados: id ? [] : [{ e: 'quemado', turnos: 5, pot: 4 }] }));
    expect(r.luego).toBeGreaterThan(0);
    expect(r.vida + r.luego).toBe(vida);
  });
  it('el golpe básico avisa de la muerte y no cambia la partida', () => {
    const j = sinAzar(sala());
    const s = pon(j, LLANO.id, C + 1, { vida: 1, alerta: 2 });
    j.refresca();
    const antes = JSON.stringify(j.g);
    expect(preveGolpe(j, s.p)?.muere).toBe(true);
    expect(JSON.stringify(j.g)).toBe(antes);
    expect(preveGolpe(j, C + 3)).toBeNull();
  });
  it('explica por qué un objetivo mojado recibe otra cifra (T245)', () => {
    const j = sala();
    const s = pon(j, LLANO.id, C + 1, { estados: [{ e: 'mojado', turnos: 3, pot: 0 }] });
    expect(porQue(j, s, [{ t: 'dano', base: 5, tipo: 'fuego' }]).join()).toMatch(/mitad/);
    expect(porQue(j, s, [{ t: 'dano', base: 5, tipo: 'rayo' }]).join()).toMatch(/50 % más/);
  });
});

describe('peligro de muerte (T242)', () => {
  it('avisa cuando lo anunciado gasta vida y escudo, y no antes', () => {
    const j = sinAzar(sala());
    const s = pon(j, LLANO.id, C + 1, { vida: 500, alerta: 2 });
    s.intencion = { tipo: 'habilidad', hab: 0, casillas: [C], en: 1, objetivo: -1 };
    j.refresca();
    const n = amenazas(j)[0]!.dano;
    j.jug.escudo = 2;
    j.jug.vida = n - 1;
    expect(riesgo(j).mata).toBe(false);
    j.jug.vida = n - 2;
    expect(riesgo(j).mata).toBe(true);
    j.actua({ t: 'esperar' });
    expect(j.g.estado).toBe('derrota');
  });
  it('cuenta los tres últimos golpes con ataque, daño y vida que quedaba', () => {
    const j = sinAzar(sala());
    const s = pon(j, LLANO.id, C + 1, { vida: 500, alerta: 2 });
    j.refresca();
    const l: Herida[] = [];
    for (let k = 0; k < 200 && j.g.estado === 'jugando'; k++) {
      const vida = j.jug.vida;
      const x = j.actua({ t: 'esperar' });
      anotaHeridas(l, x, vida, j.g.turno, (id) => (id === s.id ? s.def : undefined));
    }
    expect(j.g.estado).toBe('derrota');
    expect(l).toHaveLength(3);
    const u = l.at(-1)!;
    expect(u.de).toBe(`${LLANO.nombre}, ${LLANO.habilidades[0]!.nombre}`);
    expect(u.n).toBeGreaterThanOrEqual(u.vida);
    expect(l[1]!.vida - l[1]!.n).toBe(u.vida);
    expect(textoHerida(u)).toBe(`${u.de}: ${u.n} de daño con ${u.vida} de vida`);
  });
  it('sin atacante dice de qué viene, y la cura de por medio cuenta', () => {
    const l: Herida[] = [];
    anotaHeridas(l, [{ t: 'cura', id: -1, p: 0, n: 5 }, { t: 'dano', id: -1, p: 0, n: 3, tipo: 'frio', causa: 'la marea' }], 10, 4, () => undefined);
    expect(l).toEqual([{ de: 'La marea', n: 3, escudo: 0, vida: 15, turno: 4 }]);
  });
});

describe('explorar (T241, T244)', () => {
  const conocida = () => {
    const j = sala();
    j.nivel.explorado = j.nivel.terreno.map(() => 1);
    j.nivel.marea = 9999;
    return j;
  };
  it('avisa una vez al cruzar 40 y 20 turnos de marea, y con poca luz', () => {
    const j = conocida();
    j.nivel.marea = j.nivel.turnosAqui + 41;
    const avisos: string[] = [];
    for (let k = 0; k < 30; k++) {
      const antes = reservas(j);
      j.jug.luz = j.luzMax();
      j.actua({ t: 'esperar' });
      const a = avisoReservas(antes, j);
      if (a) avisos.push(a);
    }
    expect(avisos.map((a) => Number(/\d+/.exec(a)))).toEqual([40, 20]);
    const antes = { marea: 9999, luz: 0.26 };
    j.jug.luz = j.luzMax() * 0.24;
    j.nivel.marea = 9999;
    expect(avisoReservas(antes, j)).toMatch(/poca luz/);
    expect(avisoReservas(reservas(j), j)).toBe('');
  });
  it('va al cofre visto antes que a lo desconocido, y al insistir sigue', () => {
    const j = conocida();
    j.nivel.rasgos = [{ tipo: 'cofre', p: C + 5, usado: false }];
    j.nivel.explorado[C - 21 * 2] = 0;
    const e = exploraPaso(j);
    expect(e).toMatchObject({ paso: C + 1, que: 'rasgo' });
    j.jug.p = C + 4;
    j.refresca();
    j.nivel.explorado[C - 21 * 2] = 0;
    const alto = exploraPaso(j);
    expect(alto).toMatchObject({ rasgo: C + 5 });
    expect(exploraPaso(j, new Set([C + 5]))).toMatchObject({ que: 'explorar' });
  });
  it('deja el aceite que no cabe', () => {
    const j = conocida();
    j.nivel.suelo = [{ p: C + 2, tipo: 'aceite', n: 8 }];
    j.jug.luz = j.luzMax() - 7;
    expect(exploraPaso(j)).not.toMatchObject({ que: 'recoger' });
    j.jug.luz = j.luzMax() - 8;
    expect(exploraPaso(j)).toMatchObject({ que: 'recoger' });
  });
  it('quien no te ha descubierto no bloquea, pero no se pasa a su lado', () => {
    const j = conocida();
    const s = pon(j, LLANO.id, C + 5, { alerta: 0 });
    j.refresca();
    expect(j.ve(s)).toBe(2);
    expect(enCombate(j)).toEqual([]);
    for (let k = 0; k < 60; k++) {
      const e = exploraPaso(j);
      if (!('paso' in e)) break;
      expect(distancia(e.paso, s.p)).toBeGreaterThan(2);
      j.jug.p = e.paso;
      j.refresca();
    }
    s.alerta = 2;
    j.jug.p = C;
    j.refresca();
    expect(enCombate(j)).toEqual([s.id]);
    expect(exploraPaso(j)).toHaveProperty('alto');
  });
  it('un enemigo inmóvil que no alcanza tampoco', () => {
    const def = ENEMIGOS.find((e) => e.conducta === 'estatico' && Math.max(...e.habilidades.map((h) => (h.forma === 'nova' ? 0 : h.alcance) + (h.radio ?? 0))) <= 4);
    if (!def) return;
    const j = conocida();
    pon(j, def.id, C + 6, { alerta: 2 });
    j.refresca();
    expect(enCombate(j)).toEqual([]);
  });
  it('distingue no conocer el camino de que no lo haya', () => {
    const j = conocida();
    for (let y = 0; y < 21; y++) j.nivel.explorado[y * 21 + 13] = 0;
    expect(caminoHasta(j, C + 5, true)).toBeNull();
    expect(quedaPorDescubrir(j)).toBe(true);
    for (let y = 0; y < 21; y++) (j.nivel.explorado[y * 21 + 13] = 1), (j.nivel.terreno[y * 21 + 13] = T.muro);
    expect(caminoHasta(j, C + 5, true)).toBeNull();
    expect(quedaPorDescubrir(j)).toBe(false);
  });
});

describe('intenciones y luz (T245, T246)', () => {
  it('quien va lento anuncia el turno en que de verdad golpea', () => {
    for (const paridad of [0, 1]) for (const turnos of [1, 2, 3, 6]) {
      const j = sinAzar(sala());
      j.g.turno = paridad;
      const s = pon(j, LLANO.id, C + 1, { vida: 500, alerta: 2 });
      s.intencion = { tipo: 'habilidad', hab: 0, casillas: [C], en: 1, objetivo: -1 };
      s.estados = [{ e: 'lento', turnos, pot: 0 }];
      j.refresca();
      const n = turnosHasta(j, s);
      expect(describeIntencion(j, s)).toMatch(n > 1 ? /dentro de 2 turnos/ : /próximo turno/);
      let k = 0;
      do k++;
      while (!j.actua({ t: 'esperar' }).some((x) => x.t === 'golpe' && x.de === s.id) && k < 9);
      expect(k).toBe(n);
    }
  });
  it('dice hasta dónde llega el golpe que te sigue', () => {
    const j = sala();
    const s = pon(j, LLANO.id, C + 1, { alerta: 2 });
    s.intencion = { tipo: 'habilidad', hab: 0, casillas: [C], en: 1, objetivo: -1 };
    j.refresca();
    expect(describeIntencion(j, s)).toMatch(LLANO.habilidades[0]!.alcance === 1 ? /si sigues a su lado/ : /a \d+ casillas o menos/);
  });
  it('dice qué te ilumina aunque el farol esté apagado', () => {
    const j = sala();
    expect(queIlumina(j)).toBe('tu farol');
    j.jug.farol = 0;
    j.refresca();
    expect(queIlumina(j)).toBe('');
    j.superficie('resplandor', [C + 1], 5);
    j.refresca();
    expect(queIlumina(j)).toBe('un resplandor');
    j.nivel.superficie[C + 1] = S.nada;
    j.nivel.rasgos = [{ tipo: 'fanal', p: C + 3, usado: true }];
    j.refresca();
    expect(queIlumina(j)).toBe('un fanal');
  });
  it('la bitácora no nombra a quien aparece sin luz', () => {
    const j = sala();
    j.jug.farol = 0;
    const s = pon(j, LLANO.id, C + 6, { alerta: 2 });
    j.refresca();
    const lee = () => narra([{ t: 'aparece', id: s.id, p: s.p, def: s.def }], j, () => 'algo').map((x) => x.texto).join();
    expect(lee()).not.toContain(LLANO.nombre);
    j.jug.farol = 2;
    j.refresca();
    expect(lee()).toContain(LLANO.nombre);
  });
});

describe('gastar en vacío (T247)', () => {
  it('solo pide confirmar lo que nada más sirve para herir', () => {
    expect(soloHiere({ efectos: [{ t: 'dano', base: 3 }, { t: 'estado', e: 'cegado', turnos: 1 }] })).toBe(true);
    expect(soloHiere({ efectos: [{ t: 'dano', base: 3 }, { t: 'superficie', s: 'fuego', turnos: 3 }] })).toBe(false);
    expect(soloHiere({ efectos: [{ t: 'dano', base: 3 }, { t: 'escudo', n: 3 }] })).toBe(false);
    expect(soloHiere({ efectos: [{ t: 'cura', n: 3 }] })).toBe(false);
  });
});

describe('anuncios y textos (T249, T250)', () => {
  it('las posiciones se dicen con palabras', () => {
    expect(relativo(C, C - 1)).toBe('una casilla a la izquierda');
    expect(relativo(C, C + 2 - 21)).toBe('dos casillas a la derecha y una arriba');
    expect(relativo(C, C + 42)).toBe('dos casillas abajo');
    expect(relativo(C, C)).toBe('tu casilla');
  });
  it('los nombres llevan su artículo y se contraen', () => {
    const l = (n: string) => [conArticulo(n), de(conArticulo(n))];
    expect(l('Fogonero')).toEqual(['el Fogonero', 'del Fogonero']);
    expect(l('Bobina')).toEqual(['la Bobina', 'de la Bobina']);
    expect(l('Vigía hueco')).toEqual(['el Vigía hueco', 'del Vigía hueco']);
    expect(l('Manos del pecio')).toEqual(['las Manos del pecio', 'de las Manos del pecio']);
    expect(l('El Ama de Llaves')).toEqual(['el Ama de Llaves', 'del Ama de Llaves']);
    expect(l('Rey de los Cimientos')).toEqual(['el Rey de los Cimientos', 'del Rey de los Cimientos']);
    expect(l('Madreperla')).toEqual(['Madreperla', 'de Madreperla']);
    for (const e of [...ENEMIGOS, ...JEFES, ...ALIADOS]) expect(conArticulo(e.nombre), e.nombre).toMatch(/^(el|la|las) |^Madreperla$/);
  });
  it('la bitácora cuenta con artículo y concuerda', () => {
    const j = sala();
    const lee = (s: Suceso[], quien = 'el Fogonero') => narra(s, j, () => quien).map((x) => x.texto).join(' ');
    const golpe: Suceso = { t: 'golpe', de: 3, a: C, casillas: [C] };
    expect(lee([golpe, { t: 'dano', id: -1, p: C, n: 0, absorbido: 4, tipo: 'fisico', causa: 'Fogonero' }])).toBe('Tu escudo para el golpe del Fogonero.');
    expect(lee([golpe, { t: 'dano', id: -1, p: C, n: 5, tipo: 'fisico', causa: 'Fogonero' }])).toBe('El Fogonero te quita 5.');
    expect(lee([golpe, { t: 'dano', id: -1, p: C, n: 5, tipo: 'fisico', causa: 'Manos del pecio' }], 'las Manos del pecio')).toBe('Las Manos del pecio te quitan 5.');
  });
  it('ningún texto dobla el punto ni mezcla «habilidades» con «talentos»', () => {
    const todo = [...HABILIDADES.flatMap((h) => describeHabilidad(h.id)), ...OBJETOS.flatMap((o) => describeObjeto(o.id)), ...[...ENEMIGOS, ...JEFES].flatMap((e) => describeEnemigo(e.id)), ...PASOS.flatMap((p) => [p.texto((o) => o, true), p.texto((o) => o, false)])];
    for (const t of todo) {
      expect(t).not.toMatch(/\.\.|habilidad|Mientras acabas|\bde el\b|\ba el\b/);
      expect(conPunto(t)).toBe(t);
    }
    expect(conPunto('No estás en la escalera')).toBe('No estás en la escalera.');
  });
  it('la rareza concuerda con el tipo de objeto', () => {
    expect(tipoObjeto({ hueco: 'reliquia', rareza: 'raro' })).toBe('Reliquia, rara');
    expect(tipoObjeto({ hueco: 'arma', rareza: 'epico' })).toBe('Arma, épica');
    expect(tipoObjeto({ hueco: 'farol', rareza: 'raro' })).toBe('Farol, raro');
  });
  it('en el tutorial el cascote cuenta el escudo y el cofre se ve al pedirlo', () => {
    const j = creaTutorial();
    const m = memoriaNueva();
    j.jug.escudo = 4;
    PASOS.find((p) => p.id === 'cauterizar')!.alEntrar!(j, m);
    expect(j.jug.escudo).toBe(0);
    expect(m.sucesos[0]).toMatchObject({ t: 'dano', absorbido: 4 });
    expect(fichaCasilla(j, LUGAR.cofre).titulo).toBe('Sin explorar');
    PASOS.find((p) => p.id === 'cofre')!.alEntrar!(j, m);
    expect(fichaCasilla(j, LUGAR.cofre).titulo).toBe('Cofre');
  });
  it('en partidas de verdad nada se anuncia con dos puntos seguidos', () => {
    for (let i = 0; i < 6; i++) {
      const j = Juego.nueva(i, CLASES[i]!.id, 0.3);
      for (let k = 0; k < 40 && j.g.estado === 'jugando'; k++) {
        const s = j.actua(j.eleccion ? { t: 'elegir', i: 0 } : { t: 'mover', a: j.jug.p + [1, 21, -1, -21][k % 4]! });
        for (const x of narra(s, j, () => 'algo')) expect(x.texto).not.toMatch(/\.\.|undefined| {2}/);
      }
    }
  });
});

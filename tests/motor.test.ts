import { describe, expect, it } from 'vitest';
import { ENEMIGOS, HABILIDADES, habilidad, JEFES, OBJETOS, RASGOS_ELITE } from '../src/datos/catalogo.ts';
import { AJUSTE, EQ } from '../src/nucleo/equilibrio.ts';
import { habilidadNivel, Juego, MAX_CONSUMIBLES } from '../src/nucleo/motor.ts';
import { planifica } from '../src/nucleo/ia.ts';
import { Azar } from '../src/nucleo/azar.ts';
import { generaPlanta } from '../src/nucleo/mapa.ts';
import { distancia, enP, rombo, VECINOS } from '../src/nucleo/rejilla.ts';
import { LADO, S, T, type Condicion, type Efecto, type Estado, type Momento } from '../src/nucleo/tipos.ts';
import { C, pon, sala } from './ayudas.ts';

/** Un enemigo corriente sin rasgos ni resistencias que falseen las cuentas. */
const SIMPLE = ENEMIGOS.find((e) => !e.rasgos?.length && !e.resiste && !e.armadura && e.conducta === 'cuerpo')!.id;
const este = C + 1;
const invalida = (s: { t: string }[]) => s.some((x) => x.t === 'invalida');
const ctx = (casillas: number[]) => ({ autor: -1, origen: C, casillas, fuente: 'habilidad' as const });

describe('moverse, esperar y bajar', () => {
  it('las acciones inválidas no gastan turno', () => {
    const j = sala();
    const t = j.g.turno;
    for (const a of [{ t: 'mover', a: C + 2 }, { t: 'golpear', a: este }, { t: 'bajar' }, { t: 'cauterizar' }, { t: 'habilidad', i: 9, a: C }, { t: 'consumir', i: 9, a: C }] as const) expect(invalida(j.actua(a))).toBe(true);
    j.nivel.terreno[este] = T.muro;
    expect(invalida(j.actua({ t: 'mover', a: este }))).toBe(true);
    expect(j.g.turno).toBe(t);
    j.actua({ t: 'esperar' });
    expect(j.g.turno).toBe(t + 1);
  });
  it('bajar cambia de planta, da luz y ofrece talento', () => {
    const j = sala();
    j.jug.p = j.nivel.salida;
    j.jug.luz = 40;
    j.actua({ t: 'bajar' });
    expect(j.nivel.piso).toBe(1);
    expect(j.jug.luz).toBe(40 + EQ.luzAlBajar);
    expect(j.eleccion?.tipo).toBe('talento');
    expect(new Set(j.eleccion!.opciones.map((o) => o.ref?.id ?? o.texto)).size).toBe(j.eleccion!.opciones.length);
    expect(j.eleccion!.opciones).toHaveLength(4);
  });
  it('caer por una sima baja una planta con daño y sin talento', () => {
    const j = sala();
    j.nivel.terreno[este] = T.sima;
    const v = j.jug.vida;
    j.actua({ t: 'mover', a: este });
    expect(j.nivel.piso).toBe(1);
    expect(j.jug.vida).toBeLessThan(v);
    expect(j.eleccion).toBeNull();
  });
  it('tras cualquier paso, lo contiguo queda explorado', () => {
    const j = Juego.nueva(100005, 'buzo');
    for (let k = 0; k < 40 && !j.eleccion; k++) {
      const q = [-LADO, 1, LADO, -1].map((d) => j.jug.p + d).find((p) => j.libre(p));
      if (q) j.actua({ t: 'mover', a: q });
      for (const p of rombo(j.jug.p, 1)) expect(j.nivel.explorado[p]).toBe(1);
    }
  });
});

describe('luz', () => {
  it('golpear gasta 1 y sin luz pega la mitad', () => {
    const j = sala('buzo');
    const s = pon(j, SIMPLE, este, { vida: 500, quieto: true });
    j.actua({ t: 'farol', modo: 1 });
    j.jug.luz = 50;
    j.actua({ t: 'golpear', a: este });
    const d = 500 - s.vida;
    expect(d).toBe(6);
    expect(j.jug.luz).toBe(50 - 1 - 0.25);
    j.jug.luz = 0;
    j.actua({ t: 'golpear', a: este });
    // Sin luz: mitad por falta de luz (el enemigo ya está alerta, no hay sorpresa).
    expect(500 - d - s.vida).toBe(3);
  });
  it('los tres modos cumplen radio, gasto y detección', () => {
    const j = sala();
    for (const m of [2, 1, 0] as const) {
      j.jug.farol = m;
      j.cambiaVision();
      const r = EQ.farolRadio[m]!;
      expect(j.vision().luz[C + r]).toBe(m ? 1 : 0);
      expect(j.vision().luz[C + r + 1]).toBe(0);
      const l = j.jug.luz;
      j.actua({ t: 'esperar' });
      expect(l - j.jug.luz).toBeCloseTo(EQ.farolGasto[m]!, 6);
    }
    const l = j.jug.luz;
    const t = j.g.turno;
    j.actua({ t: 'farol', modo: 2 });
    expect(j.g.turno).toBe(t);
    expect(j.jug.luz).toBe(l - 1);
  });
  it('quedarse sin luz apaga el farol', () => {
    const j = sala();
    j.jug.luz = 0.5;
    j.actua({ t: 'esperar' });
    expect(j.jug.farol).toBe(0);
    expect(j.oscuro()).toBe(true);
  });
  it('cauterizar cambia luz por vida', () => {
    const j = sala();
    j.jug.vida = 10;
    j.jug.farol = 0;
    j.cambiaVision();
    const l = j.jug.luz;
    j.actua({ t: 'cauterizar' });
    expect(j.jug.luz).toBe(l - EQ.cauterizaLuz);
    expect(j.jug.vida).toBe(10 + Math.round(j.curaCauterizar()));
    j.jug.luz = EQ.cauterizaLuz - 1;
    expect(invalida(j.actua({ t: 'cauterizar' }))).toBe(true);
  });
  it('un muro corta la luz y la tinta corta la vista', () => {
    const j = sala();
    j.nivel.terreno[C + 2] = T.muro;
    j.nivel.superficie[C - 2] = S.tinta;
    j.nivel.supTurnos[C - 2] = 9;
    j.cambiaVision();
    expect(j.vision().luz[C + 3]).toBe(0);
    expect(j.vision().ve[C - 3]).toBe(0);
    j.nivel.terreno[C + 2] = T.cristal;
    j.cambiaVision();
    expect(j.vision().luz[C + 3]).toBe(1);
  });
  it('fuego, resplandor y fanales iluminan sin farol', () => {
    const j = sala();
    j.jug.farol = 0;
    j.superficie('fuego', [C + 5], 5);
    j.superficie('resplandor', [C - 5], 5);
    expect(j.vision().luz[C + 7]).toBe(1);
    expect(j.vision().luz[C - 6]).toBe(1);
    j.nivel.rasgos.push({ tipo: 'fanal', p: este, usado: false });
    j.jug.luz = 10;
    j.actua({ t: 'mover', a: este });
    expect(j.nivel.rasgos[0]!.usado).toBe(true);
    expect(j.jug.luz).toBe(10 + EQ.luzFanal);
    expect(j.oscuro()).toBe(false);
  });
  it('a oscuras se recibe más daño; la contrabandista no', () => {
    for (const [c, f] of [['farero', EQ.danoOscuro], ['contrabandista', 1]] as const) {
      const j = sala(c);
      j.jug.farol = 0;
      j.cambiaVision();
      // Su armadura a oscuras se mide aparte: aquí solo cuenta el multiplicador.
      expect(j.danoAlJugador(20, 'fisico', { golpe: true })).toBe(Math.round(20 * f) - j.stat('armadura'));
    }
  });
  it('a oscuras se dobla el golpe al desprevenido', () => {
    const j = sala('buzo');
    const s = pon(j, SIMPLE, este, { vida: 90, alerta: 0 });
    expect(j.danoPrevisto(s, 10, 'fisico', 'golpe')).toBe(Math.round(10 * AJUSTE.buzo.dano));
    j.jug.farol = 0;
    j.cambiaVision();
    // Recién apagado aún no sorprende: hace falta un turno a oscuras.
    expect(j.danoPrevisto(s, 10, 'fisico', 'golpe')).toBe(Math.round(10 * AJUSTE.buzo.dano));
    j.jug.cont.vista = 1;
    expect(j.danoPrevisto(s, 10, 'fisico', 'golpe')).toBe(Math.round(10 * EQ.golpeDesprevenido * AJUSTE.buzo.dano));
    // Y solo a uno: contra varios a la vez no hay sorpresa.
    expect(j.danoPrevisto(s, 10, 'fisico', 'habilidad', false, true)).toBe(Math.round(10 * AJUSTE.buzo.dano));
    s.alerta = 2;
    expect(j.danoPrevisto(s, 10, 'fisico', 'golpe')).toBe(Math.round(10 * AJUSTE.buzo.dano));
  });
  it('a oscuras el botín es mejor y solo entonces salen objetos abisales', () => {
    const j = sala();
    const valor = { comun: 0, raro: 1, epico: 2, abisal: 2 };
    const r = new Map(OBJETOS.map((o) => [o.id, o.rareza]));
    const tira = (osc: boolean) => Array.from({ length: 600 }, () => r.get(j.eligeObjeto(null, osc))!);
    const luz = tira(false);
    const osc = tira(true);
    const m = (l: (keyof typeof valor)[]) => l.reduce((a, x) => a + valor[x], 0) / l.length;
    expect(luz).not.toContain('abisal');
    expect(m(osc)).toBeGreaterThan(m(luz) + 0.12);
  });
});

describe('daño', () => {
  it('armadura, marcado, mojado, frágil y perforante con valores exactos', () => {
    const j = sala('buzo');
    const base = 10 * AJUSTE.buzo.dano;
    const s = pon(j, SIMPLE, este, { vida: 90 });
    s.armadura = 3;
    expect(j.danoPrevisto(s, 10, 'fisico', 'golpe')).toBe(Math.round(base - 3));
    expect(j.danoPrevisto(s, 10, 'fisico', 'golpe', true)).toBe(Math.round(base));
    expect(j.danoPrevisto(s, 10, 'veneno', 'golpe')).toBe(Math.round(base));
    j.pon(s, 'fragil', 3);
    expect(j.danoPrevisto(s, 10, 'fisico', 'golpe')).toBe(Math.round(base));
    j.pon(s, 'marcado', 3, 50);
    expect(j.danoPrevisto(s, 10, 'fisico', 'golpe')).toBe(Math.round(base * 1.5));
    j.quita(s, 'marcado');
    j.pon(s, 'mojado', 3);
    expect(j.danoPrevisto(s, 10, 'rayo', 'golpe')).toBe(Math.round(base * 1.5));
    expect(j.danoPrevisto(s, 10, 'fuego', 'golpe')).toBe(5);
  });
  it('el escudo absorbe antes que la vida', () => {
    const j = sala();
    j.jug.farol = 1;
    j.jug.escudo = 5;
    const v = j.jug.vida;
    j.hiereJugador(8, 'veneno', 'prueba', -2);
    expect(j.jug.escudo).toBe(0);
    expect(j.jug.vida).toBe(v - 3);
  });
  it('morir registra la causa y termina la partida', () => {
    const j = sala();
    j.hiereJugador(999, 'fisico', 'una prueba', -2);
    expect(j.g.estado).toBe('derrota');
    expect(j.g.causa).toBe('una prueba');
    expect(invalida(j.actua({ t: 'esperar' }))).toBe(true);
  });
  it('vencer en la última planta y bajar es la victoria', () => {
    const j = sala();
    j.nivel.piso = 14;
    j.jug.p = j.nivel.salida;
    j.actua({ t: 'bajar' });
    expect(j.g.estado).toBe('victoria');
  });
  it('la reliquia o pasiva que evita la muerte salta una sola vez', () => {
    const j = sala('medium');
    j.jug.habilidades.push({ id: 'med_umbral', nivel: 1, recarga: 0 });
    j.refresca();
    j.hiereJugador(999, 'fisico', 'x', -2);
    expect(j.g.estado).toBe('jugando');
    expect(j.jug.vida).toBeGreaterThan(5);
    j.hiereJugador(999, 'fisico', 'x', -2);
    expect(j.g.estado).toBe('derrota');
  });
});

describe('estados', () => {
  const casos: [Estado, (j: Juego) => void][] = [
    ['quemado', (j) => expect(j.jug.vida).toBe(40 - 4)],
    ['veneno', (j) => expect(j.jug.vida).toBe(40 - 4)],
    ['regenera', (j) => expect(j.jug.vida).toBe(44)],
  ];
  for (const [e, comprueba] of casos) {
    it(`${e} actúa cada turno y termina`, () => {
      const j = sala('buzo');
      j.jug.vida = 40;
      j.pon(j.jug, e, 1, 4);
      j.actua({ t: 'esperar' });
      comprueba(j);
      expect(j.tiene(j.jug, e)).toBe(false);
      const v = j.jug.vida;
      j.actua({ t: 'esperar' });
      expect(j.jug.vida).toBe(v);
    });
  }
  it('sangrado hiere al moverse, no al esperar', () => {
    const j = sala();
    j.pon(j.jug, 'sangrado', 5, 3);
    const v = j.jug.vida;
    j.actua({ t: 'esperar' });
    expect(j.jug.vida).toBe(v);
    j.actua({ t: 'mover', a: este });
    expect(j.jug.vida).toBeLessThan(v);
  });
  it('raíces impide moverse y lento impide dos pasos seguidos', () => {
    const j = sala();
    j.pon(j.jug, 'raices', 2);
    expect(invalida(j.actua({ t: 'mover', a: este }))).toBe(true);
    j.quita(j.jug, 'raices');
    j.pon(j.jug, 'lento', 9);
    j.actua({ t: 'mover', a: este });
    expect(invalida(j.actua({ t: 'mover', a: este + 1 }))).toBe(true);
    j.actua({ t: 'esperar' });
    expect(invalida(j.actua({ t: 'mover', a: este + 1 }))).toBe(false);
  });
  it('aturdido pierde el turno', () => {
    const j = sala();
    j.pon(j.jug, 'aturdido', 1);
    const t = j.g.turno;
    j.actua({ t: 'esperar' });
    expect(j.g.turno).toBe(t + 2);
  });
  it('agua apaga el fuego y furia, coraza y frágil cambian las cifras', () => {
    const j = sala('buzo');
    const s = pon(j, SIMPLE, este, { vida: 50 });
    j.pon(s, 'quemado', 5, 2);
    j.pon(s, 'mojado', 3);
    expect(j.tiene(s, 'quemado')).toBe(false);
    const a = j.ataque();
    j.pon(j.jug, 'furia', 2, 4);
    expect(j.ataque()).toBe(a + 4);
    const ar = j.armadura();
    j.pon(j.jug, 'coraza', 2, 3);
    expect(j.armadura()).toBe(ar + 3);
    j.pon(j.jug, 'fragil', 2);
    expect(j.armadura()).toBe(0);
  });
  it('espejo devuelve el golpe y se gasta', () => {
    const j = sala();
    const s = pon(j, SIMPLE, este, { vida: 50 });
    j.pon(j.jug, 'espejo', 5);
    const v = j.jug.vida;
    j.hiereJugador(9, 'fisico', 'x', s.id, { golpe: true });
    expect(j.jug.vida).toBe(v);
    expect(s.vida).toBe(41);
    expect(j.tiene(j.jug, 'espejo')).toBe(false);
  });
  it('oculto se rompe al golpear', () => {
    const j = sala();
    pon(j, SIMPLE, este, { vida: 50, quieto: true });
    j.pon(j.jug, 'oculto', 9);
    j.actua({ t: 'golpear', a: este });
    expect(j.tiene(j.jug, 'oculto')).toBe(false);
  });
});

describe('efectos', () => {
  it('empujar desplaza y chocar hiere', () => {
    const j = sala();
    const s = pon(j, SIMPLE, este, { vida: 50 });
    j.aplica([{ t: 'empuja', n: 2 }], ctx([este]));
    expect(s.p).toBe(C + 3);
    expect(s.vida).toBe(50);
    j.nivel.terreno[C + 4] = T.muro;
    j.aplica([{ t: 'empuja', n: 2 }], ctx([C + 3]));
    expect(s.p).toBe(C + 3);
    expect(s.vida).toBe(46);
  });
  it('empujar a una sima elimina a quien no vuela', () => {
    const j = sala();
    pon(j, SIMPLE, este, { vida: 500 });
    j.nivel.terreno[C + 2] = T.sima;
    j.aplica([{ t: 'empuja', n: 1 }], ctx([este]));
    expect(j.enemigos()).toHaveLength(0);
    expect(j.g.marcas.bajas).toBe(1);
  });
  it('atraer deja al objetivo pegado, nunca encima', () => {
    const j = sala();
    const s = pon(j, SIMPLE, C + 4, { vida: 50 });
    j.aplica([{ t: 'atrae', n: 9 }], ctx([C + 4]));
    expect(s.p).toBe(este);
  });
  it('embestir, retroceder, teleportar e intercambiar mueven al autor', () => {
    const j = sala();
    const s = pon(j, SIMPLE, C + 4, { vida: 50 });
    j.aplica([{ t: 'embiste' }], ctx([C + 4]));
    expect(j.jug.p).toBe(C + 3);
    j.aplica([{ t: 'retrocede', n: 2 }], ctx([C + 4]));
    expect(j.jug.p).toBe(este);
    j.aplica([{ t: 'intercambia' }], ctx([C + 4]));
    expect([j.jug.p, s.p]).toEqual([C + 4, este]);
    j.aplica([{ t: 'teleporta' }], ctx([C - 3]));
    expect(j.jug.p).toBe(C - 3);
  });
  it('cura, escudo, luz, perlas, recarga, mejora, revela y quita', () => {
    const j = sala();
    j.jug.vida = 10;
    j.jug.luz = 10;
    j.jug.habilidades[0]!.recarga = 5;
    j.pon(j.jug, 'veneno', 5, 1);
    const perlas = j.jug.perlas;
    const e: Efecto[] = [{ t: 'cura', n: 7 }, { t: 'escudo', n: 4 }, { t: 'luz', n: 6 }, { t: 'perlas', n: 3 }, { t: 'recarga', n: 2 }, { t: 'mejoraGolpe', pct: 50 }, { t: 'revela' }, { t: 'quita', e: 'malos', a: 'yo' }];
    j.aplica(e, ctx([C]));
    expect(j.jug).toMatchObject({ vida: 17, escudo: 4, luz: 16, perlas: perlas + 3, mejoraGolpe: 50, estados: [] });
    expect(j.jug.habilidades[0]!.recarga).toBe(3);
    expect(j.nivel.explorado[enP(4, 4)]).toBe(1);
    j.aplica([{ t: 'apagaLuz', n: 5 }], ctx([C]));
    expect(j.jug.luz).toBe(11);
  });
  it('dormir hace perder la alerta e invocar crea aliados temporales', () => {
    const j = sala();
    const s = pon(j, SIMPLE, C + 3, { vida: 50 });
    j.aplica([{ t: 'duerme', radio: 4 }], ctx([C]));
    expect(s.alerta).toBe(0);
    j.g.seres = [];
    j.aplica([{ t: 'invoca', id: 'ahogado', n: 1, turnos: 3 }], ctx([C + 2]));
    expect(j.g.seres[0]).toMatchObject({ bando: 'aliado', p: C + 2 });
    for (let k = 0; k < 3; k++) j.actua({ t: 'esperar' });
    expect(j.g.seres).toHaveLength(0);
  });
  it('robo de vida y turno extra', () => {
    const j = sala('medium');
    j.g.seres = [];
    j.jug.vida = 10;
    const roto = pon(j, SIMPLE, este, { vida: 50, quieto: true });
    j.aplica([{ t: 'dano', base: 10, tipo: 'sombra', robo: 50 }], ctx([este]));
    expect(roto.vida).toBeLessThanOrEqual(40);
    expect(j.jug.vida).toBe(10 + Math.round((50 - roto.vida) / 2));
    j.jug.habilidades.push({ id: 'com_esquive', nivel: 1, recarga: 0 });
    const t = j.g.turno;
    j.actua({ t: 'habilidad', i: 2, a: C - 2 });
    expect(j.jug.p).toBe(C - 2);
    expect(j.g.turno).toBe(t);
    expect(j.impedimento(2)).toMatch(/Recargando/);
  });
});

describe('superficies y terreno', () => {
  it('el fuego prende el aceite contiguo en cadena', () => {
    const j = sala();
    j.superficie('aceite', [C + 2, C + 3, C + 4], 20);
    j.superficie('fuego', [C + 2], 3);
    expect([2, 3, 4].map((k) => j.nivel.superficie[C + k])).toEqual([S.fuego, S.fuego, S.fuego]);
  });
  it('el fuego no prende en el agua', () => {
    const j = sala();
    j.nivel.terreno[este] = T.agua;
    j.superficie('fuego', [este], 3);
    expect(j.nivel.superficie[este]).toBe(S.nada);
  });
  it('pisar fuego quema salvo a la pirotécnica; las esporas envenenan', () => {
    for (const [c, arde] of [['farero', true], ['pirotecnica', false]] as const) {
      const j = sala(c);
      j.superficie('fuego', [este], 9);
      j.actua({ t: 'mover', a: este });
      expect(j.tiene(j.jug, 'quemado')).toBe(arde);
    }
    const j = sala();
    j.superficie('esporas', [este], 9);
    j.actua({ t: 'mover', a: este });
    expect(j.tiene(j.jug, 'veneno')).toBe(true);
  });
  it('el vapor sale cada 6 turnos en las casillas anunciadas', () => {
    const j = sala();
    j.nivel.bioma = 'maquinas';
    j.nivel.terreno[C] = T.vapor;
    let golpes = 0;
    for (let k = 0; k < 12; k++) {
      const avisa = Juego.vaporEn(C, j.nivel.turnosAqui + 1);
      const v = j.jug.vida;
      j.actua({ t: 'esperar' });
      expect(j.jug.vida < v).toBe(avisa);
      if (avisa) golpes++;
    }
    expect(golpes).toBe(2);
  });
  it('la marea empieza a su hora, avanza y acaba también con el buzo', () => {
    const j = Juego.nueva(4, 'buzo');
    j.g.seres = [];
    j.nivel.turnosAqui = j.nivel.marea - 2;
    j.actua({ t: 'esperar' });
    expect(j.nivel.inundadas).toBe(0);
    j.actua({ t: 'esperar' });
    expect(j.nivel.inundadas).toBe(EQ.mareaRitmo);
    for (let k = 0; k < 600 && j.g.estado === 'jugando'; k++) {
      j.g.seres = [];
      j.actua({ t: 'esperar' });
    }
    expect(j.g.causa).toBe('la marea');
  });
});

describe('condiciones', () => {
  const arma: Partial<Record<Condicion, (j: Juego) => void>> = {
    oscuro: (j) => { j.jug.farol = 0; j.cambiaVision(); j.actua({ t: 'esperar' }); },
    iluminado: () => {},
    plena: () => {},
    vidaBaja: (j) => { j.jug.vida = 5; },
    vidaAlta: () => {},
    luzBaja: (j) => { j.jug.luz = 5; },
    luzAlta: () => {},
    enAgua: (j) => { j.nivel.terreno[C] = T.agua; },
    rodeado: (j) => { pon(j, SIMPLE, C - 1); },
    sinPegados: (j) => { j.g.seres[0]!.p = C + 3; },
    quieto: () => {},
    acabaDeMoverse: (j) => { j.jug.movido = true; },
    escudado: (j) => { j.jug.escudo = 3; },
    conAliado: (j) => { pon(j, 'anima', C - 2, { bando: 'aliado' }); },
    objQuemado: (j) => j.pon(j.g.seres[0]!, 'quemado', 2, 1),
    objMojado: (j) => j.pon(j.g.seres[0]!, 'mojado', 2),
    objEnvenenado: (j) => j.pon(j.g.seres[0]!, 'veneno', 2, 1),
    objControlado: (j) => j.pon(j.g.seres[0]!, 'raices', 2),
    objMarcado: (j) => j.pon(j.g.seres[0]!, 'marcado', 2, 10),
    objHerido: (j) => { j.g.seres[0]!.vida = 5; },
    objIleso: () => {},
    objDesprevenido: (j) => { j.g.seres[0]!.alerta = 0; },
    objLejos: (j) => { j.g.seres[0]!.p = C + 4; },
    objIluminado: () => {},
  };
  const deInicio = new Set<Condicion>(['iluminado', 'plena', 'vidaAlta', 'luzAlta', 'quieto', 'objIleso', 'objIluminado']);
  for (const [c, prepara] of Object.entries(arma) as [Condicion, (j: Juego) => void][]) {
    it(c, () => {
      const j = sala();
      const s = pon(j, SIMPLE, este, { vida: 50 });
      expect(j.cumple(c, s)).toBe(deInicio.has(c));
      prepara(j);
      expect(j.cumple(c, s)).toBe(true);
    });
  }
});

describe('gatillos', () => {
  const casos: Partial<Record<Momento, (j: Juego) => void>> = {
    golpear: (j) => { pon(j, SIMPLE, este, { vida: 90, quieto: true }); j.actua({ t: 'golpear', a: este }); },
    matar: (j) => { pon(j, SIMPLE, este, { vida: 1, quieto: true }); j.actua({ t: 'golpear', a: este }); },
    recibir: (j) => { const s = pon(j, SIMPLE, este, { vida: 90, quieto: true }); j.hiereJugador(9, 'fisico', 'x', s.id, { golpe: true }); },
    turno: (j) => { j.actua({ t: 'esperar' }); },
    bajar: (j) => { j.jug.p = j.nivel.salida; j.actua({ t: 'bajar' }); },
    habilidad: (j) => { j.actua({ t: 'habilidad', i: 1, a: C }); },
    cauterizar: (j) => { j.jug.vida = 20; j.actua({ t: 'cauterizar' }); },
    mover: (j) => { j.actua({ t: 'mover', a: este }); },
    cofre: (j) => { j.nivel.rasgos.push({ tipo: 'cofre', p: este, usado: false }); j.actua({ t: 'mover', a: este }); },
    fanal: (j) => { j.nivel.rasgos.push({ tipo: 'fanal', p: este, usado: false }); j.actua({ t: 'mover', a: este }); },
    consumir: (j) => { j.actua({ t: 'consumir', i: 0, a: C }); },
    encender: (j) => { j.actua({ t: 'farol', modo: 1 }); j.actua({ t: 'farol', modo: 2 }); },
  };
  for (const [m, prepara] of Object.entries(casos) as [Momento, (j: Juego) => void][]) {
    it(m, () => {
      const h = habilidad('com_corazon');
      const previo = h.gatillos;
      h.gatillos = [{ cuando: m, efectos: [{ t: 'perlas', n: 100 }] }];
      try {
        const j = sala();
        j.jug.habilidades.push({ id: h.id, nivel: 1, recarga: 0 });
        j.refresca();
        prepara(j);
        expect(j.jug.perlas).toBeGreaterThanOrEqual(100);
      } finally {
        if (previo) h.gatillos = previo;
        else delete h.gatillos;
      }
    });
  }
  it('`cada` cuenta y `porPlanta` limita', () => {
    const h = habilidad('com_corazon');
    h.gatillos = [{ cuando: 'mover', cada: 3, porPlanta: 2, efectos: [{ t: 'perlas', n: 10 }] }];
    try {
      const j = sala();
      j.jug.perlas = 0;
      j.jug.habilidades.push({ id: h.id, nivel: 1, recarga: 0 });
      j.refresca();
      for (let k = 0; k < 12; k++) j.actua({ t: 'mover', a: j.jug.p === C ? este : C });
      expect(j.jug.perlas).toBe(20);
    } finally {
      delete h.gatillos;
    }
  });
});

describe('habilidades', () => {
  it('hay 80: 10 por clase y 20 comunes, con ids únicos', () => {
    expect(HABILIDADES).toHaveLength(80);
    expect(new Set(HABILIDADES.map((h) => h.id)).size).toBe(80);
    const n = new Map<string, number>();
    for (const h of HABILIDADES) n.set(h.clase, (n.get(h.clase) ?? 0) + 1);
    expect([...n.values()].sort((a, b) => a - b)).toEqual([10, 10, 10, 10, 10, 10, 20]);
  });
  for (const h of HABILIDADES) {
    it(`${h.id} funciona en sus tres niveles`, () => {
      for (const nivel of [1, 2, 3]) {
        const j = sala(h.clase === 'comun' ? 'farero' : h.clase);
        const d = habilidadNivel(h.id, nivel);
        j.jug.habilidades = [{ id: h.id, nivel, recarga: 0 }];
        j.jug.vida = Math.min(30, j.vidaMax());
        j.jug.luz = 60;
        j.refresca();
        const s = pon(j, SIMPLE, este, { vida: 300 });
        if (h.tipo === 'pasiva') {
          expect(!!(d.mods || d.modsSi || d.gatillos)).toBe(true);
          expect(j.impedimento(0)).toBe('Es un talento pasivo: actúa solo');
          continue;
        }
        const l = j.apuntables(d);
        expect(l.length).toBeGreaterThan(0);
        const antes = JSON.stringify([j.jug, s, j.nivel.superficie, j.g.seres.length]);
        const a = l.includes(este) ? este : l.find((p) => p !== C) ?? C;
        expect(invalida(j.actua({ t: 'habilidad', i: 0, a }))).toBe(false);
        expect(JSON.stringify([j.jug, s, j.nivel.superficie, j.g.seres.length])).not.toBe(antes);
        expect(j.g.marcas.usos[h.id]).toBe(1);
        expect(j.impedimento(0)).toMatch(/Recargando/);
      }
    });
  }
  it('cada nivel mejora algún número y nunca empeora los costes', () => {
    for (const h of HABILIDADES) {
      const [a, b, c] = [1, 2, 3].map((n) => habilidadNivel(h.id, n));
      expect(JSON.stringify(b), h.id).not.toBe(JSON.stringify(a));
      expect(JSON.stringify(c), h.id).not.toBe(JSON.stringify(b));
      expect(c!.luz).toBe(a!.luz);
      expect(c!.recarga ?? 0).toBeLessThanOrEqual(a!.recarga ?? 0);
    }
  });
});

describe('acciones con varios golpes', () => {
  it('la puñalada cobra el extra contra desprevenidos aunque el primer golpe los despierte', () => {
    const dano = (alerta: 0 | 2) => {
      const j = sala('contrabandista');
      j.jug.habilidades = [{ id: 'con_punalada', nivel: 1, recarga: 0 }];
      j.azar.estado = 7;
      const s = pon(j, SIMPLE, este, { vida: 300, alerta });
      j.stat = () => 0;
      j.actua({ t: 'habilidad', i: 0, a: este });
      return 300 - s.vida;
    };
    expect(dano(0)).toBeGreaterThan(dano(2));
  });
  it('robar luz exige alcanzar a la persona', () => {
    const j = sala();
    const s = pon(j, SIMPLE, C + 3, { vida: 50 });
    const l = j.jug.luz;
    const c = { autor: s.id, origen: s.p, fuente: 'enemigo' as const };
    j.aplica([{ t: 'apagaLuz', n: 9 }], { ...c, casillas: [C + 2] });
    expect(j.jug.luz).toBe(l);
    j.aplica([{ t: 'apagaLuz', n: 9 }], { ...c, casillas: [C] });
    expect(j.jug.luz).toBe(l - 9);
  });
});

describe('hallazgos de la revisión 1', () => {
  const conHab = (j: Juego, id: string, nivel = 1) => {
    j.jug.habilidades.push({ id, nivel, recarga: 0 });
    j.refresca();
    return j.jug.habilidades.length - 1;
  };
  const ataca = (j: Juego, s: { id: number; p: number }, efectos: Efecto[]) => j.aplica(efectos, { autor: s.id, origen: s.p, casillas: [j.jug.p], fuente: 'enemigo' });

  it('fuego, sal y marea hieren también a quien no se mueve', () => {
    for (const prep of [(j: Juego) => j.superficie('fuego', [C + 4], 9), (j: Juego) => j.superficie('sal', [C + 4], 9), (j: Juego) => { j.nivel.terreno[C + 4] = T.profunda; }]) {
      const j = sala();
      const s = pon(j, SIMPLE, C + 4, { vida: 90, quieto: true });
      prep(j);
      for (let k = 0; k < 3; k++) j.actua({ t: 'esperar' });
      expect(s.vida).toBeLessThanOrEqual(90 - 9);
    }
  });
  it('la protección contra el terreno tiene tope', () => {
    const j = sala();
    const h = habilidad('com_corazon');
    const previo = h.mods!;
    h.mods = { danoSuperficies: -200 };
    try {
      conHab(j, 'com_corazon');
      expect(j.factorTerreno()).toBe(0.25);
    } finally {
      h.mods = previo;
    }
  });
  it('entrar en coral hiere una vez y quedarse, otra por turno', () => {
    const j = sala();
    j.nivel.terreno[este] = T.coral;
    const v = j.jug.vida;
    j.actua({ t: 'mover', a: este });
    expect(v - j.jug.vida).toBe(3);
    j.actua({ t: 'esperar' });
    expect(v - j.jug.vida).toBe(6);
  });
  it('soplar las ascuas se agota en cada planta y vuelve en la siguiente', () => {
    const j = sala();
    const i = conHab(j, 'com_soplar');
    for (let k = 0; k < 2; k++) {
      j.jug.habilidades[i]!.recarga = 0;
      expect(invalida(j.actua({ t: 'habilidad', i, a: C }))).toBe(false);
    }
    j.jug.habilidades[i]!.recarga = 0;
    expect(j.impedimento(i)).toMatch(/Agotada/);
    j.jug.p = j.nivel.salida;
    j.actua({ t: 'bajar' });
    expect(j.impedimento(i)).toBeNull();
  });
  it('vigilia se detiene en su tope', () => {
    const j = sala();
    conHab(j, 'far_vigilia');
    for (let k = 0; k < 60; k++) j.actua({ t: 'esperar' });
    const e = habilidad('far_vigilia').gatillos![0]!.efectos[0]!;
    expect(j.jug.escudo).toBe(e.t === 'escudo' ? e.tope : NaN);
  });
  it('un fanal reencendido ilumina pero no da luz', () => {
    const j = sala();
    j.nivel.rasgos.push({ tipo: 'fanal', p: este, usado: false });
    j.jug.farol = 0;
    j.jug.luz = 10;
    j.actua({ t: 'mover', a: este });
    j.nivel.rasgos[0]!.usado = false;
    j.cambiaVision();
    const l = j.jug.luz;
    j.actua({ t: 'mover', a: este });
    expect(j.jug.luz).toBe(l);
    expect(j.nivel.rasgos[0]!.usado).toBe(true);
    expect(j.oscuro()).toBe(false);
  });
  it('la mejora de golpe ganada al matar llega al siguiente golpe', () => {
    const h = habilidad('com_corazon');
    h.gatillos = [{ cuando: 'matar', efectos: [{ t: 'mejoraGolpe', pct: 80 }] }];
    try {
      const j = sala();
      conHab(j, 'com_corazon');
      pon(j, SIMPLE, este, { vida: 1, quieto: true });
      j.actua({ t: 'golpear', a: este });
      expect(j.jug.mejoraGolpe).toBe(80);
    } finally {
      delete h.gatillos;
    }
  });
  it('un enemigo débil un turno más pega lo que anuncia', () => {
    const j = sala();
    const s = pon(j, SIMPLE, este, { vida: 90, ataque: 20 });
    j.stat = () => 0;
    j.actua({ t: 'esperar' });
    for (let k = 0; k < 8; k++) {
      if (k === 2) j.pon(s, 'debil', 1);
      if (k === 5) j.pon(s, 'furia', 1, 9);
      const anuncia = j.danoIntencion(s);
      const v = (j.jug.vida = j.vidaMax());
      j.actua({ t: 'esperar' });
      expect(v - j.jug.vida).toBe(anuncia);
    }
  });
  it('las raíces de un turno sujetan un turno, a la persona y a un pesado', () => {
    const j = sala();
    const ata = ENEMIGOS.find((e) => e.habilidades.some((h) => h.efectos.some((x) => x.t === 'estado' && x.e === 'raices')))!;
    expect(ata).toBeDefined();
    // Se simula que un enemigo las pone durante la fase del faro.
    const turno = Juego.prototype['entorno' as keyof Juego] as unknown as () => void;
    let puesto = false;
    (j as unknown as { entorno: () => void }).entorno = function (this: Juego) {
      if (!puesto) this.pon(this.jug, 'raices', 1);
      puesto = true;
      turno.call(this);
    };
    j.actua({ t: 'esperar' });
    expect(invalida(j.actua({ t: 'mover', a: este }))).toBe(true);
    j.actua({ t: 'esperar' });
    expect(invalida(j.actua({ t: 'mover', a: este }))).toBe(false);
    const k = sala();
    const pesado = ENEMIGOS.find((e) => e.rasgos?.includes('pesado') && e.conducta === 'cuerpo' && !e.rasgos.includes('rapido'))!;
    const s = pon(k, pesado.id, C + 5, { vida: 90 });
    k.actua({ t: 'esperar' });
    const p = s.p;
    k.pon(s, 'raices', 3);
    k.actua({ t: 'esperar' });
    expect(s.p).toBe(p);
    k.actua({ t: 'esperar' });
    expect(s.p).not.toBe(p);
  });
  it('esquivar o reflejar evita también lo que acompaña al golpe', () => {
    const j = sala();
    const s = pon(j, SIMPLE, este, { vida: 90 });
    const l = j.jug.luz;
    j.pon(j.jug, 'espejo', 3);
    ataca(j, s, [{ t: 'dano', base: 5 }, { t: 'estado', e: 'raices', turnos: 3 }, { t: 'apagaLuz', n: 5 }]);
    expect(j.tiene(j.jug, 'raices')).toBe(false);
    expect(j.jug.luz).toBe(l);
    ataca(j, s, [{ t: 'dano', base: 5 }, { t: 'estado', e: 'raices', turnos: 3 }, { t: 'apagaLuz', n: 5 }]);
    expect(j.tiene(j.jug, 'raices')).toBe(true);
    expect(j.jug.luz).toBe(l - 5);
  });
  it('nadie se intercambia con quien flota sobre una sima', () => {
    const j = sala();
    j.nivel.terreno[C + 2] = T.sima;
    const volador = ENEMIGOS.find((e) => e.rasgos?.includes('vuela'))!;
    const s = pon(j, volador.id, C + 3, { vida: 90 });
    s.p = C + 2;
    j.aplica([{ t: 'intercambia' }], ctx([C + 2]));
    expect(j.jug.p).toBe(C);
  });
  it('el veneno no daña a los inmunes', () => {
    const d = ENEMIGOS.find((e) => (e.resiste?.veneno ?? 0) >= 80)!;
    const j = sala();
    const s = pon(j, d.id, C + 4, { vida: 50, quieto: true });
    j.pon(s, 'veneno', 4, 5);
    for (let k = 0; k < 4; k++) j.actua({ t: 'esperar' });
    expect(s.vida).toBeGreaterThanOrEqual(46);
  });
  it('atacar con un consumible rompe la ocultación; curarse, no', () => {
    const j = sala();
    pon(j, SIMPLE, C + 2, { vida: 90, quieto: true });
    const arroja = OBJETOS.find((o) => o.hueco === 'consumible' && o.forma === 'ser' && o.efectos?.some((e) => e.t === 'dano'))!;
    j.jug.consumibles = ['frasco_aceite', arroja.id];
    j.jug.luz = 20;
    j.pon(j.jug, 'oculto', 9);
    j.actua({ t: 'consumir', i: 0, a: C });
    expect(j.tiene(j.jug, 'oculto')).toBe(true);
    j.actua({ t: 'consumir', i: 0, a: C + 2 });
    expect(j.tiene(j.jug, 'oculto')).toBe(false);
  });
  it('cegar borra el golpe fijado a distancia ya anunciado', () => {
    const j = sala();
    const d = ENEMIGOS.find((e) => e.conducta === 'distancia' && e.habilidades[0]!.modo === 'fijado')!;
    const s = pon(j, d.id, C + 4, { vida: 90 });
    for (let k = 0; k < 6 && s.intencion.tipo !== 'habilidad'; k++) j.actua({ t: 'esperar' });
    expect(s.intencion.tipo).toBe('habilidad');
    s.p = C + 4;
    s.intencion.casillas = [C];
    s.intencion.hab = 0;
    j.pon(s, 'cegado', 2);
    expect(s.intencion.tipo).toBe('nada');
  });
  it('con 1 de luz no se puede avivar el farol', () => {
    const j = sala();
    j.jug.farol = 0;
    j.jug.luz = 1;
    expect(invalida(j.actua({ t: 'farol', modo: 1 }))).toBe(true);
    expect(j.jug.luz).toBe(1);
  });
  it('salvarse de la muerte salta aunque venga de una cadena de reacciones', () => {
    const j = sala('medium');
    j.g.seres = [];
    conHab(j, 'med_umbral');
    const interno = j as unknown as { profundidad: number };
    interno.profundidad = 2;
    j.hiereJugador(999, 'fuego', 'x', -2);
    expect(j.g.estado).toBe('jugando');
  });
});

describe('tras el jefe', () => {
  it('al caer, la escalera queda a la vista', () => {
    const j = sala();
    j.nivel.explorado[j.nivel.salida] = 0;
    const s = pon(j, JEFES[0]!.id, este, { vida: 1, quieto: true });
    j.actua({ t: 'golpear', a: este });
    expect(s.vida).toBeLessThanOrEqual(0);
    expect(j.nivel.explorado[j.nivel.salida]).toBe(1);
  });
});

describe('enemigos de élite', () => {
  it('nacen con un rasgo que no tenían, y todos aparecen', () => {
    const vistos = new Set<string>();
    let n = 0;
    for (let s = 0; s < 150; s++) {
      const j = Juego.nueva(s, 'farero');
      for (let k = 0; k < 13; k++) {
        (j as unknown as { creaPlanta: (p: number) => void }).creaPlanta(k + 1);
        for (const e of j.g.seres) {
          if (!e.elite) {
            expect(e.extra).toBeUndefined();
            continue;
          }
          n++;
          const def = ENEMIGOS.find((d) => d.id === e.def)!;
          expect(def.rasgos ?? []).not.toContain(e.extra);
          if (def.conducta === 'estatico') expect(e.extra).not.toBe('rapido');
          vistos.add(e.extra!);
        }
      }
    }
    expect(n).toBeGreaterThan(100);
    expect([...vistos].sort()).toEqual([...RASGOS_ELITE].sort());
  });
  it('cada rasgo extra funciona de verdad', () => {
    const j = sala();
    const base = pon(j, SIMPLE, C + 3, { vida: 100, quieto: true });
    const acor = pon(j, SIMPLE, C - 3, { vida: 100, quieto: true, extra: 'acorazado' });
    expect(j.danoPrevisto(acor, 20, 'fisico', 'habilidad')).toBeLessThan(j.danoPrevisto(base, 20, 'fisico', 'habilidad'));
    const esp = pon(j, SIMPLE, este, { vida: 100, quieto: true, extra: 'espinoso' });
    let v = j.jug.vida;
    j.actua({ t: 'golpear', a: este });
    expect(j.jug.vida).toBeLessThan(v);
    esp.extra = 'regenera';
    esp.vida = 50;
    j.actua({ t: 'esperar' });
    expect(esp.vida).toBeGreaterThan(50);
    esp.extra = 'pesado';
    j.aplica([{ t: 'empuja', n: 3 }], ctx([este]));
    expect(esp.p).toBe(este);
    esp.extra = 'explota';
    esp.vida = 1;
    v = j.jug.vida;
    j.actua({ t: 'golpear', a: este });
    expect(esp.vida).toBeLessThanOrEqual(0);
    expect(j.jug.vida).toBeLessThan(v);
    const k = sala();
    const r = pon(k, SIMPLE, C + 6, { vida: 100, extra: 'rapido' });
    k.actua({ t: 'esperar' });
    const d = distancia(r.p, C);
    k.actua({ t: 'esperar' });
    expect(d - distancia(r.p, C)).toBe(2);
  });
});

describe('ritmo y elecciones de luz', () => {
  it('una ronda manda al más cercano hacia el jugador', () => {
    const j = sala();
    const s = pon(j, SIMPLE, C + 7, { vida: 90, alerta: 1 });
    const dormido = pon(j, SIMPLE, C - 5, { vida: 90, alerta: 0 });
    j.jug.farol = 0;
    j.nivel.turnosAqui = EQ.ronda - 1;
    j.actua({ t: 'esperar' });
    expect(s.visto).toBe(C);
    // Quien duerme, duerme: la ronda es de quienes patrullan.
    expect(dormido.alerta).toBe(0);
    const d = distancia(s.p, C);
    for (let k = 0; k < 3; k++) j.actua({ t: 'esperar' });
    expect(distancia(s.p, C)).toBeLessThan(d);
  });
  it('la luz que no cabe se cobra en perlas y el texto lo dice', () => {
    const j = sala();
    j.jug.luz = j.luzMax() - 5;
    const n = 25;
    const perlas = Math.floor((n - 5) / EQ.luzPorPerla);
    const antes = j.jug.perlas;
    const otra = { tipo: 'talento' as const, titulo: 'x', texto: 'x', opciones: [{ texto: 'Luz', detalle: '', accion: { t: 'luz' as const, n }, disponible: true }] };
    j.g.pendientes.push(otra, structuredClone(otra));
    j.actua({ t: 'elegir', i: 0 });
    expect(j.jug.luz).toBe(j.luzMax());
    expect(j.jug.perlas).toBe(antes + perlas);
    expect(j.eleccion!.opciones[0]!.detalle).toMatch(/Depósito lleno/);
  });
  it('un jefe no repite seguida la misma habilidad si tiene otra a mano', () => {
    for (const d of JEFES) {
      const j = sala();
      const s = pon(j, d.id, C + 1, { vida: 90, alerta: 2 });
      const habs = j.habsDe(s);
      s.recargas = habs.map(() => 0);
      planifica(j, s);
      if (s.intencion.tipo !== 'habilidad') continue;
      const primera = s.intencion.hab;
      s.ultima = habs[primera]!.id;
      planifica(j, s);
      const l = [s.intencion.hab];
      s.recargas = habs.map((_, i) => (i === primera ? 0 : 9));
      planifica(j, s);
      // Si es lo único disponible, la usa; si no, cambia.
      expect(s.intencion.hab).toBe(primera);
      expect(l[0], d.id).not.toBe(primera);
    }
  });
});

describe('elecciones', () => {
  const con = (tipo: 'mercader' | 'altar' | 'forja' | 'santuario' | 'cofre') => {
    const j = sala();
    j.nivel.rasgos.push({ tipo, p: este, usado: false });
    j.actua({ t: 'mover', a: este });
    return j;
  };
  it('mientras hay elección no se puede hacer otra cosa', () => {
    const j = con('altar');
    expect(invalida(j.actua({ t: 'esperar' }))).toBe(true);
  });
  it('el mercader cobra, no fía y sigue abierto', () => {
    const j = con('mercader');
    expect(j.eleccion!.opciones.at(-1)!.accion.t).toBe('nada');
    j.jug.perlas = 0;
    j.actua({ t: 'elegir', i: j.eleccion!.opciones.length - 1 });
    j.actua({ t: 'mover', a: este });
    expect(j.eleccion!.opciones.slice(0, -1).every((o) => !o.disponible)).toBe(true);
    expect(invalida(j.actua({ t: 'elegir', i: 0 }))).toBe(true);
    j.actua({ t: 'elegir', i: j.eleccion!.opciones.length - 1 });
    j.jug.perlas = 200;
    j.actua({ t: 'mover', a: este });
    const precio = j.nivel.rasgos[0]!.venta![0]!.precio;
    j.actua({ t: 'elegir', i: 0 });
    expect(j.jug.perlas).toBe(200 - precio);
    expect(j.eleccion?.tipo).toBe('mercader');
    expect(j.nivel.rasgos[0]!.venta).toHaveLength(3);
  });
  it('altar, forja y santuario se agotan tras usarlos', () => {
    let j = con('altar');
    j.actua({ t: 'elegir', i: 0 });
    expect(j.jug.pactos).toHaveLength(1);
    expect(j.nivel.rasgos[0]!.usado).toBe(true);
    j = con('forja');
    j.actua({ t: 'elegir', i: 0 });
    expect(j.jug.habilidades[0]!.nivel).toBe(2);
    j = con('santuario');
    j.jug.luz = 10;
    j.actua({ t: 'elegir', i: 1 });
    expect(j.jug.luz).toBe(10 + EQ.santuarioLuz);
    expect(invalida(j.actua({ t: 'mover', a: este }))).toBe(true);
  });
  it('un cofre abierto a oscuras deja elegir entre dos', () => {
    const j = sala();
    j.jug.farol = 0;
    j.cambiaVision();
    j.nivel.rasgos.push({ tipo: 'cofre', p: este, usado: false }, { tipo: 'cofre', p: C - 1, usado: false });
    // Apagar el farol en el último momento no basta.
    j.actua({ t: 'mover', a: C - 1 });
    expect(new Set(j.eleccion!.opciones.map((o) => o.ref?.id).filter(Boolean)).size).toBe(1);
    j.actua({ t: 'elegir', i: j.eleccion!.opciones.length - 1 });
    for (let k = 0; k < EQ.turnosVista; k++) j.actua({ t: 'esperar' });
    j.actua({ t: 'mover', a: este });
    expect(new Set(j.eleccion!.opciones.map((o) => o.ref?.id).filter(Boolean)).size).toBe(2);
    j.jug.luz = 10;
    j.actua({ t: 'elegir', i: j.eleccion!.opciones.length - 1 });
    expect(j.jug.luz).toBeGreaterThan(10);
  });
  it('con cuatro reliquias hay que elegir a cuál sustituye', () => {
    const j = sala();
    const r = OBJETOS.filter((o) => o.hueco === 'reliquia').map((o) => o.id);
    if (r.length < 5) return; // contenido provisional
    for (const id of r.slice(0, 4)) j.equipa(id);
    j.sueltaObjeto(este, r[4]!);
    j.actua({ t: 'mover', a: este });
    // Primero qué coges; después, qué dejas. Nunca más de cinco opciones.
    const primero = JSON.stringify(j.eleccion);
    expect(j.eleccion!.opciones).toHaveLength(2);
    j.actua({ t: 'elegir', i: 0 });
    expect(j.eleccion!.opciones).toHaveLength(5);
    j.actua({ t: 'elegir', i: 4 });
    expect(JSON.stringify(j.eleccion)).toBe(primero);
    j.actua({ t: 'elegir', i: 0 });
    j.actua({ t: 'elegir', i: 2 });
    expect(j.jug.reliquias[2]).toBe(r[4]);
    expect(j.jug.reliquias).toHaveLength(4);
  });
  it('con la bolsa llena se ofrece cambiar, fundir o dejar', () => {
    const j = sala();
    const c = OBJETOS.filter((o) => o.hueco === 'consumible').map((o) => o.id);
    j.jug.consumibles = c.slice(0, MAX_CONSUMIBLES);
    j.sueltaObjeto(este, c[MAX_CONSUMIBLES]!);
    j.actua({ t: 'mover', a: este });
    expect(j.eleccion!.opciones.map((o) => o.accion.t)).toEqual(['cambiar', 'luz', 'dejar']);
    j.actua({ t: 'elegir', i: 2 });
    expect(j.nivel.suelo.some((x) => x.p === este && x.tipo === 'objeto')).toBe(true);
    // Al volver a pisarlo se ofrece otra vez, y si ya cabe se recoge sin preguntar.
    j.actua({ t: 'mover', a: C });
    j.actua({ t: 'mover', a: este });
    expect(j.eleccion!.opciones.map((o) => o.accion.t)).toEqual(['cambiar', 'luz', 'dejar']);
    j.actua({ t: 'elegir', i: 2 });
    j.jug.consumibles.pop();
    j.actua({ t: 'mover', a: C });
    j.actua({ t: 'mover', a: este });
    expect(j.jug.consumibles).toContain(c[MAX_CONSUMIBLES]);
  });
  it('el buhonero vende reliquias con los huecos llenos y solo cobra al confirmar', () => {
    const j = sala();
    const r = OBJETOS.filter((o) => o.hueco === 'reliquia').map((o) => o.id);
    for (const id of r.slice(0, 4)) j.equipa(id);
    j.jug.perlas = 500;
    j.nivel.rasgos.push({ tipo: 'mercader', p: este, usado: false, venta: [{ objeto: r[5]!, precio: 30 }, { objeto: r[6]!, precio: 40 }] });
    j.actua({ t: 'mover', a: este });
    j.actua({ t: 'elegir', i: 0 });
    expect(j.jug.perlas).toBe(500);
    j.actua({ t: 'elegir', i: 4 });
    expect(j.eleccion!.opciones.at(-1)!.accion.t).toBe('nada');
    j.actua({ t: 'elegir', i: 0 });
    j.actua({ t: 'elegir', i: 1 });
    expect(j.jug.perlas).toBe(470);
    expect(j.jug.reliquias[1]).toBe(r[5]);
    expect(j.nivel.rasgos[0]!.venta).toHaveLength(1);
  });
});

describe('segunda revisión', () => {
  it('encender y apagar en el mismo turno quita la sorpresa', () => {
    const j = sala('buzo');
    j.jug.farol = 0;
    j.cambiaVision();
    const s = pon(j, SIMPLE, este, { vida: 90, alerta: 0, quieto: true });
    j.actua({ t: 'esperar' });
    s.alerta = 0;
    const doble = j.danoPrevisto(s, 10, 'fisico', 'golpe');
    j.actua({ t: 'farol', modo: 2 });
    // Ni siquiera se puede apagar hasta el turno siguiente; bajarlo a tenue, sí.
    expect(invalida(j.actua({ t: 'farol', modo: 0 }))).toBe(true);
    expect(invalida(j.actua({ t: 'farol', modo: 1 }))).toBe(false);
    expect(j.danoPrevisto(s, 10, 'fisico', 'golpe')).toBeLessThan(doble);
    j.actua({ t: 'esperar' });
    expect(invalida(j.actua({ t: 'farol', modo: 0 }))).toBe(false);
  });
  it('de toda zona que cae al turno siguiente se sale con un paso', () => {
    let vistas = 0;
    for (const d of [...ENEMIGOS, ...JEFES]) {
      const todas = [d.habilidades, ...(JEFES.find((x) => x.id === d.id)?.fases ?? []).map((x) => x.habilidades)];
      todas.forEach((habs, fase) => habs.forEach((h, i) => {
        if (h.modo !== 'fijado' || h.forma !== 'area' || (h.carga ?? 1) > 1 || h.uso) return;
        const j = sala();
        const s = pon(j, d.id, C + 2, { vida: 999 });
        s.fase = fase;
        s.recargas = habs.map((_, k) => (k === i ? 0 : 9));
        planifica(j, s);
        expect(s.intencion, `${d.id}/${h.id}`).toMatchObject({ tipo: 'habilidad', hab: i });
        expect(s.intencion.casillas).toContain(j.jug.p);
        expect(VECINOS[j.jug.p]!.some((q) => j.libre(q) && !s.intencion.casillas.includes(q)), `${d.id}/${h.id}`).toBe(true);
        vistas++;
      }));
    }
    expect(vistas).toBeGreaterThan(8);
  });
  it('la segunda planta de cada bioma tiene buhonero', () => {
    for (let s = 1; s <= 12; s++) for (const piso of [1, 4, 7, 10, 13]) expect(generaPlanta(new Azar(s * 77 + piso), piso).nivel.rasgos.some((r) => r.tipo === 'mercader')).toBe(true);
  });
  it('la Pirotécnica pega de verdad a quien no arde', () => {
    const inmune = ENEMIGOS.find((e) => (e.resiste?.fuego ?? 0) >= 80 && !e.armadura)!;
    const j = sala('pirotecnica');
    const s = pon(j, inmune.id, este, { vida: 200, quieto: true });
    j.actua({ t: 'golpear', a: este });
    expect(200 - s.vida).toBeGreaterThan(j.ataque() * 0.7);
  });
  it('quien salta deja de estar cubierto por su coraza', () => {
    const j = sala();
    const rey = JEFES.find((x) => x.rasgos?.includes('acorazado'))!;
    const s = pon(j, rey.id, C + 5, { vida: 500 });
    s.movido = false;
    j.aplica([{ t: 'teleporta' }], { autor: s.id, origen: s.p, casillas: [C + 2], fuente: 'enemigo' });
    expect(s.movido).toBe(true);
  });
});

describe('los jefes crecen', () => {
  it('ninguno aguanta menos que los de la etapa anterior', () => {
    const vida = (b: string, piso: number) => JEFES.filter((x) => x.bioma === b).map((x) => x.vida * (1 + EQ.vidaJefePorPiso * piso));
    const biomas = [...new Set(JEFES.map((x) => x.bioma))];
    expect(biomas).toHaveLength(5);
    for (let e = 1; e < 5; e++) expect(Math.min(...vida(biomas[e]!, e * 3 + 2))).toBeGreaterThan(Math.max(...vida(biomas[e - 1]!, e * 3 - 1)));
  });
});

describe('veneno', () => {
  it('se acumula, con un tope más bajo para el jugador', () => {
    const j = sala();
    const s = pon(j, SIMPLE, este, { vida: 500 });
    for (let k = 0; k < 9; k++) for (const c of [j.jug, s]) j.pon(c, 'veneno', 3, 2);
    expect(j.pot(j.jug, 'veneno')).toBe(EQ.venenoTope);
    expect(j.pot(s, 'veneno')).toBe(12);
  });
});

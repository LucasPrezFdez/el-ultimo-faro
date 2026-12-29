import { describe, expect, it } from 'vitest';
import { existe, HABILIDADES, OBJETOS } from '../src/datos/catalogo.ts';
import { Juego, type Contexto } from '../src/nucleo/motor.ts';
import { distancia, rombo } from '../src/nucleo/rejilla.ts';
import { LADO, T, type Clase, type Condicion, type Efecto, type Estado, type Hueco, type Objeto, type Ser } from '../src/nucleo/tipos.ts';

const CENTRO = 10 * LADO + 10;
const DUMMY = 'ahogado'; // un ser del catálogo propio: no depende del contenido enemigo

/** Sala vacía con un enemigo duro a `d` casillas al este. */
function sala(clase: Clase, semilla: number, d = 1): { j: Juego; s: Ser } {
  const j = Juego.nueva(semilla, clase);
  j.g.pendientes = [];
  j.g.seres = [];
  j.nivel.rasgos = [];
  j.nivel.suelo = [];
  for (const p of rombo(CENTRO, 8)) j.nivel.terreno[p] = T.suelo;
  j.jug.p = CENTRO;
  j.jug.reliquias = [];
  j.jug.vida = j.vidaMax() - 20;
  j.jug.luz = 60;
  j.refresca();
  const s = j.invoca(DUMMY, CENTRO + d, 'enemigo', -1)!;
  s.vida = s.vidaMax = 400;
  j.invoca(DUMMY, CENTRO - LADO, 'enemigo', -1)!.vida = 20;
  return { j, s };
}
function pon(j: Juego, o: Objeto): void {
  if (o.hueco === 'arma') j.jug.arma = o.id;
  else if (o.hueco === 'abrigo') j.jug.abrigo = o.id;
  else if (o.hueco === 'farol') j.jug.farolObj = o.id;
  else if (o.hueco === 'reliquia') j.jug.reliquias = [o.id];
  j.refresca();
}
function cumple(j: Juego, s: Ser, c: Condicion | undefined): void {
  const est = (e: Estado) => s.estados.push({ e, turnos: 9, pot: 1 });
  if (c === 'objMarcado') est('marcado');
  if (c === 'vidaBaja') j.jug.vida = Math.floor(j.vidaMax() * 0.3);
  if (c === 'oscuro') j.jug.farol = 0;
  if (c === 'objHerido') s.vida = 100;
  if (c === 'objMojado') est('mojado');
  if (c === 'objEnvenenado') est('veneno');
  if (c === 'objQuemado') est('quemado');
  if (c === 'objControlado') est('lento');
  j.cambiaVision();
}

/** Anota qué efectos de `nombre` han cambiado algo de verdad. */
function espia(j: Juego, nombre: (c: Contexto) => boolean, vistos: Set<Efecto>): void {
  const original = j.aplica.bind(j);
  j.aplica = (efectos, ctx) => {
    if (!nombre(ctx)) return original(efectos, ctx);
    // Compara, en copias, el estado con y sin cada efecto respetando el orden real.
    const hasta = (n: number): string => {
      const c = new Juego(JSON.parse(JSON.stringify(j.g)));
      c.azar.estado = j.azar.estado;
      c.aplica(efectos.slice(0, n), ctx);
      return JSON.stringify(c.g) + (c as unknown as { extra: boolean }).extra;
    };
    efectos.forEach((e, n) => {
      if (hasta(n) !== hasta(n + 1)) vistos.add(e);
    });
    original(efectos, ctx);
  };
}

function provoca(o: Objeto, i: number, semilla: number, vistos: Set<Efecto>): void {
  const g = o.gatillos![i]!;
  const lejos = g.si === 'objLejos';
  const { j, s } = sala(lejos ? 'arponera' : 'farero', semilla, lejos ? 3 : 1);
  pon(j, o);
  for (const h of j.jug.habilidades) h.recarga = 7;
  cumple(j, s, g.si);
  if (g.cada) j.jug.cont[`${o.id}:${i}#`] = g.cada - 1;
  const mios = new Set<Efecto>(g.efectos);
  const todos = new Set<Efecto>();
  espia(j, (c) => c.fuente === 'gatillo' && c.nombre === o.id, todos);
  const golpe = () => j.aplica([{ t: 'dano', base: 6 }], { autor: s.id, origen: s.p, casillas: [j.jug.p], fuente: 'enemigo', nombre: 'prueba' });
  const usaAlLado = (tipo: 'cofre' | 'fanal') => {
    j.nivel.rasgos.push({ tipo, p: CENTRO + LADO, usado: false });
    j.actua({ t: 'mover', a: CENTRO + LADO });
  };
  switch (g.cuando) {
    case 'matar':
      s.vida = 1;
      j.actua({ t: 'golpear', a: s.p });
      break;
    case 'golpear':
    case 'critico':
      j.actua({ t: 'golpear', a: s.p });
      break;
    case 'recibir':
    case 'esquivar':
      j.g.seres.forEach((x) => (x.alerta = 2));
      golpe();
      break;
    case 'habilidad':
      j.jug.habilidades = [{ id: 'com_lanzar', nivel: 1, recarga: 0 }, { id: 'com_vendar', nivel: 1, recarga: 3 }];
      j.actua({ t: 'habilidad', i: 0, a: s.p });
      break;
    case 'turno':
      j.jug.habilidades[1]!.recarga = 5;
      j.actua({ t: 'esperar' });
      break;
    case 'cauterizar':
      j.actua({ t: 'cauterizar' });
      break;
    case 'consumir':
      j.actua({ t: 'consumir', i: 0, a: j.jug.p });
      break;
    case 'cofre':
    case 'fanal':
      j.jug.habilidades[0]!.recarga = 9;
      usaAlLado(g.cuando);
      break;
    case 'bajar':
      j.jug.p = j.nivel.salida;
      j.g.seres = [];
      j.actua({ t: 'bajar' });
      break;
    case 'encender':
      j.jug.farol = 0;
      j.cambiaVision();
      s.p = CENTRO + 2;
      j.actua({ t: 'farol', modo: 2 });
      break;
    case 'morir':
      j.hiereJugador(9999, 'fisico', 'prueba', s.id, { golpe: true });
      expect(j.jug.vida).toBeGreaterThan(0);
      break;
    case 'mover':
      j.actua({ t: 'mover', a: CENTRO + LADO });
      break;
  }
  for (const e of todos) if (mios.has(e)) vistos.add(e);
}

describe('catálogo de objetos', () => {
  it('tiene 120 objetos con el reparto previsto', () => {
    const n = (h: Hueco) => OBJETOS.filter((o) => o.hueco === h).length;
    expect([n('arma'), n('abrigo'), n('farol'), n('reliquia'), n('consumible')]).toEqual([20, 16, 14, 40, 30]);
    for (const h of ['arma', 'abrigo', 'farol', 'reliquia', 'consumible'] as const) {
      for (const r of ['comun', 'raro', 'epico', 'abisal'] as const) expect(OBJETOS.filter((o) => o.hueco === h && o.rareza === r).length, `${h} ${r}`).toBeGreaterThanOrEqual(2);
    }
  });
  it('ids y nombres únicos, sin chocar con las habilidades', () => {
    expect(new Set(OBJETOS.map((o) => o.id)).size).toBe(120);
    expect(new Set(OBJETOS.map((o) => o.nombre)).size).toBe(120);
    for (const h of HABILIDADES) expect(OBJETOS.some((o) => o.id === h.id)).toBe(false);
  });
  it('no hay dos objetos con los mismos datos mecánicos', () => {
    const mec = OBJETOS.map(({ id: _i, nombre: _n, sabor: _s, icono: _c, rareza: _r, hueco: _h, ...m }) => JSON.stringify(m));
    expect(mec).not.toContain('{}');
    expect(new Set(mec).size).toBe(120);
  });
  it('todos tienen ambiente e icono legible, y lo que invocan existe', () => {
    for (const o of OBJETOS) {
      expect(o.sabor.length, o.id).toBeGreaterThan(10);
      expect(o.icono, o.id).toMatch(/^[a-z]+$/);
      for (const e of [...(o.efectos ?? []), ...(o.gatillos ?? []).flatMap((g) => g.efectos)]) if (e.t === 'invoca') expect(existe(e.id)).toBe(true);
    }
  });
  it('los abisales tienen una contrapartida', () => {
    const malo = (o: Objeto) => {
      const mods = [o.mods ?? {}, ...(o.modsSi ?? []).map((m) => m.mods)].flatMap((m) => Object.entries(m) as [string, number][]);
      const inversos = ['consumo', 'costeLuz', 'costeGolpe', 'recarga', 'danoSuperficies'];
      const efectos = [...(o.efectos ?? []), ...(o.gatillos ?? []).flatMap((g) => g.efectos)];
      return mods.some(([k, v]) => (inversos.includes(k) ? v > 0 : v < 0)) || efectos.some((e) => (e.t === 'luz' && e.n < 0) || (e.t === 'estado' && e.a === 'yo' && e.e === 'fragil'));
    };
    for (const o of OBJETOS) if (o.rareza === 'abisal') expect(malo(o), o.id).toBe(true);
  });
});

describe('consumibles en el motor', () => {
  for (const o of OBJETOS.filter((x) => x.hueco === 'consumible')) {
    it(`${o.nombre}: se usa y todos sus efectos hacen algo`, () => {
      const vistos = new Set<Efecto>();
      for (let k = 0; k < 4; k++) {
        const { j, s } = sala('farero', k, 2);
        j.jug.consumibles = [o.id];
        j.jug.habilidades[0]!.recarga = 5;
        for (const e of ['sangrado', 'quemado'] as const) j.jug.estados.push({ e, turnos: 5, pot: 1 });
        s.estados.push({ e: 'mojado', turnos: 5, pot: 0 });
        j.cambiaVision();
        espia(j, (c) => c.fuente === 'consumible', vistos);
        const a = j.apuntables(o);
        const p = a.includes(s.p) ? s.p : a.includes(CENTRO + 1) ? CENTRO + 1 : a[0]!;
        const antes = j.g.turno;
        const suc = j.actua({ t: 'consumir', i: 0, a: p });
        expect(suc.some((x) => x.t === 'invalida')).toBe(false);
        expect(j.jug.consumibles).toEqual([]);
        expect(j.g.marcas.usos[o.id]).toBe(1);
        expect(j.g.turno - antes).toBe(o.efectos!.some((e) => e.t === 'turnoExtra') ? 0 : 1);
      }
      for (const e of o.efectos!) expect(vistos.has(e), JSON.stringify(e)).toBe(true);
    });
  }
});

describe('gatillos de equipo en el motor', () => {
  for (const o of OBJETOS) {
    o.gatillos?.forEach((g, i) => {
      it(`${o.nombre}: salta (${g.cuando}) y todos sus efectos hacen algo`, () => {
        const vistos = new Set<Efecto>();
        for (let k = 0; k < 120 && vistos.size < g.efectos.length; k++) provoca(o, i, k, vistos);
        for (const e of g.efectos) expect(vistos.has(e), JSON.stringify(e)).toBe(true);
      });
    });
  }
});

describe('reglas propias de algunos objetos', () => {
  it('el barrido en cruz alcanza a los contiguos y el de línea a los de detrás', () => {
    const { j, s } = sala('farero', 1);
    const lado = j.invoca(DUMMY, CENTRO + 1 + LADO, 'enemigo', -1)!;
    const detras = j.invoca(DUMMY, CENTRO + 2, 'enemigo', -1)!;
    pon(j, OBJETOS.find((o) => o.id === 'remo_partido')!);
    const v = lado.vida;
    j.actua({ t: 'golpear', a: s.p });
    expect(lado.vida).toBeLessThan(v);
    const b = sala('farero', 1);
    const tras = b.j.invoca(DUMMY, CENTRO + 2, 'enemigo', -1)!;
    pon(b.j, OBJETOS.find((o) => o.id === 'lanza_baupres')!);
    const w = tras.vida;
    b.j.actua({ t: 'golpear', a: b.s.p });
    expect(tras.vida).toBeLessThan(w);
    expect(distancia(detras.p, CENTRO)).toBeGreaterThan(0);
  });
  it('la lámpara de minero hace gratis el golpe básico', () => {
    const { j, s } = sala('farero', 2);
    pon(j, OBJETOS.find((o) => o.id === 'lampara_minero')!);
    expect(j.costeGolpe()).toBe(0);
    j.jug.farol = 0;
    const luz = j.jug.luz;
    j.actua({ t: 'golpear', a: s.p });
    expect(j.jug.luz).toBe(luz);
  });
  it('quien revive lo hace una sola vez', () => {
    const { j } = sala('farero', 3);
    pon(j, OBJETOS.find((o) => o.id === 'reloj_ahogado')!);
    j.hiereJugador(9999, 'fisico', 'prueba', -2);
    expect(j.g.estado).toBe('jugando');
    j.hiereJugador(9999, 'fisico', 'prueba', -2);
    expect(j.g.estado).toBe('derrota');
  });
});

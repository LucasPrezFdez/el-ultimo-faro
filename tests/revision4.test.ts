import { describe, expect, it } from 'vitest';
import { CLASES, defSer, JEFES, OBJETOS } from '../src/datos/catalogo.ts';
import { Azar } from '../src/nucleo/azar.ts';
import { EQ } from '../src/nucleo/equilibrio.ts';
import { generaPlanta } from '../src/nucleo/mapa.ts';
import { Juego } from '../src/nucleo/motor.ts';
import { distancia, enP, esSolido } from '../src/nucleo/rejilla.ts';
import { T } from '../src/nucleo/tipos.ts';
import { caminoHasta } from '../src/ui/exploracion.ts';
import { C, pon, sala } from './ayudas.ts';

const rareza = new Map(OBJETOS.map((o) => [o.id, o.rareza]));

describe('cuarta revisión', () => {
  it('T276: a oscuras basta un turno para el cofre, y alguien acude alerta', () => {
    for (const [farol, espera, objetos, llegan] of [[2, 1, 1, 0], [0, 0, 1, 0], [0, 1, 2, 1]] as const) {
      const j = sala();
      j.actua({ t: 'farol', modo: farol });
      for (let k = 0; k < espera; k++) j.actua({ t: 'esperar' });
      j.nivel.rasgos.push({ tipo: 'cofre', p: C + 1, usado: false });
      j.actua({ t: 'mover', a: C + 1 });
      expect(new Set(j.eleccion!.opciones.map((o) => o.ref?.id).filter(Boolean)).size).toBe(objetos);
      const l = j.enemigos();
      expect(l).toHaveLength(llegan);
      for (const s of l) {
        expect(s.alerta).toBe(2);
        expect(distancia(s.p, C)).toBeGreaterThanOrEqual(3);
      }
    }
  });
  it('T278: matar a oscuras no da más luz', () => {
    const da = (farol: 0 | 2) => {
      const j = sala();
      j.jug.farol = farol;
      j.jug.cont.vista = 5;
      j.jug.luz = 10;
      j.refresca();
      j.hiere(pon(j, 'vigia_hueco', C + 3, { vida: 1 }), 9, 'fisico', -1);
      return j.jug.luz;
    };
    expect(da(0)).toBe(da(2));
  });
  it('T279: vencido cualquier jefe, hay camino conocido a la escalera', () => {
    for (const d of JEFES) {
      const j = Juego.nueva(7, 'farero');
      const piso = [2, 5, 8, 11, 14].find((p) => generaPlanta(new Azar(p), p).nivel.bioma === d.bioma)!;
      j.g.nivel = generaPlanta(new Azar(piso * 3), piso).nivel;
      j.g.seres = [];
      j.jug.p = j.nivel.entrada;
      const s = pon(j, d.id, enP(10, 10), { vida: 1 });
      j.refresca();
      j.hiere(s, 999, 'fisico', -1);
      j.nivel.explorado.forEach((e, p) => expect(!!e || j.nivel.terreno[p] === T.vacio).toBe(true));
      expect(caminoHasta(j, j.nivel.salida), d.id).toBeTruthy();
    }
  });
  it('T280: la vida máxima cambia exactamente lo anunciado', () => {
    const l = OBJETOS.filter((o) => o.hueco !== 'consumible' && o.mods?.vidaMax);
    expect(l.length).toBeGreaterThan(1);
    for (const { id } of CLASES) for (const o of l) {
      const j = Juego.nueva(1, id);
      j.jug.arma = null;
      j.refresca();
      const antes = j.vidaMax();
      j.equipa(o.id);
      expect(j.vidaMax() - antes, `${id} ${o.id}`).toBe(o.mods!.vidaMax);
    }
  });
  it('T281: el ánima vuelve entera en la planta siguiente', () => {
    const j = Juego.nueva(5, 'medium');
    j.g.seres = [];
    j.jug.p = j.nivel.salida;
    j.actua({ t: 'bajar' });
    const a = j.g.seres.find((s) => s.def === 'anima')!;
    expect(a.vida).toBe(a.vidaMax);
  });
  it('T282: mejorar Llamada mejora a quien acude', () => {
    const de = (nivel: number) => {
      const j = sala('medium');
      j.jug.habilidades = [{ id: 'med_llamada', nivel, recarga: 0 }];
      j.refresca();
      j.actua({ t: 'habilidad', i: 0, a: C + 1 });
      return j.g.seres.find((s) => s.def === 'ahogado')!;
    };
    const [a, b, c] = [de(1), de(2), de(3)];
    expect(b.vidaMax).toBeGreaterThan(a.vidaMax);
    expect(c.vidaMax).toBeGreaterThan(b.vidaMax);
    expect(c.ataque).toBeGreaterThan(a.ataque);
  });
  it('T283: solo los enemigos anuncian que no te alcanzan', () => {
    const j = sala('medium');
    const a = pon(j, 'anima', C + 2, { bando: 'aliado' });
    const e = pon(j, 'vigia_hueco', C + 3, { vida: 50, quieto: true });
    a.intencion = { tipo: 'habilidad', hab: 0, casillas: [e.p], en: 1, objetivo: e.id };
    e.p = C + 7;
    expect(j.actua({ t: 'esperar' }).some((s) => s.t === 'falla' && s.id === a.id)).toBe(false);
  });
  it('T284: los cofres guardados dan al menos un raro, con y sin luz', () => {
    for (let k = 1; k <= 200; k++) {
      const j = sala('farero', k);
      j.nivel.rasgos.push({ tipo: 'cofre', p: C + 1, usado: false, guardado: true, ...(k % 2 ? { abisal: true } : {}) });
      j.actua({ t: 'mover', a: C + 1 });
      for (const o of j.eleccion!.opciones) if (o.ref) expect(rareza.get(o.ref.id)).not.toBe('comun');
      expect(j.enemigos()).toHaveLength(0);
    }
  });
  it('T284: el generador marca los cofres del tesoro y del relicario', () => {
    let vistos = 0;
    for (let k = 1; k <= 400; k++) {
      const { nivel } = generaPlanta(new Azar(k * 17), (k % 5) * 3);
      const cam = nivel.camara;
      if (!cam) continue;
      for (const r of nivel.rasgos) if (r.tipo === 'cofre' && cam.casillas.includes(r.p)) {
        expect(!!r.guardado).toBe(cam.tipo === 'tesoro' || cam.tipo === 'relicario');
        vistos++;
      }
    }
    expect(vistos).toBeGreaterThan(20);
  });
  it('T285: el buhonero vende aceite cada vez más caro', () => {
    const j = sala();
    j.jug.perlas = 100;
    j.jug.luz = 10;
    j.nivel.rasgos.push({ tipo: 'mercader', p: C + 1, usado: false, venta: [] });
    j.actua({ t: 'mover', a: C + 1 });
    const precio = () => (j.eleccion!.opciones.at(-2)!.accion as { precio: number }).precio;
    const uno = precio();
    const luz = j.jug.luz;
    j.actua({ t: 'elegir', i: j.eleccion!.opciones.length - 2 });
    expect(j.jug.perlas).toBe(100 - uno);
    expect(j.jug.luz).toBe(luz + EQ.aceiteLuz);
    expect(precio()).toBeGreaterThan(uno);
    j.jug.perlas = 0;
    j.actua({ t: 'elegir', i: j.eleccion!.opciones.length - 1 });
    j.actua({ t: 'mover', a: C + 1 });
    expect(j.eleccion!.opciones.at(-2)!.disponible).toBe(false);
  });
  it('T286: un jefe avisa de que resiste', () => {
    const j = sala();
    const s = pon(j, 'gran_fresnel', C + 3, { vida: 300 });
    expect(esSolido(j.nivel.terreno[s.p]!)).toBe(false);
    const ctx = { autor: -1, origen: C, casillas: [s.p], fuente: 'habilidad' as const };
    j.aplica([{ t: 'estado', e: 'aturdido', turnos: 2 }], ctx);
    expect(j.tiene(s, 'aturdido')).toBe(true);
    const antes = j.sucesos.length;
    j.aplica([{ t: 'estado', e: 'miedo', turnos: 2 }], ctx);
    expect(j.sucesos.slice(antes)).toContainEqual(expect.objectContaining({ t: 'resiste', id: s.id, e: 'miedo' }));
    expect(defSer(s.def).nombre).toBeTruthy();
  });
});

it('un rebote al azar no despierta a quien duerme', () => {
  const j = sala();
  const dormido = pon(j, 'vigia_hueco', C + 3, { vida: 50, alerta: 0 });
  const ctx = { autor: -1, origen: C, casillas: [], fuente: 'gatillo' as const };
  j.aplica([{ t: 'dano', base: 9, a: 'azar' }], ctx);
  expect([dormido.vida, dormido.alerta]).toEqual([50, 0]);
  const alerta = pon(j, 'vigia_hueco', C - 3, { vida: 50, alerta: 2 });
  j.aplica([{ t: 'dano', base: 9, a: 'azar' }], ctx);
  expect(alerta.vida).toBeLessThan(50);
  expect(dormido.vida).toBe(50);
});

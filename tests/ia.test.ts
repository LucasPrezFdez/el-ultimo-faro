import { describe, expect, it } from 'vitest';
import { ENEMIGOS, JEFES } from '../src/datos/catalogo.ts';
import { deteccion, planifica } from '../src/nucleo/ia.ts';
import { Juego } from '../src/nucleo/motor.ts';
import { distancia, rombo, xDe } from '../src/nucleo/rejilla.ts';
import { CASILLAS, S, T, type Ser } from '../src/nucleo/tipos.ts';

const C = 10 * 21 + 10;
function sala(jugador = C + 3): Juego {
  const j = Juego.nueva(1, 'farero');
  const n = j.nivel;
  for (let p = 0; p < CASILLAS; p++) if (n.terreno[p] !== T.vacio && n.terreno[p] !== T.muro) n.terreno[p] = T.suelo;
  for (const p of rombo(C, 8)) n.terreno[p] = T.suelo;
  n.rasgos = [];
  n.suelo = [];
  n.marea = 1e9;
  j.g.seres = [];
  j.jug.p = jugador;
  j.refresca();
  return j;
}
const pon = (j: Juego, id: string, p: number, alerta: 0 | 1 | 2 = 2): Ser => {
  const s = j.invoca(id, p, 'enemigo', -1)!;
  s.alerta = alerta;
  s.visto = j.jug.p;
  if (alerta === 2) planifica(j, s);
  return s;
};
const espera = (j: Juego) => j.actua({ t: 'esperar' });

describe('intenciones', () => {
  it('un golpe fijado falla si te apartas y acierta si te quedas', () => {
    for (const aparta of [false, true]) {
      const j = sala(C + 1);
      const s = pon(j, 'torrero_ahorcado', C);
      s.recargas = [9, 0, 0];
      planifica(j, s);
      expect(s.intencion.casillas).toEqual([C + 1]);
      const vida = j.jug.vida;
      if (aparta) j.actua({ t: 'mover', a: C + 1 + 21 });
      else espera(j);
      if (aparta) expect(j.jug.vida).toBe(vida);
      else expect(j.jug.vida).toBeLessThan(vida);
    }
  });
  it('un golpe seguido te alcanza aunque te muevas dentro de su alcance, y falla fuera', () => {
    const j = sala(C + 2);
    const s = pon(j, 'ojo_lente', C);
    s.recargas = [9, 9, 0];
    planifica(j, s);
    const vida = j.jug.vida;
    j.actua({ t: 'mover', a: C + 1 });
    expect(j.jug.vida).toBeLessThan(vida);
    const k = sala(C + 2);
    const o = pon(k, 'ojo_lente', C);
    o.recargas = [9, 9, 0];
    planifica(k, o);
    const v2 = k.jug.vida;
    expect(k.actua({ t: 'mover', a: C + 3 }).some((e) => e.t === 'falla')).toBe(true);
    expect(k.jug.vida).toBe(v2);
  });
  it('una carga de dos turnos no cae en el primero', () => {
    const j = sala(C + 3);
    const s = pon(j, 'ojo_lente', C);
    expect(s.intencion.en).toBe(2);
    expect(espera(j).some((e) => e.t === 'golpe')).toBe(false);
    expect(espera(j).some((e) => e.t === 'golpe' && e.hab === 'foco')).toBe(true);
  });
  it('un golpe fijado también hiere a otros enemigos', () => {
    const j = sala(C + 1);
    const s = pon(j, 'vidriera_viva', C);
    const otro = pon(j, 'humedad', C - 1);
    expect(s.intencion.casillas).toContain(C - 1);
    const v = otro.vida;
    for (let k = s.intencion.en; k > 0; k--) espera(j);
    expect(otro.vida).toBeLessThan(v);
  });
});

describe('detección', () => {
  it('depende del farol, del sueño y de quien busca la luz', () => {
    const j = sala();
    const s = pon(j, 'vigia_hueco', C, 1);
    const con = (m: 0 | 1 | 2) => {
      j.jug.farol = m;
      j.refresca();
      return deteccion(j, s);
    };
    expect([con(0), con(1), con(2)]).toEqual([2, 5, 8]);
    s.alerta = 0;
    expect(con(2)).toBe(6);
    const p = pon(j, 'polilla_ceniza', C - 2, 1);
    expect(deteccion(j, p)).toBe(16);
  });
  it('con el farol apagado se pasa a 4 casillas sin que se enteren; pleno, no', () => {
    for (const m of [0, 2] as const) {
      const j = sala(C + 4);
      const s = pon(j, 'remachadora', C, 1);
      j.jug.farol = m;
      j.refresca();
      espera(j);
      expect(s.alerta).toBe(m === 0 ? 1 : 2);
    }
  });
  it('oculto: pierde el rastro al llegar a donde te vio', () => {
    const j = sala(C + 5);
    const s = pon(j, 'vigia_hueco', C);
    s.visto = C + 1;
    j.jug.estados.push({ e: 'oculto', turnos: 20, pot: 0 });
    for (let k = 0; k < 4; k++) espera(j);
    expect(s.alerta).toBe(1);
  });
});

describe('conductas', () => {
  it('cuerpo: se acerca un paso por turno hasta quedar pegado', () => {
    const j = sala(C + 5);
    const s = pon(j, 'cangrejo_ermitano', C);
    s.recargas = [99, 0];
    planifica(j, s);
    const d: number[] = [];
    for (let k = 0; k < 5; k++) {
      espera(j);
      d.push(distancia(s.p, j.jug.p));
    }
    expect(d).toEqual([4, 3, 2, 1, 1]);
  });
  it('distancia: retrocede si te pegas', () => {
    const j = sala(C + 1);
    const s = pon(j, 'espejo_andante', C);
    s.recargas = [99, 99];
    planifica(j, s);
    // Recula un turno de cada dos: en dos turnos seguidos se aleja exactamente una vez.
    espera(j);
    const d1 = distancia(s.p, j.jug.p);
    espera(j);
    expect(Math.max(d1, distancia(s.p, j.jug.p))).toBe(2);
  });
  it('emboscada: quieta y sin avisar hasta que estás a 3', () => {
    const j = sala(C + 5);
    const s = pon(j, 'almeja_trampa', C, 1);
    for (let k = 0; k < 5; k++) espera(j);
    expect([s.p, s.alerta]).toEqual([C, 1]);
    j.jug.p = C + 3;
    j.refresca();
    espera(j);
    expect(s.alerta).toBe(2);
  });
  it('apoyo: cura al compañero herido', () => {
    const j = sala(C + 5);
    const s = pon(j, 'lavandera', C);
    const a = pon(j, 'aparador_hambriento', C + 1);
    a.vida = 5;
    planifica(j, s);
    expect(s.intencion.objetivo).toBe(a.id);
    espera(j);
    expect(a.vida).toBeGreaterThan(5);
  });
  it('cobarde: huye con poca vida', () => {
    const j = sala(C + 1);
    const s = pon(j, 'rata_anegada', C);
    s.vida = 2;
    planifica(j, s);
    espera(j);
    expect(distancia(s.p, j.jug.p)).toBeGreaterThan(1);
  });
  it('errático: no siempre va recto', () => {
    const pasos = new Set<number>();
    for (let k = 0; k < 20; k++) {
      const j = sala(C + 6);
      j.azar.estado = k * 7919;
      const s = pon(j, 'polilla_ceniza', C);
      espera(j);
      pasos.add(s.p - C);
    }
    expect(pasos.size).toBeGreaterThan(2);
  });
  it('estático: no se mueve nunca', () => {
    const j = sala(C + 6);
    const s = pon(j, 'anemona', C);
    for (let k = 0; k < 8; k++) espera(j);
    expect(s.p).toBe(C);
  });
});

describe('rasgos', () => {
  it('temeLuz no pisa la luz del farol pleno, pero sí a oscuras', () => {
    const mide = (m: 0 | 2) => {
      const j = sala(C + 7);
      j.jug.farol = m;
      j.refresca();
      const s = pon(j, 'larva_fosa', C - 1);
      for (let k = 0; k < 9; k++) espera(j);
      return distancia(s.p, j.jug.p);
    };
    expect(mide(2)).toBeGreaterThan(5);
    expect(mide(0)).toBe(1);
  });
  it('comeLuz apaga fanales y se cura', () => {
    const j = sala(C + 4);
    j.nivel.rasgos.push({ tipo: 'fanal', p: C - 21, usado: true });
    const s = pon(j, 'rape_mendigo', C);
    s.vida = 5;
    espera(j);
    expect(j.nivel.rasgos[0]!.usado).toBe(false);
    expect(s.vida).toBeGreaterThan(5);
  });
  it('rápido da dos pasos', () => {
    const j = sala(C + 6);
    const s = pon(j, 'rata_mecha', C);
    espera(j);
    expect(xDe(s.p) - xDe(C)).toBe(2);
  });
  it('nada: se cura en el agua; vuela: cruza simas', () => {
    const j = sala(C + 5);
    const s = pon(j, 'langosta_banera', C);
    s.vida = 5;
    for (const p of rombo(C, 2)) j.nivel.terreno[p] = T.agua;
    espera(j);
    expect(s.vida).toBeGreaterThan(5);
    const k = sala(C + 5);
    for (const p of rombo(C, 1)) if (p !== C) k.nivel.terreno[p] = T.sima;
    const terrestre = pon(k, 'vigia_hueco', C);
    espera(k);
    expect(terrestre.p).toBe(C);
    k.g.seres = [];
    const v = pon(k, 'raya_espinosa', C);
    v.recargas = [99, 0];
    planifica(k, v);
    espera(k);
    expect(distancia(v.p, C)).toBeGreaterThan(0);
  });
  it('espinoso pincha, pesado no se empuja y acorazado aguanta quieto', () => {
    const j = sala(C + 1);
    const e = pon(j, 'erizo_suelto', C, 0);
    const v = j.jug.vida;
    j.actua({ t: 'golpear', a: C });
    expect(j.jug.vida).toBeLessThan(v);
    expect(e.vida).toBeLessThan(e.vidaMax);
    const k = sala(C + 1);
    const pesado = pon(k, 'escafandra_vacia', C);
    k.aplica([{ t: 'empuja', n: 3 }], { autor: -1, origen: C + 1, casillas: [C], fuente: 'habilidad' });
    expect(pesado.p).toBe(C);
    const cang = pon(k, 'cangrejo_ermitano', C - 3);
    const quieto = k.danoPrevisto(cang, 20, 'fisico', 'habilidad');
    cang.movido = true;
    expect(k.danoPrevisto(cang, 20, 'fisico', 'habilidad')).toBeGreaterThan(quieto);
  });
  it('explota al morir y divide en dos crías que no se dividen más', () => {
    const j = sala(C + 1);
    const s = pon(j, 'esquirla_inquieta', C);
    const v = j.jug.vida;
    j.hiere(s, 999, 'fisico', -1);
    expect(j.jug.vida).toBeLessThan(v);
    const k = sala(C + 4);
    k.hiere(pon(k, 'estrella_partida', C), 999, 'fisico', -1);
    expect(k.enemigos()).toHaveLength(2);
    for (const c of k.enemigos()) k.hiere(c, 999, 'fisico', -1);
    expect(k.enemigos()).toHaveLength(0);
  });
  it('regenera salvo si arde; velado solo se ve con luz', () => {
    const j = sala(C + 5);
    const s = pon(j, 'caracol_baboso', C);
    s.vida = 5;
    espera(j);
    expect(s.vida).toBe(6);
    const k = sala(C + 2);
    const f = pon(k, 'sombra_menuda', C);
    expect(k.ve(f)).toBe(2);
    k.jug.farol = 0;
    k.refresca();
    expect(k.ve(f)).toBe(0);
  });
});

describe('combinaciones de bioma', () => {
  it('mojado aumenta el rayo y las brasas prenden el aceite', () => {
    const j = sala(C + 1);
    const seco = j.danoAlJugador(10, 'rayo');
    j.pon(j.jug, 'mojado', 5);
    expect(j.danoAlJugador(10, 'rayo')).toBeGreaterThan(seco);
    j.superficie('aceite', rombo(C, 2), 20);
    j.superficie('fuego', [C], 3);
    expect(j.nivel.superficie[C + 2]).toBe(S.fuego);
  });
  for (const b of ['viviendas', 'maquinas'] as const) {
    it(`${b}: quien prepara y quien remata están en el mismo bioma`, () => {
      const hay = (f: (x: string) => boolean) => ENEMIGOS.some((e) => e.bioma === b && f(JSON.stringify(e.habilidades)));
      if (b === 'viviendas') expect(hay((x) => x.includes('mojado')) && hay((x) => x.includes('"rayo"'))).toBe(true);
      else expect(hay((x) => x.includes('"aceite"')) && hay((x) => x.includes('"s":"fuego"'))).toBe(true);
    });
  }
});

describe('jefes', () => {
  for (const d of JEFES) {
    it(`${d.id}: cambia de fase, sella la escalera y la abre al morir`, () => {
      const j = sala(C + 4);
      const s = pon(j, d.id, C);
      for (let f = 0; f < d.fases.length; f++) {
        const vida = j.jug.vida;
        const n = s.vida - Math.ceil(s.vidaMax * d.fases[f]!.hasta) + 1 + s.escudo;
        j.hiere(s, n, 'fisico', -1);
        expect(s.fase).toBe(f + 1);
        expect(s.recargas).toHaveLength(d.fases[f]!.habilidades.length);
        expect(j.jug.vida).toBe(vida);
      }
      j.jug.p = j.nivel.salida;
      j.nivel.terreno[j.nivel.salida] = T.escalera;
      expect(j.actua({ t: 'bajar' })).toContainEqual({ t: 'invalida', motivo: 'La escalera está sellada mientras viva el jefe' });
      j.hiere(s, 9999, 'fisico', -1);
      expect(j.enemigos()).toHaveLength(0);
      expect(j.eleccion?.tipo).toBe('botin');
    });
  }
  it('El que Escucha no entra en la luz plena; La Luz Falsa sí la busca', () => {
    const mide = (id: string) => {
      const j = sala(C + 7);
      j.g.ayuda = 0;
      const s = pon(j, id, C - 1);
      s.recargas = s.recargas.map(() => 99);
      planifica(j, s);
      for (let k = 0; k < 9; k++) espera(j);
      return distancia(s.p, j.jug.p);
    };
    expect(mide('el_que_escucha')).toBeGreaterThan(5);
    expect(mide('luz_falsa')).toBeLessThanOrEqual(2);
  });
});

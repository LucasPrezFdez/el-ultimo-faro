// Cuarta revisión: explorar, previsión, apuntado, aliados y textos.
import { describe, expect, it } from 'vitest';
import { ALIADOS, CLASES, ENEMIGOS, HABILIDADES, JEFES, objeto, OBJETOS, PACTOS } from '../src/datos/catalogo.ts';
import { describeAliado, describeEnemigo, describeHabilidad, describeIntencion, describeObjeto, describePacto, NOMBRE_ESTADO } from '../src/datos/textos.ts';
import { creaBot } from '../src/bots/bots.ts';
import { Juego } from '../src/nucleo/motor.ts';
import { distancia } from '../src/nucleo/rejilla.ts';
import { S, T, type Estado, type RasgoEnemigo } from '../src/nucleo/tipos.ts';
import { exploraPaso, loQueQueda, RESTO, Ronda } from '../src/ui/exploracion.ts';
import { ESTADOS, fichaCasilla, leeEntorno, narra, zonaAmenazada } from '../src/ui/narrador.ts';
import { cifrasReales, danoLimpio, despertara, ordenaApuntado, preve, preveGolpe, textoPrevision } from '../src/ui/prevision.ts';
import { C, pon, sala } from './ayudas.ts';

const LLANO = ENEMIGOS.find((e) => !e.rasgos?.length && e.conducta === 'cuerpo' && e.habilidades[0]!.modo === 'seguido' && e.habilidades[0]!.forma === 'ser' && (e.habilidades[0]!.uso ?? 'atacar') === 'atacar')!;
const conocida = (): Juego => {
  const j = sala();
  j.nivel.explorado = j.nivel.terreno.map(() => 1);
  j.nivel.marea = 9999;
  return j;
};
/** Fija si salen críticos en la partida de verdad. */
const criticos = (j: Juego, si: boolean): Juego => {
  const stat = j.stat.bind(j);
  j.stat = (k) => (k === 'critico' ? (si ? 100 : 0) : stat(k));
  return j;
};

describe('explorar (T287, T288)', () => {
  it('al acabar dice lo que queda antes de irse a la escalera', () => {
    const j = conocida();
    j.nivel.rasgos = [{ tipo: 'cofre', p: C + 3, usado: false }, { tipo: 'cofre', p: C - 3, usado: false }, { tipo: 'mercader', p: C + 63, usado: false }];
    expect(loQueQueda(j)).toBe('Quedan 2 cofres y el buhonero. ');
    const dejados = new Set<number>();
    const altos: string[] = [];
    for (let k = 0; k < 200; k++) {
      const e = exploraPaso(j, dejados);
      if ('paso' in e) j.jug.p = e.paso;
      else {
        altos.push(e.alto);
        if (e.rasgo === undefined) break;
        dejados.add(e.rasgo);
      }
      j.refresca();
    }
    expect(altos.filter((x) => x.startsWith('Has llegado'))).toHaveLength(3);
    expect(altos.at(-2)).toContain('Quedan 2 cofres y el buhonero.');
    expect(dejados.has(RESTO)).toBe(true);
    expect(altos.at(-1)).toMatch(/Quedan 2 cofres y el buhonero.*escalera/);
    for (const r of j.nivel.rasgos) r.usado = true;
    expect(loQueQueda(j)).toBe('');
  });
  it('el recuerdo de quien duerme sigue apartando del camino', () => {
    const j = conocida();
    j.nivel.salida = C + 6;
    j.nivel.terreno[C + 6] = T.escalera;
    const e = exploraPaso(j, new Set(), [C + 3]);
    expect('paso' in e && e.paso).not.toBe(C + 1);
  });
  it('nunca vuelve a una casilla sin haber sabido algo nuevo', () => {
    for (let s = 0; s < 12; s++) {
      const j = Juego.nueva(s, 'farero');
      j.nivel.marea = 9999;
      for (const x of j.enemigos()) x.alerta = 0;
      const vistos = new Map<number, number>();
      const dejados = new Set<number>();
      let ronda = new Ronda();
      let ultimas: string[] = [];
      for (let k = 0; k < 500; k++) {
        for (const x of j.enemigos()) if (j.ve(x) && x.alerta < 2) vistos.set(x.id, x.p);
        const e = ronda.siguiente(j, dejados, [...vistos].filter(([id]) => j.ser(id) && !j.ve(j.ser(id)!)).map(([, p]) => p));
        if ('alto' in e) {
          if (e.rasgo === undefined) break;
          dejados.add(e.rasgo);
          ronda = new Ronda();
          ultimas = [];
          continue;
        }
        const sabe = `${e.paso}|${j.nivel.explorado.filter(Boolean).length}|${j.nivel.suelo.length}|${vistos.size}`;
        expect(ultimas, `semilla ${s}`).not.toContain(sabe);
        ultimas.push(sabe);
        // Se mueve sin turno para que nadie se despierte y corte la prueba.
        j.jug.p = e.paso;
        j.nivel.suelo = j.nivel.suelo.filter((x) => x.p !== e.paso);
        j.refresca();
      }
    }
  });
});

describe('previsión completa (T290)', () => {
  const golpe = (reliquia: string, critico: boolean, prepara: (j: Juego) => void = () => {}) => {
    const j = criticos(sala(), critico);
    j.jug.reliquias = [reliquia];
    const s = pon(j, LLANO.id, C + 1, { vida: 500, alerta: 2, quieto: true });
    prepara(j);
    j.refresca();
    const r = preveGolpe(j, s.p)!;
    const antes = s.vida;
    j.actua({ t: 'golpear', a: s.p });
    return { r, real: antes - s.vida, j, s };
  };
  it('Lengua de ahogado, con su nombre', () => {
    const { r, real } = golpe('lengua_ahogado', false);
    expect(r.vida + r.luego).toBe(real);
    expect(r.extra.lengua_ahogado).toBeGreaterThan(0);
    expect(textoPrevision(r)).toContain(`${r.extra.lengua_ahogado} por Lengua de ahogado`);
  });
  it('Plomada solo cuando toca', () => {
    const j = criticos(sala(), false);
    j.jug.reliquias = ['plomada'];
    const s = pon(j, LLANO.id, C + 1, { vida: 500, alerta: 2, quieto: true });
    j.refresca();
    const veces: boolean[] = [];
    for (let k = 0; k < 6; k++) {
      const r = preveGolpe(j, s.p)!;
      const antes = s.vida;
      j.actua({ t: 'golpear', a: s.p });
      expect(r.vida).toBe(antes - s.vida);
      veces.push('plomada' in r.extra);
    }
    expect(veces).toEqual([false, false, true, false, false, true]);
  });
  it('Máscara de cobre: el veneno que pone y el daño a quien ya lo tiene', () => {
    const { r, real } = golpe('mascara_cobre', false, (j) => (j.jug.cont['mascara_cobre:0#'] = 1));
    expect(r.extra.mascara_cobre).toBeGreaterThan(0);
    expect(r.luego).toBeGreaterThan(0);
    expect(r.vida + r.luego).toBe(real);
  });
  it('avisa del crítico con su cifra, solo si puede salir', () => {
    const { r, real } = golpe('lengua_ahogado', true);
    expect(r.critico?.vida).toBe(real);
    expect(textoPrevision(r)).toContain(`crítico posible: ${real}`);
    expect(golpe('lengua_ahogado', false).r.critico).toBeUndefined();
  });
  it('no cambia la partida', () => {
    const j = sala();
    j.jug.reliquias = ['lengua_ahogado', 'plomada', 'mascara_cobre'];
    pon(j, LLANO.id, C + 1, { alerta: 2 });
    j.refresca();
    const antes = JSON.stringify(j.g);
    preveGolpe(j, C + 1);
    preve(j, j.hab(0), j.casillas(j.hab(0), C + 1), 'habilidad');
    expect(JSON.stringify(j.g)).toBe(antes);
  });
});

describe('apuntado (T291)', () => {
  it('primero quien amenaza, luego los despiertos y al final los dormidos', () => {
    const j = sala();
    const flecha = { forma: 'ser' as const, alcance: 6, efectos: [{ t: 'dano' as const, base: 5 }] };
    // El dormido recibe más daño: aun así va el último.
    const dormido = pon(j, LLANO.id, C - 3, { vida: 90, alerta: 0, estados: [{ e: 'marcado', turnos: 9, pot: 50 }] });
    const despierto = pon(j, LLANO.id, C + 5, { vida: 90, alerta: 2 });
    const amenaza = pon(j, LLANO.id, C - 21, { vida: 90, alerta: 2 });
    amenaza.intencion = { tipo: 'habilidad', hab: 0, casillas: [C], en: 1, objetivo: -1 };
    j.refresca();
    expect(ordenaApuntado(j, flecha, j.apuntables(flecha), 'consumible')).toEqual([amenaza.p, despierto.p, dormido.p]);
  });
  it('dice a cuántos despertará, contando a los vecinos', () => {
    const j = sala();
    const flecha = { forma: 'ser' as const, alcance: 6, efectos: [{ t: 'dano' as const, base: 5 }] };
    pon(j, LLANO.id, C + 3, { vida: 90, alerta: 0 });
    pon(j, LLANO.id, C + 4, { vida: 90, alerta: 0 });
    pon(j, LLANO.id, C - 4, { vida: 90, alerta: 0 });
    j.refresca();
    expect(despertara(j, flecha, [C + 3], 'consumible')).toBe(2);
    expect(j.enemigos().every((s) => s.alerta === 0)).toBe(true);
  });
});

describe('jefes, aliados y crías (T294, T295, T297)', () => {
  it('la zona de un jefe se ve donde hay luz aunque él no se vea; la de otro, no', () => {
    const j = sala();
    const jefe = JEFES.find((d) => d.habilidades.some((h) => h.modo === 'fijado' && (h.uso ?? 'atacar') === 'atacar'))!;
    const hab = jefe.habilidades.findIndex((h) => h.modo === 'fijado' && (h.uso ?? 'atacar') === 'atacar');
    const lejos = C + 21 * 7 + 7;
    const s = pon(j, jefe.id, lejos, { alerta: 2 });
    j.jug.farol = 1;
    s.intencion = { tipo: 'habilidad', hab, casillas: [C, C + 1, lejos], en: 1, objetivo: -1 };
    j.refresca();
    expect(j.ve(s)).toBeLessThan(2);
    expect([...zonaAmenazada(j)]).toEqual([C, C + 1]);
    expect(leeEntorno(j)).toContain('zona marcada de un jefe');
    j.jug.farol = 0;
    j.refresca();
    // A oscuras solo se sabe de la casilla propia: el golpe de un jefe nunca llega sin aviso.
    expect([...zonaAmenazada(j)]).toEqual([C]);
  });
  it('la ficha de un aliado da su daño en cifras y dice cuándo vuelve', () => {
    const j = Juego.nueva(3, 'medium');
    const s = j.g.seres.find((x) => x.bando === 'aliado')!;
    const t = describeAliado(j, s).join(' ');
    expect(t).toContain(`hace daño de sombra: ${s.ataque}`);
    expect(t).toMatch(/vuelve .*en la planta siguiente/);
    expect(t).not.toMatch(/a por ti|% de su ataque|te hiere/);
    for (const a of ALIADOS) {
      const x = j.invoca(a.id, j.jug.p, 'aliado', 20);
      if (x) expect(describeAliado(j, x).join(' ')).not.toMatch(/a por ti|% de su ataque|undefined|NaN/);
    }
  });
  it('quien se divide se cuenta al caer, con luz y a oscuras, y sus crías no prometen más', () => {
    const def = ENEMIGOS.find((e) => e.rasgos?.includes('divide'))!;
    for (const farol of [2, 0] as const) {
      const j = sala();
      j.jug.farol = farol;
      const s = pon(j, def.id, C + 1, { vida: 1, alerta: 2 });
      j.refresca();
      const l = narra(j.actua({ t: 'golpear', a: s.p }), j, (id) => (id === s.id && farol ? 'la Cosa' : 'algo')).map((x) => x.texto).join(' ');
      expect(l).toMatch(/cae.* y se parte en dos\./);
      expect(l).not.toContain('Aparece');
      const cria = j.enemigos().find((x) => x.turnos === -2)!;
      j.jug.farol = 2;
      j.refresca();
      expect(fichaCasilla(j, cria.p).titulo).toBe(`Cría de ${def.nombre}`);
    }
  });
});

describe('textos (T298, T299)', () => {
  it('lo que te pones cuenta el turno en curso', () => {
    const j = sala('contrabandista');
    j.jug.habilidades = [{ id: 'con_humo', nivel: 1, recarga: 0 }];
    j.refresca();
    const dice = Number(/durante (\d+) turnos, contando este/.exec(describeHabilidad('con_humo').join(' '))![1]);
    j.actua({ t: 'habilidad', i: 0, a: j.jug.p });
    expect(j.jug.estados.find((e) => e.e === 'oculto')!.turnos).toBe(dice - 1);
  });
  it('el cálculo va aparte de lo demás y no repite la cifra', () => {
    const j = sala();
    const lineas = HABILIDADES.filter((h) => h.tipo === 'activa').flatMap((h) => describeHabilidad(h.id, 1, cifrasReales(j, h)));
    lineas.push(...OBJETOS.flatMap((o) => describeObjeto(o.id, danoLimpio(j))));
    for (const t of lineas) {
      expect(t).not.toMatch(/: (\d+) \(\1\)/);
      expect(t).not.toMatch(/\([^)]*ataque[^)]*(recuperas|ignora)/);
    }
  });
  it('un estado se llama igual en todas partes', () => {
    for (const [e, v] of Object.entries(ESTADOS)) expect(v.nombre.toLowerCase()).toBe(NOMBRE_ESTADO[e as Estado]);
    const j = sala();
    const l = (e: Estado) => narra([{ t: 'estado', id: -1, p: C, e }], j, () => '')[0]!.texto;
    expect([l('oculto'), l('debil')]).toEqual(['Te ocultas.', 'Quedas débil.']);
  });
  it('quien acecha quieto no patrulla, y la sal que no se gasta no lleva cuenta', () => {
    const j = sala();
    const s = pon(j, ENEMIGOS.find((e) => e.conducta === 'emboscada')!.id, C + 2, { alerta: 1 });
    j.nivel.superficie[C - 1] = S.sal;
    j.nivel.supTurnos[C - 1] = 9961;
    j.refresca();
    expect(describeIntencion(j, s)).toMatch(/Acecha/);
    expect(fichaCasilla(j, C - 1).lineas.join(' ')).toMatch(/^Sal: /);
  });
  it('de quien lucha a tu lado no se dice que ya no te alcanza', () => {
    const j = Juego.nueva(3, 'medium');
    const s = j.g.seres.find((x) => x.bando === 'aliado')!;
    expect(narra([{ t: 'falla', id: s.id, p: s.p }], j, () => 'el Ánima')).toEqual([]);
  });
  it('ningún identificador sale en pantalla', () => {
    const ids = new Set([...HABILIDADES, ...OBJETOS, ...PACTOS, ...ENEMIGOS, ...JEFES, ...ALIADOS].map((x) => x.id).filter((x) => x.includes('_')));
    // Sin tilde o en jerga: así se escriben por dentro y nunca en una frase.
    const jerga = /\b(rapido|temeLuz|buscaLuz|comeLuz|raices|debil|fragil|lagrima|critico|veneno_|[a-zá-ú]+[A-Z]\w*)\b|undefined|NaN|\[object/;
    const mira = (t: string, de: string) => {
      expect(t, de).not.toMatch(jerga);
      for (const p of t.match(/[a-z]+(?:_[a-z]+)+/g) ?? []) expect(ids.has(p), `${de}: ${t}`).toBe(false);
    };
    for (const h of HABILIDADES) for (const n of [1, 2, 3]) describeHabilidad(h.id, n).forEach((t) => mira(t, h.id));
    for (const o of OBJETOS) describeObjeto(o.id).forEach((t) => mira(t, o.id));
    for (const p of PACTOS) describePacto(p.id).forEach((t) => mira(t, p.id));
    for (const e of [...ENEMIGOS, ...JEFES, ...ALIADOS]) describeEnemigo(e.id).forEach((t) => mira(t, e.id));
    const rasgos: RasgoEnemigo[] = ['vuela', 'nada', 'temeLuz', 'buscaLuz', 'comeLuz', 'rapido', 'pesado', 'espinoso', 'explota', 'divide', 'regenera', 'acorazado', 'velado'];
    const j = sala();
    const s = pon(j, LLANO.id, C + 1, { elite: true, alerta: 2 });
    j.refresca();
    for (const r of rasgos) {
      s.extra = r;
      expect(leeEntorno(j)).toMatch(/de élite \(/);
      mira(leeEntorno(j), r);
    }
    // Y jugando de verdad, con todo lo que se lee por el camino.
    for (const [i, c] of CLASES.entries()) {
      const g = Juego.nueva(40 + i, c.id, 0.3);
      const bot = creaBot('medio', i);
      for (let k = 0; k < 120 && g.g.estado === 'jugando'; k++) {
        const l = narra(g.actua(bot.decide(g)), g, () => 'algo').map((x) => x.texto);
        l.push(leeEntorno(g), ...g.enemigos().filter((x) => distancia(x.p, g.jug.p) < 6).flatMap((x) => fichaCasilla(g, x.p).lineas));
        for (const o of g.eleccion?.opciones ?? []) l.push(o.texto, o.detalle);
        for (const t of l) mira(t, c.id);
      }
    }
    expect(objeto('plomada').nombre).toBe('Plomada');
  });
});

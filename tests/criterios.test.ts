// Criterios de aceptación del BACKLOG que se pueden comprobar sin navegador.
import { describe, expect, it } from 'vitest';
import { decide as decideSonido } from '../src/audio/decision.ts';
import { creaBot } from '../src/bots/bots.ts';
import { CLASES, ENEMIGOS, JEFES } from '../src/datos/catalogo.ts';
import { Juego } from '../src/nucleo/motor.ts';
import { cifrasClase } from '../src/ui/fichas.ts';
import { T } from '../src/nucleo/tipos.ts';

/** Juega con el bot hasta el final o hasta `tope` acciones. */
function juega(j: Juego, semillaBot: number, tope: number, mira: (j: Juego, s: ReturnType<Juego['actua']>) => void): void {
  const bot = creaBot('medio', semillaBot);
  for (let i = 0; i < tope && j.g.estado === 'jugando'; i++) mira(j, j.actua(bot.decide(j)));
}

describe('criterios de aceptación', () => {
  it('T098/T099: ningún enemigo ni jefe repite la combinación de cuerpo, tonos y detalles', () => {
    const l = [...ENEMIGOS, ...JEFES].map((e) => JSON.stringify([e.aspecto.cuerpo, e.aspecto.tono, e.aspecto.tono2, e.aspecto.detalle ?? []]));
    expect(ENEMIGOS).toHaveLength(60);
    expect(JEFES).toHaveLength(10);
    expect(new Set(l).size).toBe(l.length);
  });

  it('T106: el agua sube justo en las casillas que siguen en el orden de marea, de tres en tres', () => {
    // Es la misma cuenta que pinta el lienzo (avisoMarea).
    for (let semilla = 1; semilla <= 20; semilla++) {
      const j = Juego.nueva(semilla, 'farero');
      const n = j.nivel;
      n.turnosAqui = n.marea - 4;
      let vistas = 0;
      for (let k = 0; k < 15; k++) {
        const sube = n.turnosAqui + 1 >= n.marea;
        const previstas = sube ? n.ordenMarea.slice(n.inundadas, n.inundadas + 3) : [];
        const antes = n.inundadas;
        j.g.seres = [];
        j.jug.p = n.salida;
        j.jug.vida = j.vidaMax();
        j.actua({ t: 'esperar' });
        expect(n.inundadas - antes).toBe(previstas.length);
        for (const p of previstas) expect(n.terreno[p]).toBe(T.profunda);
        vistas += previstas.length;
      }
      expect(vistas).toBeGreaterThan(20);
    }
  });

  it('T123: la misma semilla da el mismo faro, se juegue como se juegue', () => {
    const huella = (semilla: number, decisiones: number, clase: 'farero' | 'medium' = 'farero') => {
      const j = Juego.nueva(semilla, clase, 0);
      const r: string[] = [];
      let piso = -1;
      juega(j, decisiones, 900, () => {
        if (j.nivel.piso === piso) return;
        piso = j.nivel.piso;
        r.push(JSON.stringify([j.nivel.ordenMarea, j.nivel.entrada, j.nivel.salida, j.nivel.rasgos.map((x) => [x.tipo, x.p]), j.g.seres.filter((s) => s.bando === 'enemigo').map((s) => [s.def, s.elite, s.extra])]));
      });
      return r;
    };
    const l = [huella(77, 5), huella(77, 6), huella(77, 9, 'medium')];
    const n = Math.min(...l.map((x) => x.length));
    expect(n).toBeGreaterThan(2);
    for (const x of l) expect(x.slice(0, n)).toEqual(l[0]!.slice(0, n));
    expect(huella(78, 5)[0]).not.toBe(l[0]![0]);
  });

  it('T133: en partidas de verdad se oyen al menos 25 sonidos distintos', () => {
    const oidos = new Set<string>();
    CLASES.forEach(({ id: clase }, i) => juega(Juego.nueva(i + 1, clase, 0.5), i, 1200, (j, s) => {
      for (const q of decideSonido(s, j).toques) oidos.add(q.id);
    }));
    expect(oidos.size).toBeGreaterThanOrEqual(25);
  });
});

describe('la selección de clase no promete de más', () => {
  it('las cifras son las de una partida recién empezada', () => {
    for (const { id } of CLASES) {
      const j = Juego.nueva(99, id);
      expect(Object.fromEntries(cifrasClase(id))).toEqual({ Vida: j.jug.vida, Luz: j.luzMax(), Ataque: j.ataque(), Armadura: j.armadura() });
    }
  });
});

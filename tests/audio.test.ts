import { afterEach, describe, expect, it, vi } from 'vitest';
import { Sonido } from '../src/audio/audio.ts';
import { decide, familia, MAX_POR_TURNO } from '../src/audio/decision.ts';
import { compas, duracionCompas, PISTAS } from '../src/audio/musica.ts';
import { duracion, RECETAS, type Receta } from '../src/audio/recetas.ts';
import { HABILIDADES, JEFES } from '../src/datos/catalogo.ts';
import { Juego } from '../src/nucleo/motor.ts';
import { distancia } from '../src/nucleo/rejilla.ts';
import { S, T, type Ser, type Suceso } from '../src/nucleo/tipos.ts';

/** Partida con un enemigo visible pegado y otro lejano, a oscuras y tras un muro. */
function escena(): { j: Juego; cerca: Ser; oculto: Ser } {
  const j = Juego.nueva(11, 'farero');
  const n = j.nivel;
  for (let p = 0; p < 441; p++) if (n.terreno[p] !== T.vacio) n.terreno[p] = T.suelo;
  n.superficie.fill(S.nada);
  n.rasgos = [];
  j.jug.p = 10 * 21 + 10;
  const [cerca, oculto] = j.enemigos() as [Ser, Ser];
  j.g.seres = [cerca, oculto];
  cerca.p = 10 * 21 + 12;
  oculto.p = 10 * 21 + 5;
  for (let y = 5; y < 16; y++) n.terreno[y * 21 + 7] = T.muro;
  j.jug.farol = 2;
  j.cambiaVision();
  return { j, cerca, oculto };
}
const ids = (l: Suceso[], j: Juego, e?: Set<number>) => decide(l, j, e).toques.map((t) => t.id);

describe('recetas', () => {
  const todas = Object.entries(RECETAS) as [string, Receta][];
  it('hay más de 25 sonidos y ninguno repite síntesis', () => {
    expect(todas.length).toBeGreaterThan(25);
    expect(new Set(todas.map(([, r]) => JSON.stringify(r.capas))).size).toBe(todas.length);
  });
  it('los pasos y la interfaz son breves; nada supera 3 s', () => {
    for (const [id, r] of todas) expect(duracion(r), id).toBeLessThan(/^(paso|ui)_/.test(id) ? 0.25 : 3);
  });
});

describe('decisión de sonidos', () => {
  it('el paso depende del terreno', () => {
    const { j } = escena();
    const m: Suceso = { t: 'mueve', id: -1, de: j.jug.p - 1, a: j.jug.p, modo: 'paso' };
    expect(ids([m], j)).toEqual(['paso_piedra']);
    j.nivel.terreno[j.jug.p] = T.agua;
    expect(ids([m], j)).toEqual(['paso_agua']);
    j.nivel.terreno[j.jug.p] = T.vapor;
    expect(ids([m], j)).toEqual(['paso_metal']);
  });
  it('distingue tipo de daño, crítico y golpe recibido', () => {
    const { j, cerca: s } = escena();
    const d = (id: number, p: number, x = {}): Suceso => ({ t: 'dano', id, p, n: 5, tipo: 'rayo', ...x });
    expect(ids([d(s.id, s.p)], j)).toEqual(['golpe_rayo']);
    expect(ids([d(s.id, s.p, { critico: true })], j)).toEqual(['critico']);
    expect(ids([d(-1, j.jug.p)], j)).toEqual(['recibir']);
    expect(ids([d(-1, j.jug.p, { n: 0, absorbido: 5 })], j)).toEqual(['absorber']);
  });
  it('agrupa lo repetido en un solo toque algo más fuerte y colocado en su lado', () => {
    const { j, cerca: s } = escena();
    const uno: Suceso = { t: 'dano', id: s.id, p: s.p, n: 3, tipo: 'fuego' };
    const solo = decide([uno], j).toques[0]!;
    const { toques } = decide([uno, uno, uno], j);
    expect(toques).toHaveLength(1);
    expect(toques[0]!.vol).toBeGreaterThan(solo.vol);
    expect(solo.pan).toBeGreaterThan(0);
  });
  it('limita los toques por turno y conserva los importantes', () => {
    const { j, cerca: s } = escena();
    const p = j.jug.p;
    const lista: Suceso[] = [
      { t: 'mueve', id: -1, de: p, a: p, modo: 'paso' }, { t: 'luz', n: 3 }, { t: 'perlas', n: 2 }, { t: 'reliquia', id: 'x' },
      { t: 'cura', id: -1, p, n: 2 }, { t: 'escudo', id: -1, p, n: 2 }, { t: 'esquiva', id: -1, p }, { t: 'falla', id: s.id, p: s.p },
      { t: 'cofre', p }, { t: 'fanal', p }, { t: 'farol', modo: 2 }, { t: 'cauteriza', n: 9 }, { t: 'estado', id: -1, p, e: 'furia' }, { t: 'fin', resultado: 'derrota' },
    ];
    const r = ids(lista, j);
    expect(r).toHaveLength(MAX_POR_TURNO);
    expect(r).toEqual(expect.arrayContaining(['derrota', 'cofre', 'fanal', 'cauterizar']));
    expect(r).not.toContain('paso_piedra');
  });
  it('separa muerte normal, de élite y de jefe', () => {
    const { j, cerca: s } = escena();
    const m = (def: string): Suceso => ({ t: 'muere', id: s.id, p: s.p, def });
    expect(ids([m(s.def)], j)).toEqual(['muerte']);
    expect(ids([m(s.def)], j, new Set([s.id]))).toEqual(['muerte_elite']);
    expect(ids([m(JEFES[0]!.id)], j)).toEqual(['muerte_jefe']);
    expect(ids([m('ahogado')], j)).toEqual(['muerte_aliado']);
  });
  it('las habilidades activas se reparten en varias familias', () => {
    const f = new Set(HABILIDADES.filter((h) => h.tipo === 'activa').map(familia));
    expect(f.size).toBeGreaterThanOrEqual(8);
  });
});

describe('subtítulos y secretos', () => {
  it('nombra lo iluminado y subtitula vapor, marea y fase', () => {
    const { j, cerca: s } = escena();
    expect(j.ve(s)).toBe(2);
    expect(decide([{ t: 'alerta', id: s.id, p: s.p }], j).subtitulos[0]).toMatch(/Alerta: /);
    expect(decide([{ t: 'vapor', casillas: [j.jug.p + 1] }], j).subtitulos).toHaveLength(1);
    expect(decide([{ t: 'vapor', casillas: [22] }], j).subtitulos).toHaveLength(0);
    expect(decide([{ t: 'marea', casillas: [], inicio: true }], j).subtitulos[0]).toMatch(/marea/);
    expect(decide([{ t: 'marea', casillas: [], inicio: false }], j).subtitulos).toHaveLength(0);
    expect(decide([{ t: 'fase', id: s.id, p: s.p, nombre: 'Furia' }], j).subtitulos[0]).toMatch(/Furia/);
  });
  it('lo oculto solo da un ruido vago: sin nombre, dirección ni número', () => {
    const { j, oculto: o } = escena();
    expect(j.ve(o)).toBe(0);
    j.jug.farol = 0;
    j.cambiaVision();
    expect(j.oscuro()).toBe(true);
    const lista: Suceso[] = [
      { t: 'alerta', id: o.id, p: o.p },
      { t: 'mueve', id: o.id, de: o.p - 1, a: o.p, modo: 'paso' },
      { t: 'aparece', id: o.id, p: o.p, def: o.def },
      { t: 'dano', id: o.id, p: o.p, n: 4, tipo: 'fuego' },
      { t: 'estado', id: o.id, p: o.p, e: 'quemado' },
      { t: 'cura', id: o.id, p: o.p, n: 4 },
    ];
    expect(distancia(o.p, j.jug.p)).toBe(5);
    const d = decide(lista, j);
    expect(d.toques).toEqual([{ id: 'ruido_vago', en: 0, vol: 1, pan: 0 }]);
    expect(d.subtitulos.length).toBeGreaterThan(0);
    for (const s of d.subtitulos) expect(s).toMatch(/^\[(Algo|Un golpe)/);
  });
  it('con luz, los pasos ocultos no se anuncian', () => {
    const { j, oculto: o } = escena();
    expect(decide([{ t: 'mueve', id: o.id, de: o.p - 1, a: o.p, modo: 'paso' }], j)).toEqual({ toques: [], subtitulos: [] });
  });
});

describe('música', () => {
  for (const p of PISTAS) {
    it(`${p}: determinista, con notas válidas y sin densidad excesiva`, () => {
      const largo = duracionCompas(p);
      const vistos = new Set<string>();
      for (let n = 0; n < 32; n++) {
        const c = compas(p, n);
        expect(compas(p, n)).toEqual(c);
        expect(c.length).toBeGreaterThan(0);
        expect(c.length).toBeLessThan(40);
        for (const x of c) {
          expect(x.hz).toBeGreaterThan(20);
          expect(x.hz).toBeLessThan(5000);
          expect(x.en).toBeGreaterThanOrEqual(0);
          expect(x.en).toBeLessThan(largo);
          expect(x.dur).toBeGreaterThan(0);
          expect(Math.abs(x.pan)).toBeLessThanOrEqual(1);
        }
        vistos.add(JSON.stringify(c));
      }
      expect(vistos.size).toBeGreaterThan(8);
    });
  }
  it('cada pista tiene su propio material', () => {
    expect(new Set(PISTAS.map((p) => JSON.stringify([0, 1, 2, 3].map((n) => compas(p, n))))).size).toBe(PISTAS.length);
  });
});

describe('fachada sin WebAudio', () => {
  afterEach(() => vi.unstubAllGlobals());
  const usa = (s: Sonido) => {
    const { j, cerca } = escena();
    s.ambiente('galeria', false, 0.5);
    s.desbloquea();
    s.volumen(1, Number.NaN);
    s.interfaz('elegir');
    const subs = s.sucesos([{ t: 'alerta', id: cerca.id, p: cerca.p }], j);
    s.ambiente(null, true, 0);
    s.silencio();
    return subs;
  };
  it('no falla y sigue dando subtítulos', () => {
    expect(usa(new Sonido())).toHaveLength(1);
  });
  it('tolera un AudioContext que lanza al crearse', () => {
    vi.stubGlobal('AudioContext', class { constructor() { throw new Error('sin tarjeta'); } });
    expect(usa(new Sonido())).toHaveLength(1);
  });
});

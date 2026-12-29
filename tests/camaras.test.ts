import { describe, expect, it } from 'vitest';
import { CAMARAS } from '../src/datos/camaras.ts';
import { PAGINAS } from '../src/datos/cuaderno.ts';
import { Azar } from '../src/nucleo/azar.ts';
import { GUARDIAS, MAX_GUARDIA, reglasGuardia } from '../src/nucleo/guardias.ts';
import { BIOMAS, generaPlanta } from '../src/nucleo/mapa.ts';
import { Juego } from '../src/nucleo/motor.ts';
import { distancias, esSolido, VECINOS } from '../src/nucleo/rejilla.ts';
import { S, T } from '../src/nucleo/tipos.ts';

describe('cámaras', () => {
  const plantas = Array.from({ length: 600 }, (_, s) => {
    const piso = [0, 1, 3, 4, 6, 7, 9, 10, 12, 13][s % 10]!;
    return generaPlanta(new Azar(s * 977 + 5), piso);
  });
  const con = plantas.filter((p) => p.nivel.camara);

  it('salen en al menos un tercio de las plantas y aparecen todos los tipos', () => {
    expect(con.length).toBeGreaterThan(plantas.length / 3);
    expect(new Set(con.map((p) => p.nivel.camara!.tipo)).size).toBe(CAMARAS.length);
  });
  it('se puede entrar y llegar a todo lo que guardan', () => {
    for (const { nivel: n } of con) {
      const rasgos = new Set(n.rasgos.map((r) => r.p));
      const d = distancias(n.entrada, (p) => !esSolido(n.terreno[p]!) && n.terreno[p] !== T.sima && !rasgos.has(p));
      for (const p of n.camara!.casillas) {
        if (rasgos.has(p)) expect(VECINOS[p]!.some((v) => d[v]! >= 0)).toBe(true);
        else expect(d[p]).toBeGreaterThanOrEqual(0);
      }
      expect(n.camara!.casillas).not.toContain(n.entrada);
      expect(n.camara!.casillas).not.toContain(n.salida);
    }
  });
  it('cada una lleva lo suyo', () => {
    for (const { nivel: n, guardas } of con) {
      const c = n.camara!;
      const dentro = n.rasgos.filter((r) => c.casillas.includes(r.p));
      const sup = (s: number) => c.casillas.filter((p) => n.superficie[p] === s).length;
      if (c.tipo === 'tesoro') expect([dentro.filter((r) => r.tipo === 'cofre').length, guardas.filter((g) => g.elite).length]).toEqual([2, 1]);
      if (c.tipo === 'relicario') expect(dentro.some((r) => r.abisal) && sup(S.tinta) >= 6).toBe(true);
      if (c.tipo === 'polvorin') expect(sup(S.aceite)).toBeGreaterThanOrEqual(5);
      if (c.tipo === 'nido') expect(guardas.length).toBe(3);
      if (c.tipo === 'salinas') expect(sup(S.sal)).toBe(6);
      if (c.tipo === 'velas') expect(dentro.some((r) => r.tipo === 'santuario')).toBe(true);
      if (c.tipo === 'cisterna') expect(n.suelo.filter((x) => n.terreno[x.p] === T.profunda && x.tipo === 'perlas').length).toBeGreaterThanOrEqual(4);
    }
  });
  it('se anuncian una sola vez, al entrar, y no por lo que prueben los bots', () => {
    let j = Juego.nueva(1, 'farero');
    for (let s = 2; !j.nivel.camara; s++) j = Juego.nueva(s, 'farero');
    const c = j.nivel.camara!;
    const p = c.casillas.find((q) => j.libre(q))!;
    j.g.seres = [];
    const puerta = VECINOS[p]!.find((q) => j.libre(q))!;
    const entra = (x: Juego) => {
      x.jug.p = puerta;
      x.nivel.camara!.vista = false;
      x.refresca();
      return x.actua({ t: 'mover', a: p }).filter((e) => e.t === 'camara').length;
    };
    const k = j.clona();
    entra(k);
    expect(j.nivel.camara!.vista).toBe(false);
    expect(entra(j)).toBe(1);
    expect(j.actua({ t: 'mover', a: puerta }).some((e) => e.t === 'camara')).toBe(false);
  });
});

describe('cuaderno de guardia', () => {
  it('veinte páginas distintas, cuatro por bioma y en orden de etapa', () => {
    expect(PAGINAS).toHaveLength(20);
    expect(new Set(PAGINAS.map((p) => p.texto)).size).toBe(20);
    PAGINAS.forEach((p, i) => expect(p.bioma).toBe(BIOMAS[Math.floor(i / 4)]));
  });
  it('todas se pueden encontrar, en su bioma, y recogerlas avisa', () => {
    const vistas = new Set<number>();
    for (let s = 0; s < 900; s++) {
      const { nivel: n } = generaPlanta(new Azar(s * 31), [0, 3, 6, 9, 12][s % 5]!);
      for (const x of n.suelo) if (x.tipo === 'pagina') {
        expect(PAGINAS[x.n]!.bioma).toBe(n.bioma);
        vistas.add(x.n);
      }
    }
    expect(vistas.size).toBe(20);
    const j = Juego.nueva(3, 'farero');
    j.g.seres = [];
    const q = VECINOS[j.jug.p]!.find((v) => j.libre(v))!;
    j.nivel.suelo = [{ p: q, tipo: 'pagina', n: 7 }];
    expect(j.actua({ t: 'mover', a: q })).toContainEqual({ t: 'pagina', n: 7 });
    expect(j.nivel.suelo).toHaveLength(0);
  });
});

describe('guardias', () => {
  it('cada grado añade una sola regla y conserva las anteriores', () => {
    expect(GUARDIAS).toHaveLength(8);
    for (let n = 1; n <= MAX_GUARDIA; n++) expect(reglasGuardia(n)).not.toEqual(reglasGuardia(n - 1));
    expect(reglasGuardia(0)).toEqual({ marea: 0, luzAlBajar: 0, elite: 0, presupuesto: 0, vidaJefe: 1, dano: 1, danoJefe: 1, sinBotiquin: false });
  });
  it('se notan en la partida', () => {
    const a = Juego.nueva(5, 'farero');
    const b = Juego.nueva(5, 'farero', 1, 8);
    expect(b.nivel.marea).toBeLessThan(a.nivel.marea);
    expect(b.jug.consumibles).toEqual([]);
    const pega = (j: Juego) => j.enemigos().reduce((x, s) => x + s.ataque, 0);
    expect(pega(b)).toBeGreaterThan(pega(a));
    expect(b.nivel.terreno).toEqual(a.nivel.terreno);
  });
});

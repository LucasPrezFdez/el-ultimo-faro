import { describe, expect, it } from 'vitest';
import { Juego } from '../src/nucleo/motor.ts';
import { almacenMemoria, borraPartida, cargaAjustes, cargaPartida, CLAVES, exporta, guardaAjustes, guardaPartida, importa, valida } from '../src/ui/guardado.ts';
import { abandona, anota, cargaProgreso, guardaProgreso, LOGROS, progresoNuevo } from '../src/ui/progreso.ts';

const nueva = () => Juego.nueva(11, 'buzo');

describe('guardado', () => {
  it('guarda y recupera el mismo estado', () => {
    const a = almacenMemoria();
    const j = nueva();
    j.actua({ t: 'esperar' });
    guardaPartida(a, j.g);
    expect(cargaPartida(a).partida).toEqual(j.g);
    borraPartida(a);
    expect(cargaPartida(a).partida).toBeNull();
  });
  it('si el guardado se daña recupera el comienzo de la planta y aparta lo dañado', () => {
    const a = almacenMemoria();
    const j = nueva();
    guardaPartida(a, j.g);
    const inicio = structuredClone(j.g);
    j.actua({ t: 'esperar' });
    guardaPartida(a, j.g);
    a.setItem(CLAVES.partida, a.getItem(CLAVES.partida)!.slice(0, 500));
    const r = cargaPartida(a);
    expect(r.partida).toEqual(inicio);
    expect(r.aviso).toMatch(/recuperado/);
    expect(a.getItem(CLAVES.danada)).toHaveLength(500);
  });
  it('sin copia válida no rompe y avisa', () => {
    const a = almacenMemoria();
    a.setItem(CLAVES.partida, '{"version":99}');
    const r = cargaPartida(a);
    expect(r.partida).toBeNull();
    expect(r.aviso).toMatch(/versión/);
  });
  it('una partida terminada no se puede continuar', () => {
    const a = almacenMemoria();
    const j = nueva();
    j.g.estado = 'derrota';
    guardaPartida(a, j.g);
    expect(cargaPartida(a).partida).toBeNull();
  });
  it('rechaza datos imposibles', () => {
    const rompe = (f: (g: any) => void) => {
      const g = structuredClone(nueva().g) as any;
      f(g);
      return valida(g);
    };
    expect(rompe(() => {})).toHaveProperty('partida');
    for (const f of [
      (g: any) => (g.jugador.arma = 'no_existe'),
      (g: any) => (g.nivel.terreno.length = 10),
      (g: any) => (g.nivel.terreno[5] = null),
      (g: any) => (g.jugador.p = 9999),
      (g: any) => (g.jugador.vida = 'mucha'),
      (g: any) => (g.nivel.piso = 80),
      (g: any) => delete g.jugador.reliquias,
      (g: any) => (g.seres = [{ def: 'x' }]),
      (g: any) => (g.estado = 'raro'),
    ])
      expect(rompe(f)).toHaveProperty('error');
    for (const x of [null, 3, [], 'x', {}]) expect(valida(x)).toHaveProperty('error');
  });
  it('exporta e importa; detecta textos alterados', async () => {
    const j = nueva();
    const t = await exporta(j.g);
    expect(t.length).toBeLessThan(6000);
    expect(await importa(`  ${t.slice(0, 40)}\n${t.slice(40)} `)).toEqual({ partida: j.g });
    expect(await importa(t.slice(0, -8))).toHaveProperty('error');
    expect(await importa('hola')).toHaveProperty('error');
  });
  it('ajustes: conserva lo válido y corrige lo demás', () => {
    const a = almacenMemoria();
    expect(cargaAjustes(a, true).movimientoReducido).toBe(true);
    guardaAjustes(a, { ...cargaAjustes(a), escalaTexto: 1.3, paleta: 'rojoverde', teclas: { farol: 'k' } });
    expect(cargaAjustes(a)).toMatchObject({ escalaTexto: 1.3, paleta: 'rojoverde', teclas: { farol: 'k' } });
    a.setItem(CLAVES.ajustes, '{"escalaTexto":9,"paleta":"x","volumenMusica":"alto","velocidad":3}');
    expect(cargaAjustes(a)).toMatchObject({ escalaTexto: 1, paleta: 'normal', velocidad: 1 });
  });
});

describe('progreso', () => {
  it('hay al menos 20 logros con id y nombre únicos', () => {
    expect(LOGROS.length).toBeGreaterThanOrEqual(20);
    expect(new Set(LOGROS.map((l) => l.id)).size).toBe(LOGROS.length);
    expect(new Set(LOGROS.map((l) => l.nombre)).size).toBe(LOGROS.length);
  });
  it('ningún logro se regala al empezar', () => {
    const p = progresoNuevo();
    expect(anota(p, nueva().g, [], 'hoy')).toEqual([]);
  });
  it('anota bajas, victorias y logros una sola vez', () => {
    const p = progresoNuevo();
    const j = nueva();
    const def = j.g.seres.find((s) => s.bando === 'enemigo')!.def;
    const l = anota(p, j.g, [{ t: 'muere', id: 1, p: 1, def }], 'hoy');
    expect(l.map((x) => x.id)).toContain('primera_baja');
    expect(p.enemigos[def]).toBe(1);
    expect(anota(p, j.g, [], 'hoy')).toEqual([]);
    j.g.estado = 'victoria';
    j.g.turno = 900;
    const v = anota(p, j.g, [{ t: 'fin', resultado: 'victoria' }], 'hoy').map((x) => x.id);
    expect(v).toEqual(expect.arrayContaining(['victoria', 'rapido', 'sinpactos', 'sobrado']));
    expect(p.clases.buzo).toMatchObject({ partidas: 1, victorias: 1 });
    abandona(p, nueva().g);
    expect(p.clases.buzo).toMatchObject({ partidas: 2, victorias: 1 });
  });
  it('sobrevive a la ida y vuelta y a datos basura', () => {
    const a = almacenMemoria();
    const p = progresoNuevo();
    p.objetos.push('vendas');
    p.tutorial = true;
    guardaProgreso(a, p);
    expect(cargaProgreso(a)).toEqual(p);
    a.setItem(CLAVES.progreso, '{"objetos":7,"enemigos":[1],"clases":{"buzo":{}}}');
    expect(cargaProgreso(a)).toEqual(progresoNuevo());
  });
});

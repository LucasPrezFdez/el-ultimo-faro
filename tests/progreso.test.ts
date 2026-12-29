import { describe, expect, it } from 'vitest';
import { decide } from '../src/audio/decision.ts';
import { CAMARAS } from '../src/datos/camaras.ts';
import { CLASES } from '../src/datos/catalogo.ts';
import { PAGINAS } from '../src/datos/cuaderno.ts';
import { GUARDIAS, MAX_GUARDIA } from '../src/nucleo/guardias.ts';
import { Juego } from '../src/nucleo/motor.ts';
import { PLANTAS, type Clase, type Partida } from '../src/nucleo/tipos.ts';
import { diaDe, faroDelDia, fechaLocal, marcaDe, mejor, textoCompartir, type MarcaDia } from '../src/ui/dia.ts';
import { finalDe, LUZ_PLENA } from '../src/ui/finales.ts';
import { almacenMemoria, CLAVES, exporta, importa, valida } from '../src/ui/guardado.ts';
import { fichaCasilla, leeEntorno, narra } from '../src/ui/narrador.ts';
import { abandona, anota, cargaProgreso, estrena, guardaProgreso, LibroProgreso, progresoNuevo, type Progreso } from '../src/ui/progreso.ts';
import { C, sala } from './ayudas.ts';

/** Partida terminada, sin jugarla. */
const acabada = (c: Clase, o: Partial<Partida> = {}, semilla = 3): Partida => {
  const g = structuredClone(Juego.nueva(semilla, c).g);
  return Object.assign(g, { estado: 'victoria' as const, turno: 900 }, o);
};
const gana = (p: Progreso, g: Partida) => anota(p, g, [{ t: 'fin', resultado: g.estado as 'victoria' | 'derrota' }], '2026-01-01');

describe('guardias', () => {
  it('ganar en un grado abre el siguiente, solo para esa clase y hasta el último', () => {
    const p = progresoNuevo();
    for (let n = 0; n <= MAX_GUARDIA; n++) {
      gana(p, acabada('farero', { guardia: n }));
      expect(p.clases.farero!.guardia).toBe(Math.min(MAX_GUARDIA, n + 1));
    }
    gana(p, acabada('buzo'));
    expect(p.clases.buzo!.guardia).toBe(1);
    // Repetir una fácil no quita nada.
    gana(p, acabada('farero', { guardia: 0 }));
    expect(p.clases.farero!.guardia).toBe(MAX_GUARDIA);
  });
  it('ni perder, ni abandonar, ni el modo sereno abren nada', () => {
    const p = progresoNuevo();
    gana(p, acabada('farero', { estado: 'derrota' }));
    gana(p, acabada('farero', { ayuda: 0.75 }));
    abandona(p, acabada('farero'));
    expect(p.clases.farero).toMatchObject({ partidas: 3, victorias: 1, guardia: 0 });
  });
  it('el progreso antiguo se lee y quien ya había ganado abre la primera', () => {
    const a = almacenMemoria();
    a.setItem(CLAVES.progreso, JSON.stringify({ clases: { farero: { partidas: 4, victorias: 1, mejorPlanta: 15 }, buzo: { partidas: 2, victorias: 0, mejorPlanta: 6 } }, tutorial: true }));
    const p = cargaProgreso(a);
    expect(p.clases.farero).toEqual({ partidas: 4, victorias: 1, mejorPlanta: 15, guardia: 1, elegida: 0 });
    expect(p.clases.buzo!.guardia).toBe(0);
    expect(p).toMatchObject({ tutorial: true, paginas: [], dias: {} });
  });
  it('lo imposible se descarta al cargar', () => {
    const a = almacenMemoria();
    const m = { partidas: 1, victorias: 0, mejorPlanta: 3 };
    a.setItem(CLAVES.progreso, JSON.stringify({
      clases: { farero: { ...m, guardia: 99, elegida: 7 }, buzo: { ...m, guardia: 2, elegida: 5 } },
      paginas: [3, 3, -1, 2.5, 'x', PAGINAS.length, 0],
      dias: { '2026-02-03': { planta: 99, turnos: 1 }, '2026-02-04': { planta: 5, turnos: 80, victoria: 'sí' }, ayer: null },
    }));
    const p = cargaProgreso(a);
    expect(p.clases.farero).toMatchObject({ guardia: 0, elegida: 0 });
    expect(p.clases.buzo).toMatchObject({ guardia: 2, elegida: 2 });
    expect(p.paginas).toEqual([3, 0]);
    expect(p.dias).toEqual({ '2026-02-03': null, '2026-02-04': { planta: 5, turnos: 80, victoria: false, sereno: false } });
  });
  it('dos pestañas suman lo que consigue cada una', () => {
    const a = almacenMemoria();
    const [una, otra] = [new LibroProgreso(a), new LibroProgreso(a)];
    gana(una.lee(), acabada('farero'));
    una.guarda();
    gana(otra.lee(), acabada('medium', { guardia: 2 }));
    anota(otra.lee(), acabada('medium', { estado: 'jugando' }), [{ t: 'pagina', n: 4 }], '');
    otra.guarda();
    anota(una.lee(), acabada('farero', { estado: 'jugando' }), [{ t: 'pagina', n: 9 }, { t: 'pagina', n: 4 }], '');
    una.guarda();
    const p = cargaProgreso(a);
    expect([p.clases.farero!.guardia, p.clases.medium!.guardia]).toEqual([1, 3]);
    expect(p.paginas).toEqual([4, 9]);
    guardaProgreso(a, p);
    expect(cargaProgreso(a)).toEqual(p);
  });
  it('recuerda el grado elegido para cada clase', () => {
    const p = progresoNuevo();
    estrena(p, 'farero', 0);
    expect(p.clases).toEqual({});
    gana(p, acabada('farero', { guardia: 2 }));
    estrena(p, 'farero', 2);
    expect(p.clases.farero!.elegida).toBe(2);
    // El faro del día no lleva guardia y no cambia lo elegido.
    estrena(p, 'farero', 0, '2026-01-01');
    expect(p.clases.farero!.elegida).toBe(2);
  });
  it('la partida guardada conserva el grado y se rechaza uno imposible', async () => {
    const g = Juego.nueva(5, 'buzo', 1, 6).g;
    const r = await importa(await exporta(g));
    expect('partida' in r && r.partida.guardia).toBe(6);
    for (const guardia of [-1, MAX_GUARDIA + 1, 1.5, '3', null]) expect(valida({ ...structuredClone(g), guardia })).toHaveProperty('error');
    const vieja = structuredClone(g);
    delete vieja.guardia;
    expect(valida(vieja)).toHaveProperty('partida');
    expect(GUARDIAS).toHaveLength(MAX_GUARDIA);
  });
});

describe('validación de cámaras y páginas', () => {
  const con = (f: (n: any) => void) => {
    const g = structuredClone(Juego.nueva(5, 'buzo').g);
    f(g.nivel);
    return valida(g);
  };
  it('acepta las buenas y rechaza las dañadas', () => {
    expect(con((n) => (n.camara = { tipo: 'nido', casillas: [40, 41], vista: false }))).toHaveProperty('partida');
    expect(con((n) => n.rasgos.push({ tipo: 'cofre', p: 30, usado: false, abisal: true }))).toHaveProperty('partida');
    expect(con((n) => n.suelo.push({ tipo: 'pagina', p: 30, n: PAGINAS.length - 1 }))).toHaveProperty('partida');
    for (const f of [
      (n: any) => (n.camara = null),
      (n: any) => (n.camara = { tipo: 'desván', casillas: [40], vista: false }),
      (n: any) => (n.camara = { tipo: 'nido', casillas: [9999], vista: false }),
      (n: any) => (n.camara = { tipo: 'nido', casillas: [40] }),
      (n: any) => n.rasgos.push({ tipo: 'cofre', p: 30, usado: false, abisal: 'sí' }),
      (n: any) => n.suelo.push({ tipo: 'pagina', p: 30, n: PAGINAS.length }),
      (n: any) => n.suelo.push({ tipo: 'pagina', p: 30, n: 0.5 }),
    ])
      expect(con(f)).toHaveProperty('error');
  });
});

describe('faro del día', () => {
  const fechas = Array.from({ length: 120 }, (_, i) => fechaLocal(new Date(2026, 0, 1 + i)));
  it('la fecha es la del reloj local y da siempre la misma torre', () => {
    expect(fechaLocal(new Date(2026, 0, 5, 0, 1))).toBe('2026-01-05');
    expect(fechaLocal(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
    expect(faroDelDia('2026-03-04')).toEqual(faroDelDia('2026-03-04'));
    expect(new Set(fechas.map((f) => faroDelDia(f).semilla)).size).toBe(fechas.length);
    expect(new Set(fechas.map((f) => faroDelDia(f).clase)).size).toBe(CLASES.length);
  });
  it('gana quien enciende la lámpara, luego quien baja más y luego quien tarda menos', () => {
    const m = (planta: number, turnos: number, victoria = false): MarcaDia => ({ planta, turnos, victoria, sereno: false });
    expect(mejor(null, m(1, 5))).toEqual(m(1, 5));
    expect(mejor(m(15, 200), m(15, 900, true)).victoria).toBe(true);
    expect(mejor(m(7, 100), m(6, 10)).planta).toBe(7);
    expect(mejor(m(7, 100), m(7, 90)).turnos).toBe(90);
  });
  it('guarda la mejor marca del día empezado y olvida los viejos', () => {
    const p = progresoNuevo();
    for (const f of fechas.slice(0, 20)) estrena(p, faroDelDia(f).clase, 0, f);
    expect(Object.keys(p.dias)).toEqual(fechas.slice(13, 20));
    const f = fechas[15]!;
    const { clase, semilla } = faroDelDia(f);
    const cae = (piso: number, turno: number) => {
      const g = acabada(clase, { estado: 'derrota', turno }, semilla);
      g.nivel.piso = piso;
      return g;
    };
    gana(p, cae(6, 300));
    gana(p, cae(4, 200));
    expect(p.dias[f]).toEqual({ planta: 7, turnos: 300, victoria: false, sereno: false });
    // Volver a empezarlo no borra la marca.
    estrena(p, clase, 0, f);
    expect(p.dias[f]!.planta).toBe(7);
  });
  it('otra semilla, otra clase o una guardia no cuentan', () => {
    const f = '2026-05-06';
    const { clase, semilla } = faroDelDia(f);
    const otra = CLASES.find((c) => c.id !== clase)!.id;
    expect(diaDe(acabada(clase, {}, semilla), [f])).toBe(f);
    expect(diaDe(acabada(clase, {}, semilla), [])).toBeUndefined();
    expect(diaDe(acabada(otra, {}, semilla), [f])).toBeUndefined();
    expect(diaDe(acabada(clase, {}, semilla + 1), [f])).toBeUndefined();
    expect(diaDe(acabada(clase, { guardia: 1 }, semilla), [f])).toBeUndefined();
  });
  it('el texto para compartir dice fecha, clase y resultado, y nada más', () => {
    const f = '2026-05-06';
    const { clase, semilla } = faroDelDia(f);
    const g = acabada(clase, { estado: 'derrota', turno: 1, ayuda: 0.5 }, semilla);
    const t = textoCompartir(f, marcaDe(g));
    expect(t).toContain('6 de mayo de 2026');
    expect(t).toContain(CLASES.find((c) => c.id === clase)!.nombre);
    expect(t).toContain('Planta 1 de 15, 1 turno, modo sereno');
    expect(t.split('\n')[2]).toHaveLength(PLANTAS);
    expect(t).not.toMatch(/https?:|localhost|@/);
  });
});

describe('cámaras, páginas y finales en palabras y sonido', () => {
  it('la bitácora nombra la cámara y copia la página', () => {
    const j = sala();
    for (const c of CAMARAS) {
      const [l] = narra([{ t: 'camara', tipo: c.id }], j, () => '');
      expect(l!.texto).toContain(c.nombre);
      expect(l!.texto).toContain(c.texto);
    }
    PAGINAS.forEach((x, n) => {
      const [l] = narra([{ t: 'pagina', n }], j, () => '');
      expect(l!.texto).toContain(x.texto);
      expect(l!.texto).toContain(x.firma);
    });
  });
  it('la página y el cofre abisal se nombran en el suelo y al leer el entorno', () => {
    const j = sala();
    j.nivel.suelo.push({ p: C + 1, tipo: 'pagina', n: 2 });
    j.nivel.rasgos.push({ p: C - 2, tipo: 'cofre', usado: false, abisal: true });
    j.nivel.explorado.fill(1);
    j.refresca();
    expect(fichaCasilla(j, C + 1).lineas.join()).toMatch(/página/);
    expect(fichaCasilla(j, C - 2).titulo).toBe('Cofre abisal');
    expect(leeEntorno(j)).toMatch(/Página del cuaderno, 1 al este/);
    expect(leeEntorno(j)).toMatch(/Cofre abisal, 2 al oeste/);
  });
  it('cada suceso tiene su sonido', () => {
    const j = sala();
    expect(decide([{ t: 'camara', tipo: 'nido' }], j).toques.map((x) => x.id)).toEqual(['camara']);
    expect(decide([{ t: 'pagina', n: 0 }], j).toques.map((x) => x.id)).toEqual(['pagina']);
  });
  it('el final depende de si queda la mitad del depósito', () => {
    const j = sala();
    j.jug.luz = j.luzMax() * LUZ_PLENA;
    const pleno = finalDe(j);
    j.jug.luz -= 0.1;
    const tenue = finalDe(j);
    expect([pleno.id, tenue.id]).toEqual(['plena', 'tenue']);
    expect(pleno.texto).not.toBe(tenue.texto);
    j.g.estado = 'victoria';
    expect(narra([{ t: 'fin', resultado: 'victoria' }], j, () => '').at(-1)!.texto).toBe(tenue.linea);
  });
});

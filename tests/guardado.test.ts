import { describe, expect, it } from 'vitest';
import { CLASES, OBJETOS } from '../src/datos/catalogo.ts';
import { Azar } from '../src/nucleo/azar.ts';
import { Juego } from '../src/nucleo/motor.ts';
import { VECINOS } from '../src/nucleo/rejilla.ts';
import { alternaSilencio, AJUSTES_BASE } from '../src/ui/ajustes.ts';
import { almacenDelNavegador, almacenMemoria, borraPartida, cargaAjustes, cargaPartida, CLAVES, exporta, guardaAjustes, guardaPartida, importa, valida } from '../src/ui/guardado.ts';
import { abandona, anota, cargaProgreso, guardaProgreso, LibroProgreso, LOGROS, progresoNuevo } from '../src/ui/progreso.ts';
import { accionAlAzar } from './ayudas.ts';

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
  it('rechaza partidas incompletas o con contenido de otro tipo', () => {
    const con = OBJETOS.find((o) => o.hueco === 'consumible')!.id;
    const eleccion = (o: object) => ({ tipo: 'forja', titulo: 'x', texto: 'x', opciones: [{ texto: 'x', detalle: '', disponible: true, accion: { t: 'nada' }, ...o }] });
    const con1 = (f: (g: any) => void) => {
      const g = structuredClone(nueva().g) as any;
      f(g);
      return valida(g);
    };
    expect(con1((g) => (g.pendientes = [eleccion({})]))).toHaveProperty('partida');
    expect(con1((g) => (g.jugador.consumibles = [con]))).toHaveProperty('partida');
    for (const f of [
      (g: any) => delete g.turno,
      (g: any) => (g.jugador.vida = -5),
      (g: any) => (g.jugador.luz = null),
      (g: any) => (g.pendientes = [{}]),
      (g: any) => (g.pendientes = [eleccion({ disponible: false })]),
      (g: any) => (g.pendientes = [eleccion({ accion: { t: 'aprender', id: con } })]),
      (g: any) => (g.jugador.consumibles = [g.seres[0].def]),
      (g: any) => (g.jugador.arma = con),
      (g: any) => (g.jugador.pactos = [con]),
      (g: any) => (g.jugador.habilidades[0].id = con),
      (g: any) => (g.seres[0].def = con),
      (g: any) => delete g.seres[0].vida,
      (g: any) => delete g.seres[0].intencion,
      (g: any) => (g.jugador.estados = [{ e: 'raro', turnos: 1, pot: 1 }]),
      (g: any) => delete g.marcas.luzGastada,
    ])
      expect(con1(f), String(f)).toHaveProperty('error');
  });
  it('acepta cualquier momento de una partida de verdad', () => {
    for (let s = 1; s <= 12; s++) {
      const j = Juego.nueva(s, CLASES[s % CLASES.length]!.id, 0.1);
      const a = new Azar(s);
      for (let n = 0; n < 500 && j.g.estado === 'jugando'; n++) {
        // Bajar a menudo recorre biomas, jefes y elecciones.
        if (n % 25 === 24 && !j.eleccion && !j.jefeVivo()) {
          j.jug.p = j.nivel.salida;
          j.refresca();
          j.actua({ t: 'bajar' });
        } else j.actua(accionAlAzar(j, a));
        if (n % 5 && !j.eleccion) continue;
        const r = valida(JSON.parse(JSON.stringify(j.g)));
        if ('error' in r) throw new Error(`semilla ${s}, turno ${j.g.turno}: ${r.error}`);
      }
    }
  });
  it('acepta las elecciones de todos los rasgos del mapa', () => {
    const vistas = new Set<string>();
    for (let s = 1; s <= 80 && vistas.size < 5; s++) {
      const j = Juego.nueva(s, 'farero', 0.1);
      for (let k = 0; k < 6; k++) {
        for (const r of j.nivel.rasgos) {
          const p = VECINOS[r.p]!.find((q) => j.libre(q));
          if (p === undefined || r.usado) continue;
          j.g.seres = [];
          j.jug.p = p;
          j.jug.perlas = 90;
          j.refresca();
          j.actua({ t: 'mover', a: r.p });
          for (let n = 0; j.eleccion && n < 9; n++) {
            vistas.add(j.eleccion.tipo);
            const v = valida(JSON.parse(JSON.stringify(j.g)));
            if ('error' in v) throw new Error(`${j.eleccion.tipo}, semilla ${s}: ${v.error}`);
            j.actua({ t: 'elegir', i: j.eleccion.opciones.findLastIndex((o) => o.disponible) });
          }
        }
        if (j.g.estado !== 'jugando') break;
        j.g.seres = [];
        j.jug.p = j.nivel.salida;
        j.refresca();
        j.actua({ t: 'bajar' });
        while (j.eleccion) j.actua({ t: 'elegir', i: j.eleccion.opciones.findLastIndex((o) => o.disponible) });
      }
    }
    expect([...vistas].sort()).toEqual(['altar', 'botin', 'forja', 'mercader', 'santuario']);
  });
  it('con el almacén lleno se sigue leyendo; solo pasa a memoria si está bloqueado', () => {
    const a = almacenMemoria();
    guardaPartida(a, nueva().g);
    const lleno = { getItem: a.getItem, removeItem: a.removeItem, setItem: () => { throw new Error('QuotaExceededError'); } };
    const n = almacenDelNavegador(() => lleno);
    expect(n.temporal).toBeUndefined();
    expect(cargaPartida(n).partida).toEqual(nueva().g);
    expect(guardaPartida(n, nueva().g)).toBe(false);
    expect(almacenDelNavegador(() => { throw new Error('SecurityError'); }).temporal).toBe(true);
  });
  it('traer una partida renueva la copia aunque la planta esté empezada', () => {
    const a = almacenMemoria();
    guardaPartida(a, Juego.nueva(99, 'farero').g);
    const j = nueva();
    j.actua({ t: 'esperar' });
    guardaPartida(a, j.g, true);
    a.setItem(CLAVES.partida, '{');
    expect(cargaPartida(a).partida).toEqual(j.g);
  });
  it('si la copia no cabe no queda la de otra partida', () => {
    const a = almacenMemoria();
    guardaPartida(a, Juego.nueva(99, 'farero').g);
    const justo = { ...a, setItem: (k: string, v: string) => { if (k === CLAVES.copia) throw new Error('lleno'); a.setItem(k, v); } };
    expect(guardaPartida(justo, nueva().g)).toBe(true);
    expect(a.getItem(CLAVES.copia)).toBeNull();
  });
  it('no deja traer una partida terminada', async () => {
    const j = nueva();
    j.g.estado = 'victoria';
    expect(await importa(await exporta(j.g))).toEqual({ error: 'Esa partida ya había terminado.' });
  });
  it('silenciar y volver devuelve los volúmenes, también tras recargar', () => {
    const a = almacenMemoria();
    const x = { ...AJUSTES_BASE, volumenEfectos: 0.2, volumenMusica: 0 };
    expect(alternaSilencio(x)).toBe(true);
    expect(x).toMatchObject({ volumenEfectos: 0, volumenMusica: 0 });
    guardaAjustes(a, x);
    const y = cargaAjustes(a);
    expect(alternaSilencio(y)).toBe(false);
    expect(y).toMatchObject({ volumenEfectos: 0.2, volumenMusica: 0 });
  });
  it('exporta e importa; detecta textos alterados', async () => {
    const j = nueva();
    const t = await exporta(j.g);
    expect(t.length).toBeLessThan(6000);
    expect(await importa(`  ${t.slice(0, 40)}\n${t.slice(40)} `)).toEqual({ partida: j.g });
    expect(await importa(t.slice(0, -8))).toHaveProperty('error');
    expect(await importa('hola')).toHaveProperty('error');
  });
  it('movimiento reducido: manda el sistema mientras no se elija a mano (T144)', () => {
    const a = almacenMemoria();
    const x = cargaAjustes(a, false);
    x.volumenMusica = 0.1;
    guardaAjustes(a, x);
    expect(cargaAjustes(a, true)).toMatchObject({ movimientoReducido: true, movimientoElegido: false, volumenMusica: 0.1 });
    expect(cargaAjustes(a, false).movimientoReducido).toBe(false);
    for (const v of [true, false]) {
      guardaAjustes(a, { ...x, movimientoReducido: v, movimientoElegido: true });
      for (const sistema of [true, false]) expect(cargaAjustes(a, sistema)).toMatchObject({ movimientoReducido: v, movimientoElegido: true });
    }
    // Lo que guardaban las versiones anteriores: un «no» que nadie eligió.
    a.setItem(CLAVES.ajustes, '{"movimientoReducido":false}');
    expect(cargaAjustes(a, true).movimientoReducido).toBe(true);
    a.setItem(CLAVES.ajustes, '{"movimientoReducido":true}');
    expect(cargaAjustes(a, false).movimientoReducido).toBe(true);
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
  it('dos pestañas no se pisan el progreso', () => {
    const a = almacenMemoria();
    const una = new LibroProgreso(a);
    const otra = new LibroProgreso(a);
    una.lee().logros.victoria = 'hoy';
    una.guarda();
    otra.lee().consejos.push('luz');
    otra.guarda();
    expect(una.lee()).toMatchObject({ logros: { victoria: 'hoy' }, consejos: ['luz'] });
  });
  it('si no se puede guardar, lo nuevo no se pierde en la sesión', () => {
    const l = new LibroProgreso({ ...almacenMemoria(), setItem: () => { throw new Error('lleno'); } });
    l.lee().consejos.push('luz');
    l.guarda();
    expect(l.lee().consejos).toEqual(['luz']);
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

import { describe, expect, it, vi } from 'vitest';
import { CLASES, ENEMIGOS, HABILIDADES, JEFES, OBJETOS } from '../src/datos/catalogo.ts';
import { CLASES_ARTE } from '../src/ui/sprites/clases.ts';
import { CUERPOS } from '../src/ui/sprites/cuerpos.ts';
import { DETALLES } from '../src/ui/sprites/detalles.ts';
import { dibujoDe, DIBUJOS, ICONOS } from '../src/ui/sprites/iconos.ts';
import type { Kit } from '../src/ui/sprites/kit.ts';

describe('arte', () => {
  it('cada habilidad tiene icono propio, sin caer en el genérico', () => {
    for (const h of HABILIDADES) expect(dibujoDe(h.icono), `${h.id}: ${h.icono}`).not.toBe(DIBUJOS.generico);
  });
  it('cada objeto tiene un dibujo que no comparte con ningún otro', () => {
    const de = new Map<unknown, string>();
    for (const o of OBJETOS) {
      const d = dibujoDe(o.icono);
      expect(d, o.id).not.toBe(DIBUJOS.generico);
      expect(de.get(d), `${o.id} repite el dibujo`).toBeUndefined();
      de.set(d, o.id);
    }
  });
  it('ninguna de las 80 habilidades comparte dibujo con otra (T101)', () => {
    const de = new Map<unknown, string>();
    for (const h of HABILIDADES) {
      const d = dibujoDe(h.icono);
      expect(de.get(d), `${h.id} repite el dibujo`).toBeUndefined();
      de.set(d, h.id);
    }
    expect(de.size).toBe(80);
  });
  it('el dibujo de cada objeto cambia con el color de rareza (T100)', () => {
    vi.stubGlobal('Path2D', class {});
    /** Apunta cada trazo en vez de dibujarlo. */
    const trazos = (icono: string, color: string) => {
      const l: string[] = [];
      const k: unknown = new Proxy({}, { get: (_, m) => (...a: unknown[]) => (typeof a[0] === 'function' ? a[0](k) : l.push(`${String(m)} ${JSON.stringify(a)}`), k) });
      dibujoDe(icono)(k as Kit, color);
      return l.join('\n');
    };
    for (const o of OBJETOS) expect(trazos(o.icono, '#112233') === trazos(o.icono, '#ddeeff'), `${o.id}: ${o.icono}`).toBe(false);
    vi.unstubAllGlobals();
  });
  it('todo sinónimo llega a un dibujo real y lo desconocido tiene respaldo', () => {
    for (const k of ICONOS) if (k !== 'generico' && k !== 'bolsa') expect(dibujoDe(k), k).not.toBe(DIBUJOS.generico);
    expect(dibujoDe('no_existe')).toBe(DIBUJOS.generico);
    expect(dibujoDe('farol_viejo')).toBe(DIBUJOS.farol);
  });
  it('existen todos los cuerpos, detalles y clases que usan los datos', () => {
    for (const e of [...ENEMIGOS, ...JEFES]) {
      expect(CUERPOS[e.aspecto.cuerpo], e.id).toBeDefined();
      for (const d of e.aspecto.detalle ?? []) expect(DETALLES[d], e.id).toBeDefined();
    }
    for (const c of CLASES) expect(CLASES_ARTE[c.id]).toBeDefined();
    expect(Object.keys(CUERPOS)).toHaveLength(40);
    expect(Object.keys(DETALLES)).toHaveLength(22);
  });
});

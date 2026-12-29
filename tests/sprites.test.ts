import { describe, expect, it } from 'vitest';
import { CLASES, ENEMIGOS, HABILIDADES, JEFES, OBJETOS } from '../src/datos/catalogo.ts';
import { CLASES_ARTE } from '../src/ui/sprites/clases.ts';
import { CUERPOS } from '../src/ui/sprites/cuerpos.ts';
import { DETALLES } from '../src/ui/sprites/detalles.ts';
import { dibujoDe, DIBUJOS, ICONOS } from '../src/ui/sprites/iconos.ts';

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

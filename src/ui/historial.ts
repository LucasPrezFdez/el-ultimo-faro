// Los últimos golpes recibidos, reconstruidos desde los sucesos: explican la derrota.
import { defSer, esJefe } from '../datos/catalogo.ts';
import type { Suceso } from '../nucleo/tipos.ts';
import { mayus } from './texto.ts';

export interface Herida {
  /** «Fogonero, Palada de brasas» o «La marea». */
  de: string;
  /** Vida perdida y lo que paró el escudo. */
  n: number;
  escudo: number;
  /** Vida que quedaba antes. */
  vida: number;
  turno: number;
}
const MAX = 3;

function nombreHab(def: string, hab: string | undefined): string {
  const d = defSer(def);
  const l = esJefe(d) ? [...d.habilidades, ...d.fases.flatMap((f) => f.habilidades)] : d.habilidades;
  return l.find((h) => h.id === hab)?.nombre ?? '';
}
/** Añade a `l` lo que hieren `sucesos`. `vida`: la que había antes; `def`: qué es cada ser. */
export function anotaHeridas(l: Herida[], sucesos: readonly Suceso[], vida: number, turno: number, def: (id: number) => string | undefined): void {
  let golpe: { def: string; hab: string } | null = null;
  for (const s of sucesos) {
    if (s.t === 'golpe') {
      const d = s.de >= 0 ? def(s.de) : undefined;
      golpe = d ? { def: d, hab: s.hab ? nombreHab(d, s.hab) : 'al explotar' } : null;
    } else if (s.t === 'cura' && s.id === -1) vida += s.n;
    else if (s.t === 'dano' && s.id === -1) {
      const causa = s.causa ?? 'algo';
      const suyo = golpe && defSer(golpe.def).nombre === causa ? golpe.hab : '';
      if (s.n > 0 || s.absorbido) l.push({ de: `${mayus(causa)}${suyo ? `, ${suyo}` : ''}`, n: s.n, escudo: s.absorbido ?? 0, vida: Math.max(0, vida), turno });
      vida -= s.n;
    }
  }
  l.splice(0, Math.max(0, l.length - MAX));
}
export const textoHerida = (h: Herida): string => `${h.de}: ${h.n} de daño${h.escudo ? ` y ${h.escudo} al escudo` : ''} con ${h.vida} de vida`;

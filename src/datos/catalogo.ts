// Índice de todo el contenido. El motor solo accede a los datos por aquí.
import type { Clase, DefClase, DefEnemigo, DefJefe, Habilidad, Mods, ModsSi, Objeto, RasgoEnemigo } from '../nucleo/tipos.ts';
import { ALIADOS } from './aliados.ts';
import { CLASES } from './clases.ts';
import { ENEMIGOS } from './enemigos.ts';
import { HABILIDADES } from './habilidades.ts';
import { JEFES } from './jefes.ts';
import { OBJETOS } from './objetos.ts';
import { PACTOS } from './pactos.ts';

export interface Pacto {
  id: string;
  nombre: string;
  sabor: string;
  mods?: Mods;
  modsSi?: ModsSi[];
}

const indice = <X extends { id: string }>(lista: readonly X[]) => new Map(lista.map((x) => [x.id, x]));
const mHab = indice(HABILIDADES);
const mObj = indice(OBJETOS);
const mSer = new Map<string, DefEnemigo>([...indice(ENEMIGOS), ...indice<DefEnemigo>(JEFES), ...indice(ALIADOS)]);
const mPac = indice(PACTOS);
const mCla = indice(CLASES);

function busca<X>(m: Map<string, X>, id: string): X {
  const x = m.get(id);
  if (!x) throw new Error(`No existe en el catálogo: ${id}`);
  return x;
}
export const habilidad = (id: string): Habilidad => busca(mHab, id);
export const objeto = (id: string): Objeto => busca(mObj, id);
export const defSer = (id: string): DefEnemigo => busca(mSer, id);
export const pacto = (id: string): Pacto => busca(mPac, id);
export const clase = (id: Clase): DefClase => busca(mCla, id);
export const esJefe = (d: DefEnemigo): d is DefJefe => 'fases' in d;
export const existe = (id: string): boolean => mHab.has(id) || mObj.has(id) || mSer.has(id) || mPac.has(id);
export { ALIADOS, CLASES, ENEMIGOS, HABILIDADES, JEFES, OBJETOS, PACTOS };

/** Rasgos que puede ganar un enemigo de élite: todos cambian cómo se le combate. */
export const RASGOS_ELITE: readonly RasgoEnemigo[] = ['acorazado', 'espinoso', 'regenera', 'explota', 'rapido', 'pesado'];
/** ¿Tiene el rasgo, de nacimiento o por ser de élite? */
export const tieneRasgo = (s: { def: string; extra?: RasgoEnemigo }, r: RasgoEnemigo): boolean => s.extra === r || (defSer(s.def).rasgos?.includes(r) ?? false);

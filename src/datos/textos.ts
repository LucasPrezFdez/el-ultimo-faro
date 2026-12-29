// Textos de reglas generados desde los datos (provisional).
import type { Juego } from '../nucleo/motor.ts';
import { habilidadNivel } from '../nucleo/motor.ts';
import type { Ser } from '../nucleo/tipos.ts';
import { defSer, objeto, pacto } from './catalogo.ts';

/** Frases cortas con las reglas exactas, sin el texto de ambiente. */
export const describeHabilidad = (id: string, nivel = 1): string[] => [habilidadNivel(id, nivel).nombre];
export const describeObjeto = (id: string): string[] => [objeto(id).nombre];
export const describePacto = (id: string): string[] => [pacto(id).nombre];
/** Qué va a hacer un ser que se ve bien, con su daño real. */
export const describeIntencion = (_j: Juego, s: Ser): string => defSer(s.def).nombre;
/** Rasgos, resistencias y conducta de un enemigo. */
export const describeEnemigo = (id: string): string[] => [defSer(id).nombre];

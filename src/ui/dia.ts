// El faro del día: la misma torre para todo el mundo, según la fecha de cada cual.
import { clase, CLASES } from '../datos/catalogo.ts';
import { semillaDeTexto } from '../nucleo/azar.ts';
import { PLANTAS, type Clase, type Partida } from '../nucleo/tipos.ts';
import { plural } from './texto.ts';

export interface MarcaDia {
  planta: number; // 1..15
  turnos: number;
  victoria: boolean;
  /** Alguna parte se jugó en modo sereno. */
  sereno: boolean;
}
/** AAAA-MM-DD en la hora de quien juega. */
export const fechaLocal = (d = new Date()): string => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
export const esFecha = (x: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(x);

export function faroDelDia(fecha: string): { semilla: number; clase: Clase } {
  return { semilla: semillaDeTexto(`faro ${fecha}`), clase: CLASES[semillaDeTexto(`guardia de ${fecha}`) % CLASES.length]!.id };
}
/** La fecha, entre las empezadas, cuyo faro es esta partida. */
export function diaDe(g: Partida, fechas: readonly string[]): string | undefined {
  if (g.guardia) return undefined;
  return fechas.find((f) => {
    const d = faroDelDia(f);
    return d.semilla === g.semilla && d.clase === g.jugador.clase;
  });
}
export const marcaDe = (g: Partida): MarcaDia => ({ planta: Math.min(PLANTAS, g.nivel.piso + 1), turnos: g.turno, victoria: g.estado === 'victoria', sereno: g.ayuda < 1 });
/** Primero ganar, después bajar más y, a igualdad, tardar menos. */
export function mejor(a: MarcaDia | null, b: MarcaDia): MarcaDia {
  if (!a) return b;
  const d = Number(b.victoria) - Number(a.victoria) || b.planta - a.planta || a.turnos - b.turnos;
  return d > 0 ? b : a;
}
const textoMarca = (m: MarcaDia): string => `${m.victoria ? 'Lámpara encendida' : `Planta ${m.planta} de ${PLANTAS}`}, ${plural(m.turnos, 'turno')}${m.sereno ? ', modo sereno' : ''}`;
export const resumenDia = (m: MarcaDia | null | undefined): string => (m ? textoMarca(m) : 'Sin marca todavía');
export function fechaLarga(fecha: string): string {
  const [a, m, d] = fecha.split('-').map(Number) as [number, number, number];
  return new Date(a, m - 1, d).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
}
/** Para pegar donde se quiera. Solo dice la fecha, la clase y el resultado. */
export function textoCompartir(fecha: string, m: MarcaDia): string {
  const n = m.victoria ? PLANTAS : m.planta;
  return [`El Último Faro, faro del ${fechaLarga(fecha)}`, `${clase(faroDelDia(fecha).clase).nombre}. ${textoMarca(m)}.`, `${'▓'.repeat(n)}${'░'.repeat(PLANTAS - n)}${m.victoria ? ' 💡' : ''}`].join('\n');
}

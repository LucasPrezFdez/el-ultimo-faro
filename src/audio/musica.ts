// Música generativa: decide notas por compás. Determinista y sin WebAudio.
import { Azar, semillaDeTexto } from '../nucleo/azar.ts';
import type { Bioma } from '../nucleo/tipos.ts';

export type Pista = Bioma | 'menu' | 'jefe';
export const PISTAS: readonly Pista[] = ['menu', 'galeria', 'viviendas', 'maquinas', 'coral', 'fosa', 'jefe'];
export type Timbre = 'colchon' | 'cristal' | 'pulsada' | 'bajo' | 'metal' | 'bombo' | 'coro' | 'gota' | 'siseo';

export interface Nota {
  /** Segundos desde el inicio del compás. */
  en: number;
  dur: number;
  hz: number;
  g: number;
  timbre: Timbre;
  pan: number;
}
interface Estilo {
  raiz: number; // nota MIDI
  escala: readonly number[];
  bpm: number;
  pulsos: number;
  /** Grado de la escala de cada acorde; cambia cada `compasesAcorde`. */
  acordes: readonly number[];
  compasesAcorde: number;
}

export const ESTILOS: Record<Pista, Estilo> = {
  menu: { raiz: 50, escala: [0, 2, 3, 5, 7, 9, 10], bpm: 58, pulsos: 4, acordes: [0, 3, 5, 4], compasesAcorde: 1 }, // re dórico
  galeria: { raiz: 52, escala: [0, 2, 4, 6, 7, 9, 11], bpm: 66, pulsos: 3, acordes: [0, 1, 4, 1], compasesAcorde: 2 }, // mi lidio
  viviendas: { raiz: 45, escala: [0, 2, 3, 5, 7, 8, 11], bpm: 54, pulsos: 6, acordes: [0, 5, 3, 4], compasesAcorde: 1 }, // la menor armónica, nana
  maquinas: { raiz: 43, escala: [0, 1, 3, 5, 7, 8, 10], bpm: 104, pulsos: 4, acordes: [0, 0, 1, 0, 5, 1], compasesAcorde: 2 }, // sol frigio
  coral: { raiz: 48, escala: [0, 2, 4, 7, 9], bpm: 60, pulsos: 5, acordes: [0, 2, 3, 1], compasesAcorde: 2 }, // pentatónica
  fosa: { raiz: 38, escala: [0, 1, 3, 6, 7, 9, 10], bpm: 42, pulsos: 4, acordes: [0, 1, 0, 3], compasesAcorde: 2 }, // disminuida
  jefe: { raiz: 40, escala: [0, 1, 4, 5, 7, 8, 10], bpm: 132, pulsos: 4, acordes: [0, 0, 1, 0, 5, 4, 1, 0], compasesAcorde: 1 }, // frigio dominante
};

/** Iguala el volumen percibido entre pistas. */
export const NIVEL: Record<Pista, number> = { menu: 0.75, galeria: 1, viviendas: 0.95, maquinas: 1.4, coral: 1.2, fosa: 1, jefe: 1.45 };

export const hzDe = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);
export const duracionCompas = (p: Pista): number => (60 / ESTILOS[p].bpm) * ESTILOS[p].pulsos;
const grado = (e: Estilo, g: number): number => e.raiz + 12 * Math.floor(g / e.escala.length) + e.escala[((g % e.escala.length) + e.escala.length) % e.escala.length]!;

/** Notas del compás `n`. Mismo compás, mismas notas. */
export function compas(p: Pista, n: number): Nota[] {
  const e = ESTILOS[p];
  const a = new Azar(semillaDeTexto(`${p}:${n}`));
  const pulso = 60 / e.bpm;
  const largo = pulso * e.pulsos;
  const ac = e.acordes[Math.floor(n / e.compasesAcorde) % e.acordes.length]!;
  const nuevo = n % e.compasesAcorde === 0;
  const notas: Nota[] = [];
  const mete = (timbre: Timbre, en: number, dur: number, g: number, midi: number, pan = 0) => notas.push({ timbre, en, dur, g, hz: hzDe(midi), pan });
  const acorde = (timbre: Timbre, g: number, octava: number, grados = [0, 2, 4]) => {
    if (nuevo) grados.forEach((x, i) => mete(timbre, 0, largo * e.compasesAcorde * 1.08, g, grado(e, ac + x) + octava, (i - 1) * 0.35));
  };
  /** Motivo de cuatro compases que suena dos veces y cambia. */
  const tema = new Azar(semillaDeTexto(`${p}:tema:${n % 4}:${Math.floor(n / 8)}`));

  switch (p) {
    case 'menu':
      acorde('colchon', 0.1, 0);
      mete('bajo', 0, largo * 0.9, 0.16, grado(e, ac) - 12);
      for (let k = 0; k < e.pulsos; k++) if (tema.prob(0.6)) mete('cristal', (k + (tema.prob(0.3) ? 0.5 : 0)) * pulso, 1.8, 0.09, grado(e, ac + tema.elige([0, 2, 4, 6])) + 24, tema.real() - 0.5);
      break;
    case 'galeria':
      // Caja de música: arpegio de tres con cristales sueltos.
      acorde('colchon', 0.08, 0, [0, 4, 8]);
      for (let k = 0; k < 6; k++) if (k % 2 === 0 || tema.prob(0.5)) mete('cristal', (k * pulso) / 2, 1.2, k === 0 ? 0.11 : 0.07, grado(e, ac + [0, 4, 2, 6, 4, 7][k]!) + 12, k % 2 ? 0.4 : -0.4);
      if (a.prob(0.3)) mete('gota', a.real() * largo, 0.4, 0.06, grado(e, a.entero(7, 11)) + 12, a.real() - 0.5);
      break;
    case 'viviendas':
      // Nana de cuarto de estar inundado: bajo mecido y melodía pulsada.
      mete('bajo', 0, pulso * 2.6, 0.2, grado(e, ac));
      mete('bajo', pulso * 3, pulso * 2.6, 0.15, grado(e, ac + 4));
      for (const k of [1, 2, 4, 5]) mete('pulsada', k * pulso, 0.9, 0.08, grado(e, ac + (k % 3 === 1 ? 2 : 4)) + 12, -0.25);
      for (let k = 0; k < 6; k += tema.elige([1, 2, 2, 3])) mete('pulsada', k * pulso, 1.6, 0.13, grado(e, ac + tema.elige([0, 1, 2, 4, 6])) + 24, 0.25);
      if (a.prob(0.6)) mete('gota', a.real() * largo, 0.3, 0.07, 84 + a.entero(-5, 7), a.real() * 1.4 - 0.7);
      break;
    case 'maquinas':
      // Pistón en semicorcheas con golpes metálicos a contratiempo.
      for (let k = 0; k < 4; k++) mete('bombo', k * pulso, 0.22, k % 2 ? 0.2 : 0.32, 33);
      for (let k = 0; k < 8; k++) mete('siseo', (k * pulso) / 2, k % 4 === 3 ? 0.2 : 0.05, 0.05, 60, k % 2 ? 0.5 : -0.5);
      for (const k of [0, 3, 6, 10, 12, 14]) if (k === 0 || tema.prob(0.75)) mete('bajo', (k * pulso) / 4, pulso * 0.24, 0.17, grado(e, ac + (k === 10 ? 1 : 0)));
      for (const k of [2.5, 3.5]) if (tema.prob(0.6)) mete('metal', k * pulso, 0.5, 0.09, grado(e, ac + tema.elige([4, 6, 7])) + 24, 0.35);
      acorde('colchon', 0.05, 12, [0, 4]);
      break;
    case 'coral':
      // Voces redondas y gotas en compás de cinco.
      acorde('coro', 0.09, 0);
      for (let k = 0; k < 10; k++) if (tema.prob(0.42)) mete('gota', (k * pulso) / 2, 0.5, 0.11, grado(e, ac + tema.entero(3, 9)) + 12, tema.real() * 1.2 - 0.6);
      if (n % 2 === 0) mete('bajo', 0, pulso * 4, 0.15, grado(e, ac) - 12);
      break;
    case 'fosa':
      // Casi silencio: un pedal que respira, latidos y algo que canta lejos.
      acorde('coro', 0.085, 0, [0, 3]);
      mete('bajo', 0, largo * 1.05, 0.2, e.raiz - 5 + (n % 4 === 3 ? 1 : 0));
      mete('bombo', 0, 0.5, 0.26, 28);
      mete('bombo', pulso * 0.42, 0.4, 0.17, 26);
      if (tema.prob(0.6)) mete('metal', pulso * tema.entero(1, 3), 3, 0.055, grado(e, ac + tema.elige([4, 5, 6])) + 24, tema.real() - 0.5);
      break;
    case 'jefe':
      for (const k of [0, 0.75, 1.5, 2, 2.75, 3.5]) mete('bombo', k * pulso, 0.2, k === 0 || k === 2 ? 0.34 : 0.2, 32);
      for (let k = 0; k < 8; k++) mete('bajo', (k * pulso) / 2, pulso * 0.4, 0.17, grado(e, ac) + (k % 4 === 3 ? 12 : 0));
      for (const k of [1, 3]) mete('siseo', k * pulso, 0.14, 0.12, 60);
      for (let k = 0; k < 8; k++) if (tema.prob(0.5)) mete('metal', (k * pulso) / 2, 0.35, 0.08, grado(e, ac + tema.entero(0, 7)) + 24, k % 2 ? 0.35 : -0.35);
      if (n % 2 === 0) for (const x of [0, 2, 4]) mete('coro', 0, largo * 2, 0.07, grado(e, ac + x) + 12, (x - 2) * 0.2);
      break;
  }
  return notas;
}

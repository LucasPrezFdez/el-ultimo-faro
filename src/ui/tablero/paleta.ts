import type { Bioma, Rareza, TipoDano } from '../../nucleo/tipos.ts';
import type { Ajustes } from '../ajustes.ts';

export interface PaletaBioma {
  suelo: [string, string, string];
  junta: string;
  techo: string; // cara superior del muro
  techoLuz: string; // canto iluminado
  frente: string; // cara vertical
  frenteOsc: string;
  acento: string;
  anillo: [string, string]; // muralla exterior de la torre
  mar: [string, string]; // agua exterior, centro y borde
}

export const PALETAS: Record<Bioma, PaletaBioma> = {
  galeria: { suelo: ['#8c939f', '#989eaa', '#818895'], junta: '#5a606d', techo: '#8b6d3b', techoLuz: '#d9b468', frente: '#5c4526', frenteOsc: '#372916', acento: '#e0b45c', anillo: ['#7d6236', '#c79d55'], mar: ['#0c3246', '#061722'] },
  viviendas: { suelo: ['#7c5a41', '#85634a', '#72523b'], junta: '#4b3526', techo: '#59706a', techoLuz: '#9db8a9', frente: '#8a7d62', frenteOsc: '#4e4636', acento: '#c9b98d', anillo: ['#4b5f5a', '#8da79c'], mar: ['#0a2f3c', '#05141c'] },
  maquinas: { suelo: ['#67707a', '#717b86', '#5d656e'], junta: '#3b4148', techo: '#6e4a3a', techoLuz: '#bb7f58', frente: '#4a3029', frenteOsc: '#2a1b18', acento: '#e08a45', anillo: ['#5d4338', '#a87553'], mar: ['#0b2834', '#050f16'] },
  coral: { suelo: ['#86738a', '#927d92', '#7a6880'], junta: '#54465f', techo: '#8c4a5e', techoLuz: '#e08f8c', frente: '#5a2f48', frenteOsc: '#331b2e', acento: '#ffab91', anillo: ['#70405a', '#c97b82'], mar: ['#0a2338', '#040d18'] },
  fosa: { suelo: ['#686b96', '#7376a3', '#5e6189'], junta: '#323852', techo: '#2f3650', techoLuz: '#7583b5', frente: '#1f2438', frenteOsc: '#121524', acento: '#6ff0dc', anillo: ['#2c3350', '#5f6d9e'], mar: ['#081527', '#02060d'] },
};

export interface Avisos {
  peligro: string;
  peligroOsc: string;
  bueno: string;
  apunta: string;
  mover: string;
  tinta: string;
}
export function avisos(a: Ajustes): Avisos {
  const base: Avisos =
    a.paleta === 'rojoverde'
      ? { peligro: '#ff9f1c', peligroOsc: '#3a1f00', bueno: '#4db5ff', apunta: '#c9e6ff', mover: '#dfe7ef', tinta: '#0b0f16' }
      : a.paleta === 'azulamarillo'
        ? { peligro: '#ff4f64', peligroOsc: '#3a0610', bueno: '#2fd0a5', apunta: '#ffd9df', mover: '#e6e9ec', tinta: '#0b0f16' }
        : { peligro: '#ff5f49', peligroOsc: '#3c0d08', bueno: '#74dd84', apunta: '#ffe9a8', mover: '#d9e6ef', tinta: '#0b0f16' };
  return a.altoContraste ? { ...base, apunta: '#ffffff', mover: '#ffffff', tinta: '#000000' } : base;
}

export const COLOR_RAREZA: Record<Rareza, string> = { comun: '#c9d3da', raro: '#5db4ff', epico: '#ffb03b', abisal: '#c07bff' };
export const COLOR_DANO: Record<TipoDano, string> = { fisico: '#ffffff', fuego: '#ff9a3d', rayo: '#ffe95c', frio: '#8fe0ff', veneno: '#b6e35a', sombra: '#c79bff', luz: '#fff2b8' };

/** Ruido determinista por casilla: mismo dibujo en cada repintado. */
export function ruido(p: number, k: number): number {
  let h = Math.imul(p + 1, 374761393) ^ Math.imul(k + 7, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

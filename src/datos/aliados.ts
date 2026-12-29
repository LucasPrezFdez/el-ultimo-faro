import type { DefEnemigo } from '../nucleo/tipos.ts';

/** Seres que luchan de tu lado. El motor los escala por planta como a los enemigos. */
export const ALIADOS: DefEnemigo[] = [
  {
    id: 'anima', nombre: 'Ánima de guardia', bioma: 'galeria', sabor: 'No recuerda su nombre, pero sí tu cara.',
    vida: 18, dano: 4, conducta: 'cobarde', rasgos: ['vuela', 'regenera'], resiste: { fisico: 25 }, peso: 1,
    habilidades: [{ id: 'toque', nombre: 'Toque frío', modo: 'seguido', forma: 'ser', alcance: 1, efectos: [{ t: 'dano', esc: 1, tipo: 'sombra' }] }],
    aspecto: { cuerpo: 'fantasma', tono: '#9fe8e0', tono2: '#e8fffb' },
  },
  {
    id: 'ahogado', nombre: 'Ahogado', bioma: 'viviendas', sabor: 'Viene cuando lo llaman. Se va cuando recuerda.',
    vida: 22, dano: 5, conducta: 'cuerpo', rasgos: ['nada'], peso: 2,
    habilidades: [{ id: 'abrazo', nombre: 'Abrazo', modo: 'seguido', forma: 'ser', alcance: 1, efectos: [{ t: 'dano', esc: 1 }, { t: 'estado', e: 'mojado', turnos: 3 }] }],
    aspecto: { cuerpo: 'marinero', tono: '#6fb3a8', tono2: '#d6f0e6' },
  },
];

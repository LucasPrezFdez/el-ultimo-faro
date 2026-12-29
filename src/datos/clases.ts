import type { DefClase } from '../nucleo/tipos.ts';

export const CLASES: DefClase[] = [
  {
    id: 'farero', nombre: 'Farero', sabor: 'Treinta años subiendo aceite. Ahora toca bajarlo.',
    rasgo: 'Con el farol pleno gana +2 de ataque y +1 de armadura.',
    vida: 62, luz: 110, ataque: 7, mods: {}, modsSi: [{ si: 'plena', mods: { ataque: 2, armadura: 1 } }],
    tipoGolpe: 'fisico', habilidades: ['far_destello', 'far_guardia'], arma: 'maza_torrero',
  },
  {
    id: 'arponera', nombre: 'Arponera', sabor: 'Nunca ha fallado un tiro que importase.',
    rasgo: 'Su golpe básico alcanza 3 casillas en línea recta.',
    vida: 56, luz: 100, ataque: 7, mods: { alcance: 2 },
    tipoGolpe: 'fisico', habilidades: ['arp_garfio', 'arp_salto'], arma: 'arpon_ballenero',
  },
  {
    id: 'buzo', nombre: 'Buzo', sabor: 'Bajo la escafandra, solo su respiración.',
    rasgo: 'Lleva 2 de armadura. El agua no le moja y, mientras le quede luz, la marea no le hiere.',
    vida: 72, luz: 90, ataque: 6, mods: { armadura: 2 },
    tipoGolpe: 'fisico', habilidades: ['buz_embate', 'buz_presion'], arma: 'llave_escafandra', inmune: ['agua'],
  },
  {
    id: 'pirotecnica', nombre: 'Pirotécnica', sabor: 'Hacía bengalas para barcos perdidos.',
    rasgo: 'El suelo en llamas y las quemaduras no le hacen daño. Su mechero prende a quien golpea.',
    vida: 48, luz: 125, ataque: 6, mods: {},
    tipoGolpe: 'fisico', habilidades: ['pir_bengala', 'pir_reguero'], arma: 'mechero_bronce', inmune: ['fuego'],
  },
  {
    id: 'contrabandista', nombre: 'Contrabandista', sabor: 'Conoce cada escalón que cruje.',
    rasgo: 'A oscuras gana +2 de ataque, +1 de armadura y +10 % de esquiva, y no recibe daño extra. +12 % de crítico, le detectan a una casilla menos y encuentra mejor botín.',
    vida: 56, luz: 95, ataque: 7, mods: { critico: 12, sigilo: 1, botin: 20 }, modsSi: [{ si: 'oscuro', mods: { ataque: 2, armadura: 1, esquiva: 10 } }],
    tipoGolpe: 'fisico', habilidades: ['con_punalada', 'con_humo'], arma: 'navaja_muelle', inmune: ['danoOscuro'],
  },
  {
    id: 'medium', nombre: 'Médium', sabor: 'Los ahogados le deben favores.',
    rasgo: 'Un ánima lucha a su lado y vuelve al bajar de planta.',
    vida: 48, luz: 110, ataque: 5, mods: {},
    tipoGolpe: 'sombra', habilidades: ['med_susurro', 'med_llamada'], arma: 'campanilla', aliado: 'anima',
  },
];

import type { Pacto } from './catalogo.ts';

/** Tratos permanentes: siempre un beneficio claro y un coste claro. */
export const PACTOS: Pacto[] = [
  { id: 'pacto_vela', nombre: 'Pacto de la vela corta', sabor: 'Arderás más. Durarás menos.', mods: { ataque: 4, vidaMax: -12 } },
  { id: 'pacto_sal', nombre: 'Pacto de sal', sabor: 'La piel se endurece y el depósito se agrieta.', mods: { armadura: 2, luzMax: -25 } },
  { id: 'pacto_ciego', nombre: 'Pacto del ciego', sabor: 'Verás menos y necesitarás menos.', mods: { radio: -2, consumo: -60 } },
  { id: 'pacto_ahogado', nombre: 'Pacto del ahogado', sabor: 'Tu cuerpo ya no cicatriza; tu pecho es un tonel.', mods: { vidaMax: 30, cura: -35 } },
  { id: 'pacto_prisa', nombre: 'Pacto de la prisa', sabor: 'Todo vuelve antes y todo cuesta más.', mods: { recarga: -1, costeLuz: 30 } },
  { id: 'pacto_filo', nombre: 'Pacto del filo', sabor: 'El acero encuentra la grieta. También la tuya.', mods: { critico: 20, armadura: -1 } },
  { id: 'pacto_noche', nombre: 'Pacto de la noche', sabor: 'Te esperaba.', modsSi: [{ si: 'oscuro', mods: { ataque: 5, esquiva: 10 } }, { si: 'plena', mods: { ataque: -2 } }] },
  { id: 'pacto_codicia', nombre: 'Pacto del naufragador', sabor: 'Enciende fuegos falsos en la costa y espera.', mods: { perlas: 60, botin: 40, vidaMax: -10 } },
  { id: 'pacto_mecha', nombre: 'Pacto de la mecha gorda', sabor: 'Una llama enorme en un farol pequeño.', mods: { potencia: 30, consumo: 40 } },
  { id: 'pacto_marea', nombre: 'Pacto de marea', sabor: 'Lo que el agua toca, el agua perdona.', mods: { danoSuperficies: -70, luzMax: -12 } },
];

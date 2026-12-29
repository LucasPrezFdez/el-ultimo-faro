import type { Objeto } from '../nucleo/tipos.ts';

export const OBJETOS: Objeto[] = [
  { id: 'maza_torrero', nombre: 'Maza de torrero', hueco: 'arma', rareza: 'comun', sabor: '', icono: 'arma', mods: { ataque: 1 } },
  { id: 'arpon_ballenero', nombre: 'Arpón ballenero', hueco: 'arma', rareza: 'comun', sabor: '', icono: 'arma', mods: { ataque: 1 } },
  { id: 'llave_escafandra', nombre: 'Llave de escafandra', hueco: 'arma', rareza: 'comun', sabor: '', icono: 'arma', mods: { ataque: 1 } },
  { id: 'mechero_bronce', nombre: 'Mechero de bronce', hueco: 'arma', rareza: 'comun', sabor: '', icono: 'arma', tipoGolpe: 'fuego', alGolpe: [{ t: 'estado', e: 'quemado', turnos: 2, pot: 2 }] },
  { id: 'navaja_muelle', nombre: 'Navaja de muelle', hueco: 'arma', rareza: 'comun', sabor: '', icono: 'arma', mods: { critico: 5 } },
  { id: 'campanilla', nombre: 'Campanilla', hueco: 'arma', rareza: 'comun', sabor: '', icono: 'arma', tipoGolpe: 'sombra', mods: { ataque: 1 } },
  { id: 'vendas', nombre: 'Vendas', hueco: 'consumible', rareza: 'comun', sabor: '', icono: 'consumible', efectos: [{ t: 'cura', n: 15 }] },
  { id: 'frasco_aceite', nombre: 'Frasco de aceite', hueco: 'consumible', rareza: 'comun', sabor: '', icono: 'consumible', efectos: [{ t: 'luz', n: 25 }] },
  { id: 'prov_arma_comun', nombre: 'Provisional', hueco: 'arma', rareza: 'comun', sabor: '', icono: 'arma', mods: { ataque: 2 } },
  { id: 'prov_arma_raro', nombre: 'Provisional', hueco: 'arma', rareza: 'raro', sabor: '', icono: 'arma', mods: { ataque: 2 } },
  { id: 'prov_arma_epico', nombre: 'Provisional', hueco: 'arma', rareza: 'epico', sabor: '', icono: 'arma', mods: { ataque: 2 } },
  { id: 'prov_abrigo_comun', nombre: 'Provisional', hueco: 'abrigo', rareza: 'comun', sabor: '', icono: 'abrigo', mods: { armadura: 1 } },
  { id: 'prov_abrigo_raro', nombre: 'Provisional', hueco: 'abrigo', rareza: 'raro', sabor: '', icono: 'abrigo', mods: { armadura: 1 } },
  { id: 'prov_abrigo_epico', nombre: 'Provisional', hueco: 'abrigo', rareza: 'epico', sabor: '', icono: 'abrigo', mods: { armadura: 1 } },
  { id: 'prov_farol_comun', nombre: 'Provisional', hueco: 'farol', rareza: 'comun', sabor: '', icono: 'farol', mods: { consumo: -20 } },
  { id: 'prov_farol_raro', nombre: 'Provisional', hueco: 'farol', rareza: 'raro', sabor: '', icono: 'farol', mods: { consumo: -20 } },
  { id: 'prov_farol_epico', nombre: 'Provisional', hueco: 'farol', rareza: 'epico', sabor: '', icono: 'farol', mods: { consumo: -20 } },
  { id: 'prov_reliquia_comun', nombre: 'Provisional', hueco: 'reliquia', rareza: 'comun', sabor: '', icono: 'reliquia', mods: { vidaMax: 8 } },
  { id: 'prov_reliquia_raro', nombre: 'Provisional', hueco: 'reliquia', rareza: 'raro', sabor: '', icono: 'reliquia', mods: { vidaMax: 8 } },
  { id: 'prov_reliquia_epico', nombre: 'Provisional', hueco: 'reliquia', rareza: 'epico', sabor: '', icono: 'reliquia', mods: { vidaMax: 8 } },
];

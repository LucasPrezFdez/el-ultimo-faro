// Cuánto vale para un bot cada opción que no es de combate.
import { habilidad, objeto, pacto } from '../datos/catalogo.ts';
import { habilidadNivel, type Juego } from '../nucleo/motor.ts';
import type { Condicion, Efecto, Gatillo, Mods, ModsSi, Momento, Opcion, Stat } from '../nucleo/tipos.ts';

const PESO: Record<Stat, number> = {
  vidaMax: 0.55, luzMax: 0.22, ataque: 6, armadura: 9, alcance: 9, critico: 0.5, danoCritico: 0.12, esquiva: 0.8,
  potencia: 0.3, radio: 2, consumo: -0.14, costeLuz: -0.3, costeGolpe: -6, recarga: -9, cura: 0.18, sigilo: 2,
  botin: 0.1, perlas: 0.06, espinas: 1.6, resElemental: 0.3, danoSuperficies: -0.08, aliados: 0.05,
};
/** Con qué frecuencia se cumple cada condición, a ojo. */
const FRECUENCIA: Partial<Record<Condicion, number>> = {
  oscuro: 0.2, iluminado: 0.8, plena: 0.55, vidaBaja: 0.2, vidaAlta: 0.45, luzBaja: 0.2, luzAlta: 0.35, enAgua: 0.1, rodeado: 0.25,
  sinPegados: 0.5, quieto: 0.6, acabaDeMoverse: 0.4, escudado: 0.3, conAliado: 0.2,
};
const VECES: Record<Momento, number> = {
  golpear: 1, critico: 0.25, matar: 0.35, recibir: 0.5, esquivar: 0.12, turno: 1.2, bajar: 0.08, habilidad: 0.6, cauterizar: 0.1,
  mover: 0.7, cofre: 0.05, fanal: 0.05, consumir: 0.06, morir: 0.12, encender: 0.08,
};

export function valorEfecto(e: Efecto, j: Juego): number {
  switch (e.t) {
    case 'dano': {
      const area = e.a === 'adyacentes' || e.a === 'visibles' ? 1.7 : 1;
      return ((e.base ?? 0) + (e.esc ?? 0) * j.ataque()) * area * (e.si ? 0.5 : 1) * (1 + (e.robo ?? 0) / 100);
    }
    case 'cura':
      return e.n * 1.1;
    case 'escudo':
      return e.n * 0.8;
    case 'luz':
      return e.n * 0.6;
    case 'estado':
      return (e.prob ?? 1) * (e.e === 'aturdido' ? 7 : e.a === 'yo' ? 6 + e.pot! * 1.5 || 6 : 3 + (e.pot ?? 0) * (e.e === 'marcado' ? 0.1 : 1) * 1.2);
    case 'recarga':
      return e.n * 4;
    case 'mejoraGolpe':
      return e.pct * 0.06;
    case 'invoca':
      return 14 * e.n;
    case 'superficie':
      return 4;
    case 'turnoExtra':
      return 5;
    case 'revela':
      return 6;
    default:
      return 3;
  }
}
const valorMods = (m: Mods | undefined): number => (m ? (Object.entries(m) as [Stat, number][]).reduce((s, [k, v]) => s + PESO[k] * v, 0) : 0);
function valorPasivo(x: { mods?: Mods; modsSi?: ModsSi[]; gatillos?: Gatillo[] }, j: Juego): number {
  let v = valorMods(x.mods);
  for (const c of x.modsSi ?? []) v += valorMods(c.mods) * (FRECUENCIA[c.si] ?? 0.3);
  for (const g of x.gatillos ?? []) {
    let f = VECES[g.cuando] * (g.prob ?? 1) * (g.si ? (FRECUENCIA[g.si] ?? 0.5) : 1);
    if (g.cada) f /= g.cada;
    if (g.porPlanta) f = Math.min(f, g.porPlanta * 0.15);
    v += g.efectos.reduce((s, e) => s + valorEfecto(e, j), 0) * f * 4;
  }
  return v;
}

export function valorHabilidad(j: Juego, id: string, nivel: number): number {
  const h = habilidadNivel(id, nivel);
  if (h.tipo === 'pasiva') return valorPasivo(h, j);
  const area = { yo: 1, ser: 1, casilla: 1, linea: 1.25, cono: 1.4, area: 1.5, nova: 1.3 }[h.forma ?? 'yo'];
  const bruto = (h.efectos ?? []).reduce((s, e) => s + valorEfecto(e, j), 0) * area;
  return (bruto * 6) / (3 + (h.recarga ?? 0)) - (h.luz ?? 0) * 0.45 + 4;
}
export function valorObjeto(j: Juego, id: string): number {
  const o = objeto(id);
  if (o.hueco === 'consumible') return 5 + ({ comun: 0, raro: 3, epico: 6, abisal: 5 }[o.rareza]);
  let v = valorPasivo(o, j);
  for (const e of o.alGolpe ?? []) v += valorEfecto(e, j) * 1.1;
  if (o.barrido) v += 7;
  if (o.tipoGolpe === 'sombra' || o.tipoGolpe === 'veneno') v += 3;
  return v;
}

/** Valor de una opción para los bots medio y experto. */
export function valorOpcion(j: Juego, o: Opcion, venta?: { objeto: string; precio: number }[]): number {
  if (!o.disponible) return -Infinity;
  const jug = j.jug;
  const faltaLuz = 1 - jug.luz / j.luzMax();
  const luz = (n: number) => Math.min(n, j.luzMax() - jug.luz) * (0.2 + 0.4 * faltaLuz);
  const a = o.accion;
  const deObjeto = (id: string, sustituye?: number) => {
    const x = objeto(id);
    const viejo = x.hueco === 'arma' ? jug.arma : x.hueco === 'abrigo' ? jug.abrigo : x.hueco === 'farol' ? jug.farolObj : sustituye !== undefined ? (x.hueco === 'consumible' ? jug.consumibles : jug.reliquias)[sustituye] : null;
    return valorObjeto(j, id) - (viejo ? valorObjeto(j, viejo) : 0);
  };
  switch (a.t) {
    case 'aprender': {
      const v = valorHabilidad(j, a.id, 1);
      const activas = jug.habilidades.filter((h) => habilidad(h.id).tipo === 'activa').length;
      return habilidad(a.id).tipo === 'activa' ? v * (activas < 4 ? 1.1 : 0.6) : v;
    }
    case 'mejorar': {
      const n = jug.habilidades.find((h) => h.id === a.id)!.nivel;
      return (valorHabilidad(j, a.id, n + 1) - valorHabilidad(j, a.id, n)) * 1.6 + 2;
    }
    case 'equipar':
      return deObjeto(a.id, a.sustituye);
    case 'comprar': {
      const v = venta![a.i]!;
      return deObjeto(v.objeto, a.sustituye) - v.precio * 0.12;
    }
    case 'cambiar': {
      const x = objeto(a.id);
      const lleva = x.hueco === 'reliquia' ? jug.reliquias : jug.consumibles;
      return valorObjeto(j, a.id) - Math.min(...lleva.map((y) => valorObjeto(j, y))) - (a.venta !== undefined ? venta![a.venta]!.precio * 0.12 : 0);
    }
    case 'volver':
      return -Infinity;
    case 'dejar':
      return 0.1;
    case 'pacto': {
      const p = pacto(a.id);
      return valorPasivo(p, j) - 1;
    }
    case 'cura':
      return Math.min(a.n, j.vidaMax() - jug.vida) * 0.9;
    case 'luz':
      return luz(a.n);
    case 'aceite':
      return luz(a.n) - a.precio * 0.12;
    case 'fundir':
      return luz(15);
    case 'nada':
      return 0.5;
  }
}

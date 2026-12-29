// Qué suena y qué se subtitula. Sin WebAudio: se prueba en Node.
import { ALIADOS as LISTA_ALIADOS, defSer, esJefe, habilidad, objeto } from '../datos/catalogo.ts';
import type { Juego } from '../nucleo/motor.ts';
import { esMalo } from '../nucleo/motor.ts';
import { distancia, xDe } from '../nucleo/rejilla.ts';
import { S, T, type Habilidad, type NombreSuperficie, type Suceso } from '../nucleo/tipos.ts';
import { receta, type IdSonido } from './recetas.ts';

export interface Toque {
  id: IdSonido;
  /** Retraso dentro del turno, en segundos. */
  en: number;
  vol: number;
  /** −1 izquierda, 1 derecha. */
  pan: number;
}
export interface Decision {
  toques: Toque[];
  subtitulos: string[];
}
export const MAX_POR_TURNO = 10;
const PASO = 0.045;

/** Familia sonora de una habilidad según lo que hace. */
export function familia(h: Habilidad): IdSonido {
  const e = h.efectos ?? [];
  const hay = (t: string) => e.some((x) => x.t === t);
  if (hay('invoca')) return 'hab_invoca';
  const d = e.find((x) => x.t === 'dano');
  if (d?.t === 'dano') {
    if (d.tipo === 'fuego') return 'hab_fuego';
    if (d.tipo === 'luz') return 'hab_luz';
    if (d.tipo === 'rayo') return 'hab_rayo';
    if (d.tipo === 'sombra' || d.tipo === 'veneno') return 'hab_sombra';
    if (d.tipo === 'frio') return 'hab_agua';
    return 'hab_golpe';
  }
  if (hay('teleporta') || hay('embiste') || hay('intercambia')) return 'hab_movimiento';
  if (hay('cura')) return 'hab_cura';
  if (hay('luz')) return 'hab_luz';
  if (hay('escudo') || e.some((x) => x.t === 'estado' && x.a === 'yo' && x.e === 'coraza')) return 'hab_defensa';
  if (e.some((x) => x.t === 'estado' && x.a === 'yo' && x.e === 'regenera')) return 'hab_cura';
  return 'hab_control';
}

const SUPERFICIES: Record<NombreSuperficie, IdSonido> = { fuego: 'sup_fuego', aceite: 'sup_liquido', tinta: 'sup_liquido', esporas: 'sup_polvo', sal: 'sup_polvo', resplandor: 'sup_luz' };

function pasoDe(j: Juego, p: number): IdSonido {
  const n = j.nivel;
  const t = n.terreno[p];
  if (t === T.agua || t === T.profunda || n.superficie[p] === S.aceite) return 'paso_agua';
  if (t === T.vapor || n.bioma === 'maquinas') return 'paso_metal';
  if (t === T.puerta || n.bioma === 'viviendas') return 'paso_madera';
  return n.bioma === 'coral' ? 'paso_arena' : 'paso_piedra';
}

/**
 * Traduce los sucesos ya aplicados a `j`. `elites` son los ids de élite que había
 * antes de la acción. Lo que la persona no ve solo produce un ruido vago, sin
 * dirección ni nombre.
 */
export function decide(lista: readonly Suceso[], j: Juego, elites: ReadonlySet<number> = new Set()): Decision {
  const yo = j.jug.p;
  const { ve } = j.vision();
  const subtitulos = new Set<string>();
  const juntos = new Map<IdSonido, { orden: number; n: number; pan: number }>();
  const pon = (id: IdSonido, p = yo) => {
    const pan = Math.max(-0.7, Math.min(0.7, (xDe(p) - xDe(yo)) / 11));
    const ya = juntos.get(id);
    if (ya) {
      ya.pan = (ya.pan * ya.n + pan) / (ya.n + 1);
      ya.n++;
    } else juntos.set(id, { orden: juntos.size, n: 1, pan });
  };
  const seVe = (id: number, p: number): boolean => {
    if (id === -1) return true;
    const s = j.ser(id);
    return s ? j.ve(s) > 0 : !!ve[p];
  };
  // Un único ruido sin posición, por muchas cosas ocultas que ocurran.
  const vago = (texto: string | null, p: number, radio: number) => {
    if (distancia(p, yo) > radio) return;
    if (!juntos.has('ruido_vago')) pon('ruido_vago');
    if (texto) subtitulos.add(texto);
  };

  for (const s of lista) {
    switch (s.t) {
      case 'mueve':
        if (s.id === -1) pon(s.modo === 'paso' ? pasoDe(j, s.a) : s.modo === 'salto' ? 'salto' : 'empujon');
        else if (!seVe(s.id, s.a)) {
          if (distancia(s.a, yo) < distancia(s.de, yo) && j.oscuro()) vago('[Algo se arrastra cerca]', s.a, 5);
        } else if (s.modo !== 'paso') pon(s.modo === 'salto' ? 'salto' : 'empujon', s.a);
        break;
      case 'golpe':
        if (s.de >= 0 && seVe(s.de, j.ser(s.de)?.p ?? s.a)) pon('amenaza', s.a);
        break;
      case 'dano':
        if (!seVe(s.id, s.p)) vago('[Un golpe en la oscuridad]', s.p, 7);
        else if (s.id === -1) pon(s.n > 0 ? 'recibir' : 'absorber');
        else pon(s.critico ? 'critico' : s.n > 0 ? `golpe_${s.tipo}` : 'absorber', s.p);
        break;
      case 'falla':
        if (seVe(s.id, s.p)) pon('fallar', s.p);
        break;
      case 'esquiva':
        if (seVe(s.id, s.p)) pon('esquivar', s.p);
        break;
      case 'cura':
        if (seVe(s.id, s.p)) pon('cura', s.p);
        break;
      case 'escudo':
        if (seVe(s.id, s.p)) pon('escudo', s.p);
        break;
      case 'luz':
        pon(s.n > 0 ? 'luz_gana' : 'luz_pierde');
        break;
      case 'perlas':
        if (s.n > 0) pon('perlas');
        break;
      case 'estado':
        if (seVe(s.id, s.p)) pon(esMalo(s.e) ? 'estado_malo' : 'estado_bueno', s.p);
        break;
      case 'muere': {
        const def = defSer(s.def);
        if (esJefe(def)) {
          pon('muerte_jefe', s.p);
          subtitulos.add(`[Estruendo: cae ${def.nombre}]`);
        } else if (!ve[s.p]) vago('[Algo se desploma a oscuras]', s.p, 9);
        else pon(ALIADOS.has(s.def) ? 'muerte_aliado' : elites.has(s.id) ? 'muerte_elite' : 'muerte', s.p);
        break;
      }
      case 'aparece':
        if (seVe(s.id, s.p)) pon('aparece', s.p);
        else vago('[Algo se acerca en la oscuridad]', s.p, 9);
        break;
      case 'alerta': {
        const ser = j.ser(s.id);
        if (ser && j.ve(ser) === 2) {
          pon('alerta', s.p);
          subtitulos.add(`[Alerta: ${defSer(ser.def).nombre}]`);
        } else if (ser && j.ve(ser) === 1) {
          pon('alerta', s.p);
          subtitulos.add('[Alerta: un bulto se vuelve hacia ti]');
        } else vago('[Algo se ha despertado]', s.p, 12);
        break;
      }
      case 'fase':
        pon('fase_jefe', s.p);
        subtitulos.add(`[Rugido: ${s.nombre}]`);
        break;
      case 'habilidad':
        pon(familia(habilidad(s.id)), s.casillas[0] ?? yo);
        break;
      case 'consumible':
        pon('consumible');
        break;
      case 'superficie':
        if (s.casillas.some((p) => ve[p])) pon(SUPERFICIES[s.s], s.casillas[0]!);
        break;
      case 'farol':
        pon(s.modo === 0 ? 'farol_baja' : 'farol_sube');
        break;
      case 'cofre':
        pon('cofre', s.p);
        break;
      case 'fanal':
        pon('fanal', s.p);
        break;
      case 'objeto':
        pon(`objeto_${objeto(s.id).rareza}`);
        break;
      case 'camara':
        pon('camara');
        subtitulos.add('[Eco de una sala cerrada]');
        break;
      case 'pagina':
        pon('pagina');
        break;
      case 'reliquia':
        pon('reliquia');
        break;
      case 'vapor':
        // Las rejillas laten por toda la planta: solo se oyen las cercanas.
        if (s.casillas.some((p) => distancia(p, yo) <= 7)) {
          pon('vapor');
          subtitulos.add('[Silbido de vapor]');
        }
        break;
      case 'marea':
        pon(s.inicio ? 'marea_inicio' : 'marea');
        if (s.inicio) subtitulos.add('[Crujido profundo: sube la marea]');
        break;
      case 'cauteriza':
        pon('cauterizar');
        break;
      case 'baja':
        pon('bajar');
        break;
      case 'invalida':
        pon('ui_error');
        break;
      case 'fin':
        pon(s.resultado);
        break;
    }
  }

  // Si no caben todos, sobreviven los importantes, en su orden original.
  const elegidos = [...juntos.entries()]
    .sort((a, b) => receta(b[0]).prioridad - receta(a[0]).prioridad || a[1].orden - b[1].orden)
    .slice(0, MAX_POR_TURNO)
    .sort((a, b) => a[1].orden - b[1].orden);
  return {
    toques: elegidos.map(([id, x], i) => ({ id, en: i * PASO, vol: Math.min(1.35, 1 + (x.n - 1) * 0.1) * (id === 'marea' ? 0.5 : 1), pan: x.pan })),
    subtitulos: [...subtitulos].slice(0, 3),
  };
}
/** Leído del catálogo: puede crecer. */
const ALIADOS: ReadonlySet<string> = new Set(LISTA_ALIADOS.map((a) => a.id));

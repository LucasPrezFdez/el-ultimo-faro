// Teclas configurables. Módulo puro: no toca el DOM.
export type Orden =
  | 'arriba' | 'derecha' | 'abajo' | 'izquierda'
  | 'hab1' | 'hab2' | 'hab3' | 'hab4' | 'hab5' | 'hab6'
  | 'con1' | 'con2' | 'con3' | 'con4' | 'con5' | 'con6'
  | 'golpear' | 'farol' | 'cauterizar' | 'bajar' | 'esperar' | 'explorar' | 'examinar' | 'leer' | 'equipo' | 'registro' | 'ayuda' | 'silencio';

export const ORDENES: readonly { id: Orden; nombre: string; tecla: string; grupo: string }[] = [
  { id: 'arriba', nombre: 'Mover arriba', tecla: 'w', grupo: 'Movimiento' },
  { id: 'izquierda', nombre: 'Mover a la izquierda', tecla: 'a', grupo: 'Movimiento' },
  { id: 'abajo', nombre: 'Mover abajo', tecla: 's', grupo: 'Movimiento' },
  { id: 'derecha', nombre: 'Mover a la derecha', tecla: 'd', grupo: 'Movimiento' },
  { id: 'esperar', nombre: 'Esperar un turno', tecla: ' ', grupo: 'Movimiento' },
  { id: 'explorar', nombre: 'Explorar por su cuenta', tecla: 'o', grupo: 'Movimiento' },
  { id: 'bajar', nombre: 'Bajar la escalera', tecla: 'e', grupo: 'Movimiento' },
  { id: 'golpear', nombre: 'Elegir a quién golpear', tecla: 'g', grupo: 'Movimiento' },
  { id: 'farol', nombre: 'Cambiar el farol', tecla: 'f', grupo: 'Luz' },
  { id: 'cauterizar', nombre: 'Cauterizar', tecla: 'c', grupo: 'Luz' },
  ...([1, 2, 3, 4, 5, 6] as const).map((n) => ({ id: `hab${n}` as Orden, nombre: `Talento ${n}`, tecla: `d${n}`, grupo: 'Talentos' })),
  ...([1, 2, 3, 4, 5, 6] as const).map((n) => ({ id: `con${n}` as Orden, nombre: `Consumible ${n}`, tecla: `may+d${n}`, grupo: 'Consumibles' })),
  { id: 'examinar', nombre: 'Examinar el tablero', tecla: 'x', grupo: 'Información' },
  { id: 'leer', nombre: 'Leer el entorno', tecla: 'l', grupo: 'Información' },
  { id: 'equipo', nombre: 'Ver equipo y talentos', tecla: 'i', grupo: 'Información' },
  { id: 'registro', nombre: 'Ver la bitácora', tecla: 'r', grupo: 'Información' },
  { id: 'ayuda', nombre: 'Ayuda', tecla: '?', grupo: 'Información' },
  { id: 'silencio', nombre: 'Silenciar', tecla: 'm', grupo: 'Información' },
];

/** Siempre funcionan y no se pueden reasignar. */
export const FIJAS: Readonly<Record<string, Orden>> = { arrowup: 'arriba', arrowright: 'derecha', arrowdown: 'abajo', arrowleft: 'izquierda' };
const RESERVADAS = new Set(['escape', 'enter', 'tab', 'shift', 'control', 'alt', 'meta', 'altgraph', 'capslock', 'dead', ...Object.keys(FIJAS)]);

/** Nombre estable de una pulsación; los dígitos no dependen de la distribución. */
export function teclaDe(e: { key: string; code: string; shiftKey: boolean }): string {
  const m = /^(?:Digit|Numpad)(\d)$/.exec(e.code);
  if (m) return `${e.shiftKey && e.code.startsWith('Digit') ? 'may+' : ''}d${m[1]}`;
  return e.key.toLowerCase();
}
export function rotulo(t: string): string {
  if (t === ' ') return 'Espacio';
  const m = /^(may\+)?d(\d)$/.exec(t);
  if (m) return `${m[1] ? 'Mayús+' : ''}${m[2]}`;
  return t.length === 1 ? t.toUpperCase() : t.charAt(0).toUpperCase() + t.slice(1);
}

export type Mapa = Record<string, string>;
export const teclaPara = (m: Mapa, o: Orden): string => m[o] ?? ORDENES.find((x) => x.id === o)!.tecla;

export function ordenDe(m: Mapa, tecla: string): Orden | null {
  if (FIJAS[tecla]) return FIJAS[tecla]!;
  return ORDENES.find((o) => teclaPara(m, o.id) === tecla)?.id ?? null;
}

/** Reasigna. Si la tecla ya se usaba, las dos órdenes la intercambian: nunca hay conflicto. */
export function asigna(m: Mapa, o: Orden, tecla: string): { mapa: Mapa; cambiada: Orden | null } | { error: string } {
  if (RESERVADAS.has(tecla)) return { error: `${rotulo(tecla)} está reservada` };
  const otra = ordenDe(m, tecla);
  if (otra === o) return { mapa: m, cambiada: null };
  const mapa = { ...m, [o]: tecla };
  if (otra) mapa[otra] = teclaPara(m, o);
  return { mapa, cambiada: otra };
}
/** Descarta órdenes desconocidas y, si queda algún conflicto, todo el mapa. */
export function sanea(m: unknown): Mapa {
  if (!m || typeof m !== 'object') return {};
  const r: Mapa = {};
  for (const o of ORDENES) {
    const t = (m as Mapa)[o.id];
    if (typeof t === 'string' && t && !RESERVADAS.has(t)) r[o.id] = t;
  }
  // «Golpear» llegó más tarde: si su tecla ya estaba cogida, busca otra en vez de tirar el mapa entero.
  if (!r.golpear && Object.values(r).includes(teclaPara({}, 'golpear'))) {
    const libre = [...'gqztyuvbnhjkp'].find((k) => !ordenDe(r, k));
    if (libre) r.golpear = libre;
  }
  const usadas = ORDENES.map((o) => teclaPara(r, o.id));
  return new Set(usadas).size === usadas.length ? r : {};
}

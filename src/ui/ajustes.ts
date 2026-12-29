export interface Ajustes {
  volumenEfectos: number; // 0..1
  volumenMusica: number; // 0..1
  /** Efectos y música de antes de silenciar, para poder devolverlos. */
  volumenPrevio: [number, number] | null;
  altoContraste: boolean;
  /** Paleta de avisos: rojo/verde o azul/amarillo sustituidos. */
  paleta: 'normal' | 'rojoverde' | 'azulamarillo';
  movimientoReducido: boolean;
  /** Elegido a mano. Si no, manda la preferencia del sistema. */
  movimientoElegido: boolean;
  escalaTexto: number; // 0.85..1.5
  subtitulos: boolean;
  velocidad: 1 | 2 | 4; // de animación
  consejos: boolean;
  ayuda: 1 | 0.75 | 0.5; // modo sereno: daño recibido
  teclas: Record<string, string>;
}
export const AJUSTES_BASE: Ajustes = {
  volumenEfectos: 0.7,
  volumenMusica: 0.45,
  volumenPrevio: null,
  altoContraste: false,
  paleta: 'normal',
  movimientoReducido: false,
  movimientoElegido: false,
  escalaTexto: 1,
  subtitulos: false,
  velocidad: 1,
  consejos: true,
  ayuda: 1,
  teclas: {},
};

/** Silencia o devuelve los volúmenes que había. Devuelve true si queda en silencio. */
export function alternaSilencio(a: Ajustes): boolean {
  const suena = a.volumenEfectos + a.volumenMusica > 0;
  if (suena) a.volumenPrevio = [a.volumenEfectos, a.volumenMusica];
  [a.volumenEfectos, a.volumenMusica] = suena ? [0, 0] : (a.volumenPrevio ?? [AJUSTES_BASE.volumenEfectos, AJUSTES_BASE.volumenMusica]);
  return suena;
}

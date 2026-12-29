export interface Ajustes {
  volumenEfectos: number; // 0..1
  volumenMusica: number; // 0..1
  altoContraste: boolean;
  /** Paleta de avisos: rojo/verde o azul/amarillo sustituidos. */
  paleta: 'normal' | 'rojoverde' | 'azulamarillo';
  movimientoReducido: boolean;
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
  altoContraste: false,
  paleta: 'normal',
  movimientoReducido: false,
  escalaTexto: 1,
  subtitulos: false,
  velocidad: 1,
  consejos: true,
  ayuda: 1,
  teclas: {},
};

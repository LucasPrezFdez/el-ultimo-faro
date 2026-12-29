// Planta de aprendizaje: hecha a mano y con pasos comprobados por estado.
import { ENEMIGOS } from '../datos/catalogo.ts';
import { Juego } from '../nucleo/motor.ts';
import { CASILLAS, LADO, T, type DefEnemigo, type Ser, type Suceso } from '../nucleo/tipos.ts';

const PLANO = [
  '#####################',
  '#########.....#######',
  '#.....###.....#######',
  '#.....###.....#######',
  '#.@..m+......A#######',
  '#.....###.....#######',
  '#.....###.....#######',
  '############+########',
  '#########.........###',
  '#########.........###',
  '#########..I...I..###',
  '#########....B....###',
  '#........+........###',
  '#.C..####..I...I..###',
  '#....####.........###',
  '#....####.........###',
  '#..F.####.........###',
  '#....################',
  '#..>.################',
  '#....################',
  '#####################',
] as const;

const donde = (c: string): number => PLANO.join('').indexOf(c);
export const LUGAR = { entrada: donde('@'), meta: donde('m'), primero: donde('A'), segundo: donde('B'), cofre: donde('C'), fanal: donde('F'), salida: donde('>') };

/** Enemigo sencillo cuerpo a cuerpo y otro con golpe fijado, sacados del catálogo. */
function elencos(): { simple: DefEnemigo; fijado: DefEnemigo } {
  const orden = [...ENEMIGOS].sort((a, b) => Number(b.bioma === 'galeria') - Number(a.bioma === 'galeria') || a.peso - b.peso);
  const limpio = (e: DefEnemigo) => !e.rasgos?.some((r) => ['divide', 'explota', 'velado', 'rapido', 'temeLuz', 'comeLuz', 'espinoso', 'acorazado'].includes(r));
  const simple = orden.find((e) => limpio(e) && e.conducta === 'cuerpo' && e.habilidades.every((h) => h.modo === 'seguido' && h.efectos.every((x) => x.t === 'dano'))) ?? orden.find((e) => e.conducta === 'cuerpo') ?? orden[0]!;
  const ataca = (e: DefEnemigo) => e.habilidades[0]?.modo === 'fijado' && (e.habilidades[0].uso ?? 'atacar') === 'atacar' && e.habilidades[0].efectos.some((x) => x.t === 'dano');
  const fijado = orden.find((e) => limpio(e) && ataca(e) && e !== simple) ?? orden.find((e) => e.habilidades.some((h) => h.modo === 'fijado')) ?? simple;
  return { simple, fijado };
}

export function creaTutorial(): Juego {
  const j = Juego.nueva(20, 'farero', 0.5);
  const g = j.g;
  const terreno = PLANO.join('').split('').map((c) => (c === '#' ? T.muro : c === '+' ? T.puerta : c === 'I' ? T.columna : c === '>' ? T.escalera : T.suelo));
  const ceros = () => new Array<number>(CASILLAS).fill(0);
  g.nivel = {
    ...g.nivel, piso: 0, bioma: 'galeria', terreno, superficie: ceros(), supTurnos: ceros(), explorado: ceros(),
    entrada: LUGAR.entrada, salida: LUGAR.salida,
    rasgos: [{ tipo: 'cofre', p: LUGAR.cofre, usado: false }, { tipo: 'fanal', p: LUGAR.fanal, usado: false }],
    suelo: [], turnosAqui: 0, marea: 1_000_000, ordenMarea: [], inundadas: 0, esJefe: false,
  };
  g.jugador.p = LUGAR.entrada;
  g.jugador.farol = 0;
  g.seres = [];
  const { simple, fijado } = elencos();
  const pon = (d: DefEnemigo, p: number, vida: number, ataque: number) => {
    const s = j.invoca(d.id, p, 'enemigo', -1) as Ser;
    s.vida = s.vidaMax = vida;
    s.ataque = ataque;
    s.alerta = 0;
  };
  pon(simple, LUGAR.primero, 14, 6);
  pon(fijado, LUGAR.segundo, 18, 8);
  j.sucesos = [];
  j.refresca();
  return j;
}

export interface Memoria {
  examinado: boolean;
  esquivado: boolean;
  tocado: boolean;
  cauterizado: boolean;
  cofre: boolean;
  bajado: boolean;
}
export const memoriaNueva = (): Memoria => ({ examinado: false, esquivado: false, tocado: false, cauterizado: false, cofre: false, bajado: false });

/** Actualiza la memoria con lo ocurrido en una acción. */
export function recuerda(m: Memoria, sucesos: readonly Suceso[], j: Juego): void {
  m.tocado = false;
  let zona: number[] | null = null;
  let autor = -9;
  for (const s of sucesos) {
    if (s.t === 'golpe' && s.de >= 0) {
      const x = j.ser(s.de);
      const h = x && j.habsDe(x).find((k) => k.id === s.hab);
      if (h?.modo === 'fijado') {
        zona = s.casillas;
        autor = s.de;
      }
    }
    if (s.t === 'dano' && s.id === -1 && zona && autor >= 0) m.tocado = true;
    if (s.t === 'cauteriza') m.cauterizado = true;
    if (s.t === 'cofre') m.cofre = true;
  }
  if (zona && !m.tocado && !zona.includes(j.jug.p)) m.esquivado = true;
}

export interface Paso {
  id: string;
  titulo: string;
  /** `tecla` devuelve el rótulo de la tecla configurada. */
  texto: (tecla: (orden: string) => string, tactil: boolean) => string;
  hecho: (j: Juego, m: Memoria) => boolean;
  alEntrar?: (j: Juego) => void;
  senala?: number;
  /** Permite saltar pasos cuya lección ya se ha dado por otro camino. */
}
const vivo = (j: Juego, p: 'primero' | 'segundo') => {
  // Los dos nacen en orden, así que el id menor es el primero.
  const ids = j.enemigos().map((s) => s.id).sort((a, b) => a - b);
  return p === 'primero' ? ids.length > 1 : ids.length > 0;
};
const visto = (j: Juego) => j.enemigos().some((s) => j.ve(s) === 2 && s.alerta === 2 && s.intencion.tipo !== 'nada');

export const PASOS: Paso[] = [
  { id: 'mover', titulo: 'Un paso y luego otro', senala: LUGAR.meta, hecho: (j) => j.jug.p % LADO >= LUGAR.meta % LADO, texto: (t, tac) => (tac ? 'Toca la casilla señalada, junto a la puerta, para caminar hasta ella.' : `Ve hasta la casilla señalada, junto a la puerta: flechas, ${t('arriba')}${t('izquierda')}${t('abajo')}${t('derecha')} o un clic.`) },
  { id: 'farol', titulo: 'La luz es todo lo que tienes', hecho: (j) => j.jug.farol === 2, texto: (t, tac) => `Vas a oscuras: apenas ves lo que tocas. ${tac ? 'Toca el farol' : `Pulsa ${t('farol')}`} para encenderlo. Tenue gasta poco; pleno gasta el doble y se ve lejos.` },
  { id: 'intencion', titulo: 'Lo iluminado enseña sus cartas', hecho: (j, m) => (m.examinado && visto(j)) || !vivo(j, 'primero'), texto: (t, tac) => `Cruza la puerta. Un enemigo iluminado siempre muestra lo que hará en su próximo turno. Cuando te vea, ${tac ? 'mantén el dedo sobre él' : `pasa el ratón por encima o pulsa ${t('examinar')} y muévete hasta él`} para leer su intención.` },
  { id: 'atacar', titulo: 'Golpear también gasta luz', hecho: (j) => !vivo(j, 'primero'), texto: (t, tac) => `Avanza contra el enemigo para golpearlo: cuesta 1 de luz. ${tac ? 'Toca un talento de la barra' : `${t('hab1')} y ${t('hab2')} usan tus talentos`}: pegan más y cuestan más. Los enemigos vencidos dejan ascuas.` },
  { id: 'esquivar', titulo: 'Las casillas marcadas', hecho: (j, m) => m.esquivado || !vivo(j, 'segundo'), texto: () => 'Baja por la puerta del sur. El siguiente enemigo fija su golpe en unas casillas concretas, marcadas en el suelo. Ese golpe hace mucho daño, pero no te sigue: sal de la zona antes de que caiga.' },
  { id: 'vencer', titulo: 'Entre golpe y golpe', hecho: (j) => !vivo(j, 'segundo'), texto: () => 'Bien esquivado. Acércate mientras prepara el siguiente y acaba con él.' },
  { id: 'cauterizar', titulo: 'Cambiar luz por vida', alEntrar: (j) => { j.jug.vida = Math.min(j.jug.vida, Math.round(j.vidaMax() * 0.6)); j.jug.luz = Math.max(j.jug.luz, 45); }, hecho: (_, m) => m.cauterizado, texto: (t, tac) => `Estás malherido. ${tac ? 'Toca Cauterizar' : `Pulsa ${t('cauterizar')}`} para quemar luz y cerrar heridas. Puedes hacerlo cuando quieras, también en combate.` },
  { id: 'cofre', titulo: 'Botín', senala: LUGAR.cofre, hecho: (j, m) => m.cofre && !j.eleccion, texto: () => 'Cruza la puerta del oeste y abre el cofre avanzando hacia él. Lo que no quieras llevar se funde y se vuelve luz. A oscuras los cofres dan a elegir entre dos objetos y son mejores.' },
  { id: 'bajar', titulo: 'Siempre hacia abajo', senala: LUGAR.salida, hecho: (_, m) => m.bajado, texto: (t, tac) => `Enciende el fanal si te falta luz y ve a la escalera. ${tac ? 'Toca Bajar' : `Pulsa ${t('bajar')}`} para seguir. No te entretengas en las plantas de verdad: pasado un tiempo sube la marea.` },
];

/** Avanza todos los pasos ya cumplidos y devuelve el índice actual. */
export function avanza(i: number, j: Juego, m: Memoria): number {
  while (i < PASOS.length && PASOS[i]!.hecho(j, m)) {
    i++;
    PASOS[i]?.alEntrar?.(j);
  }
  return i;
}

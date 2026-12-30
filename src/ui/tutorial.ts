// Planta de aprendizaje: hecha a mano y con pasos comprobados por estado.
import { ENEMIGOS, habilidad } from '../datos/catalogo.ts';
import { EQ } from '../nucleo/equilibrio.ts';
import { Juego } from '../nucleo/motor.ts';
import { CASILLAS, LADO, T, type DefEnemigo, type Ser, type Suceso } from '../nucleo/tipos.ts';

// Cabe en el círculo de la torre, como cualquier otra planta.
const PLANO = [
  '#####################',
  '#####################',
  '#####################',
  '#########........####',
  '###.....#........####',
  '###.....#........####',
  '###@...m+......A.####',
  '###.....#........####',
  '###.....#........####',
  '############+########',
  '##....#..........####',
  '##C...#..I....I..####',
  '##.D..+..........####',
  '##....#..........####',
  '##F...#..I..B.I..####',
  '##..>.#..........####',
  '#####################',
  '#####################',
  '#####################',
  '#####################',
  '#####################',
] as const;

const donde = (c: string): number => PLANO.join('').indexOf(c);
export const LUGAR = { entrada: donde('@'), meta: donde('m'), primero: donde('A'), segundo: donde('B'), dormido: donde('D'), cofre: donde('C'), fanal: donde('F'), salida: donde('>'), relevos: [10 * LADO + 8, 10 * LADO + 15, 14 * LADO + 8, 15 * LADO + 15] };

/** Del catálogo: uno sencillo cuerpo a cuerpo, otro que marca una zona ancha y otro al que sorprender dormido. */
function elencos(): { simple: DefEnemigo; fijado: DefEnemigo; dormido: DefEnemigo } {
  const orden = [...ENEMIGOS].sort((a, b) => Number(b.bioma === 'galeria') - Number(a.bioma === 'galeria') || a.peso - b.peso);
  const limpio = (e: DefEnemigo) => !e.rasgos?.some((r) => ['divide', 'explota', 'velado', 'rapido', 'temeLuz', 'comeLuz', 'espinoso', 'acorazado', 'pesado', 'buscaLuz'].includes(r));
  const simple = orden.find((e) => limpio(e) && e.conducta === 'cuerpo' && e.habilidades.every((h) => h.modo === 'seguido' && h.efectos.every((x) => x.t === 'dano'))) ?? orden.find((e) => e.conducta === 'cuerpo') ?? orden[0]!;
  // Un cono o una onda a su alrededor marcan varias casillas: se ve de qué hay que salir.
  const ancho = (e: DefEnemigo) => {
    const h = e.habilidades[0];
    return h?.modo === 'fijado' && (h.uso ?? 'atacar') === 'atacar' && (h.forma === 'cono' || h.forma === 'nova') && h.efectos.some((x) => x.t === 'dano');
  };
  const fijado = orden.find((e) => limpio(e) && e.conducta === 'cuerpo' && ancho(e) && e !== simple) ?? orden.find((e) => ancho(e)) ?? simple;
  const dormido = orden.find((e) => limpio(e) && e !== simple && e !== fijado && e.conducta === 'cuerpo' && (e.resiste?.luz ?? 0) <= 0) ?? simple;
  return { simple, fijado, dormido };
}

export function creaTutorial(): Juego {
  const j = Juego.nueva(20, 'farero', 0.5);
  const g = j.g;
  const terreno = PLANO.join('').split('').map((c) => (c === '#' ? T.muro : c === '+' ? T.puerta : c === 'I' ? T.columna : c === '>' ? T.escalera : T.suelo));
  const ceros = () => new Array<number>(CASILLAS).fill(0);
  g.nivel = {
    ...g.nivel, camara: undefined, piso: 0, bioma: 'galeria', terreno, superficie: ceros(), supTurnos: ceros(), explorado: ceros(),
    entrada: LUGAR.entrada, salida: LUGAR.salida,
    rasgos: [{ tipo: 'cofre', p: LUGAR.cofre, usado: false }, { tipo: 'fanal', p: LUGAR.fanal, usado: false }],
    suelo: [], turnosAqui: 0, marea: 1_000_000, ordenMarea: [], inundadas: 0, esJefe: false,
  };
  g.jugador.p = LUGAR.entrada;
  g.jugador.farol = 0;
  g.seres = [];
  const { simple, fijado, dormido } = elencos();
  const pon = (d: DefEnemigo, p: number, vida: number, ataque: number) => {
    const s = j.invoca(d.id, p, 'enemigo', -1) as Ser;
    s.vida = s.vidaMax = vida;
    s.ataque = ataque;
    s.alerta = 0;
  };
  pon(simple, LUGAR.primero, 14, 6);
  pon(fijado, LUGAR.segundo, 18, 12);
  pon(dormido, LUGAR.dormido, 18, 6);
  // La primera sala ya se conoce: se puede ir de un toque a la casilla señalada.
  for (let y = 3; y <= 9; y++) for (let x = 2; x <= 8; x++) j.nivel.explorado[y * LADO + x] = 1;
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
  /** Lo que ha pasado al entrar en un paso, para contarlo y animarlo. */
  sucesos: Suceso[];
}
export const memoriaNueva = (): Memoria => ({ examinado: false, esquivado: false, tocado: false, cauterizado: false, cofre: false, bajado: false, sucesos: [] });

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
  alEntrar?: (j: Juego, m: Memoria) => void;
  senala?: number;
}
const vivo = (j: Juego, quien: 'simple' | 'fijado' | 'dormido') => {
  const id = elencos()[quien].id;
  return j.enemigos().some((s) => s.def === id);
};
function otroFijado(j: Juego): void {
  const p = [LUGAR.segundo, ...LUGAR.relevos].find((x) => j.libre(x) && Math.abs((x % LADO) - (j.jug.p % LADO)) + Math.abs(Math.floor(x / LADO) - Math.floor(j.jug.p / LADO)) > 2);
  const s = p === undefined ? null : j.invoca(elencos().fijado.id, p, 'enemigo', -1);
  if (!s) return;
  s.vida = s.vidaMax = 18;
  s.ataque = 12;
  j.jug.vida = j.vidaMax();
  j.refresca();
}
/** Un cascote deja la vida al 60 %: la herida tiene que tener una causa a la vista. */
function derrumbe(j: Juego, m: Memoria): void {
  const n = j.jug.vida - Math.round(j.vidaMax() * 0.6);
  j.jug.luz = Math.max(j.jug.luz, EQ.cauterizaLuz * 2 + 15);
  if (n <= 0) return;
  // El escudo que lleves también cuenta: el cascote pesa más.
  const absorbido = j.jug.escudo;
  j.jug.escudo = 0;
  j.jug.vida -= n;
  m.sucesos.push({ t: 'dano', id: -1, p: j.jug.p, n, absorbido, tipo: 'fisico', causa: 'un cascote de la bóveda' });
}
/** La sala del cofre está a oscuras: lo señalado tiene que verse. */
function descubreSala(j: Juego): void {
  for (let p = 0; p < CASILLAS; p++) if (p % LADO <= 6 && Math.floor(p / LADO) >= 9 && Math.floor(p / LADO) <= 16) j.nivel.explorado[p] = 1;
}
const talento = (n: 0 | 1): string => habilidad(Juego.nueva(20, 'farero').jug.habilidades[n]!.id).nombre;
const visto = (j: Juego) => j.enemigos().some((s) => j.ve(s) === 2 && s.alerta === 2 && s.intencion.tipo !== 'nada');

export const PASOS: Paso[] = [
  { id: 'mover', titulo: 'Un paso y luego otro', senala: LUGAR.meta, hecho: (j) => j.jug.p % LADO >= LUGAR.meta % LADO, texto: (t, tac) => (tac ? 'Toca la casilla señalada, junto a la puerta, para caminar hasta ella.' : `Ve hasta la casilla señalada, junto a la puerta: flechas, ${t('arriba')}${t('izquierda')}${t('abajo')}${t('derecha')} o un clic.`) },
  { id: 'farol', titulo: 'La luz es todo lo que tienes', hecho: (j) => j.jug.farol > 0, texto: (t, tac) => `Vas a oscuras: apenas ves lo que tocas. ${tac ? 'Toca Pleno' : `Pulsa ${t('farol')}`} para encenderlo. Tenue gasta poco; pleno gasta más y se ve lejos.` },
  { id: 'intencion', titulo: 'Lo iluminado enseña sus cartas', hecho: (j, m) => (m.examinado && visto(j)) || !vivo(j, 'simple'), texto: (t, tac) => `Cruza la puerta. Un enemigo iluminado siempre muestra lo que hará en su próximo turno. Cuando te vea, ${tac ? 'mantén el dedo sobre él' : `pasa el ratón por encima o pulsa ${t('examinar')} y muévete hasta él`} para leer su intención.` },
  { id: 'atacar', titulo: 'Golpear también gasta luz', hecho: (j) => !vivo(j, 'simple'), texto: (t, tac) => `Avanza contra el enemigo para golpearlo: cuesta 1 de luz. ${tac ? 'En la barra están tus talentos' : `${t('hab1')} y ${t('hab2')} usan tus talentos`}: ${talento(0)} hiere y ciega, ${talento(1)} te da escudo, y cuestan más luz. Los enemigos vencidos dejan ascuas.` },
  { id: 'esquivar', titulo: 'Las casillas marcadas', hecho: (_, m) => m.esquivado, texto: () => 'Baja por la puerta del sur. El siguiente enemigo marca en el suelo todas las casillas que va a golpear. Hace mucho daño, pero no te sigue: sal de la zona marcada antes de que caiga.' },
  { id: 'vencer', titulo: 'Entre golpe y golpe', hecho: (j) => !vivo(j, 'fijado'), texto: () => 'Bien esquivado. Acércate mientras prepara el siguiente y acaba con él.' },
  { id: 'cauterizar', titulo: 'Cambiar luz por vida', alEntrar: derrumbe, hecho: (_, m) => m.cauterizado, texto: (t, tac) => `La torre cruje y un cascote te ha abierto una brecha. ${tac ? 'Toca Cauterizar' : `Pulsa ${t('cauterizar')}`} para quemar luz y cerrar heridas. Puedes hacerlo cuando quieras, también en combate.` },
  { id: 'apagar', titulo: 'También se apaga', hecho: (j) => j.jug.farol === 0 || !vivo(j, 'dormido'), texto: (t, tac) => `Tras la puerta del oeste duerme alguien, y la luz lo despertaría de lejos. ${tac ? 'Toca Apagado en el farol' : `Pulsa ${t('farol')} hasta apagarlo`}: bajar el farol no gasta turno ni luz. Pero a oscuras recibes un ${Math.round((EQ.danoOscuro - 1) * 100)} % más de daño y no ves qué harán.` },
  { id: 'acechar', titulo: 'Golpear sin que te vean', senala: LUGAR.dormido, hecho: (j) => !vivo(j, 'dormido'), texto: (t, tac) => `Cruza la puerta y párate a dos casillas de él; más cerca te oirá. ${tac ? 'Toca Destello' : `Usa Destello con ${t('hab1')}`}: a oscuras, el primer golpe a quien no te ha visto hace el doble.` },
  { id: 'cofre', titulo: 'Botín', senala: LUGAR.cofre, alEntrar: descubreSala, hecho: (j, m) => m.cofre && !j.eleccion, texto: () => 'Abre el cofre señalado avanzando hacia él. Lo que no quieras se funde y se vuelve luz. A oscuras guardan algo mejor, pero el ruido atrae a alguien: enciende antes el farol si no quieres pelea.' },
  { id: 'bajar', titulo: 'Siempre hacia abajo', senala: LUGAR.salida, hecho: (_, m) => m.bajado, texto: (t, tac) => `Enciende el fanal si te falta luz y ve a la escalera. ${tac ? 'Toca Bajar' : `Pulsa ${t('bajar')}`} para seguir. No te entretengas en las plantas de verdad: pasado un tiempo sube la marea.` },
];

/** Avanza todos los pasos ya cumplidos y devuelve el índice actual. */
export function avanza(i: number, j: Juego, m: Memoria): number {
  // Si cae antes de que hayas esquivado nada, viene otro: ese paso no se aprende matándolo.
  if (PASOS[i]?.id === 'esquivar' && !m.esquivado && !vivo(j, 'fijado')) otroFijado(j);
  while (i < PASOS.length && PASOS[i]!.hecho(j, m)) {
    i++;
    PASOS[i]?.alEntrar?.(j, m);
  }
  return i;
}

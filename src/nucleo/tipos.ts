import type { TipoCamara } from '../datos/camaras.ts';
// Contrato central: estado de partida y lenguaje de datos del contenido.
// Todo es serializable con JSON. Las posiciones son índices: p = y * LADO + x.

export const LADO = 21;
export const CASILLAS = LADO * LADO;
export const PLANTAS = 15;

// ───────────────────────── Tablero ─────────────────────────

export const T = {
  vacio: 0,
  muro: 1,
  suelo: 2,
  puerta: 3,
  agua: 4,
  profunda: 5,
  escalera: 6,
  columna: 7,
  cristal: 8,
  vapor: 9,
  coral: 10,
  sima: 11,
} as const;
export type Terreno = (typeof T)[keyof typeof T];

export const S = {
  nada: 0,
  fuego: 1,
  aceite: 2,
  resplandor: 3,
  tinta: 4,
  esporas: 5,
  sal: 6,
} as const;
export type Superficie = (typeof S)[keyof typeof S];
export type NombreSuperficie = Exclude<keyof typeof S, 'nada'>;

export type Bioma = 'galeria' | 'viviendas' | 'maquinas' | 'coral' | 'fosa';

export type TipoRasgo = 'cofre' | 'fanal' | 'mercader' | 'altar' | 'forja' | 'santuario';
/** Elemento fijo del mapa. Todos bloquean el paso; se usan chocando con ellos. */
export interface Rasgo {
  tipo: TipoRasgo;
  p: number;
  usado: boolean;
  /** Fanal que ya dio su luz: al reencenderlo solo ilumina. */
  agotado?: boolean;
  /** Cofre cuyo botín es siempre como si se abriera a oscuras. */
  abisal?: boolean;
  /** Cofre con guardián: al menos un raro. */
  guardado?: boolean;
  /** Medidas de aceite ya vendidas aquí: cada una encarece la siguiente. */
  aceite?: number;
  /** Mercancía del mercader. */
  venta?: { objeto: string; precio: number }[];
}

export type EnSuelo =
  | { p: number; tipo: 'objeto'; id: string }
  | { p: number; tipo: 'perlas' | 'aceite'; n: number }
  /** Página del cuaderno: n es su posición en PAGINAS. */
  | { p: number; tipo: 'pagina'; n: number };

export interface Nivel {
  piso: number; // 0..14
  bioma: Bioma;
  terreno: number[];
  superficie: number[];
  /** Turnos que le quedan a cada superficie. */
  supTurnos: number[];
  explorado: number[]; // 0/1
  entrada: number;
  salida: number;
  rasgos: Rasgo[];
  suelo: EnSuelo[];
  turnosAqui: number;
  /** Turno de planta en que empieza la marea. */
  marea: number;
  /** Casillas en orden de inundación. */
  ordenMarea: number[];
  inundadas: number;
  esJefe: boolean;
  /** Sala con un problema propio, si la planta tiene. */
  camara?: { tipo: TipoCamara; casillas: number[]; vista: boolean };
}

// ───────────────────────── Estadísticas ─────────────────────────

/** Porcentajes en puntos (25 = 25 %). */
export type Stat =
  | 'vidaMax'
  | 'luzMax'
  | 'ataque'
  | 'armadura'
  | 'alcance' // del golpe básico, en línea recta
  | 'critico'
  | 'danoCritico' // extra sobre el +50 % de base
  | 'esquiva'
  | 'potencia' // % de daño de habilidades y objetos
  | 'radio' // radio extra del farol
  | 'consumo' // % de gasto del farol (−25 = gasta un 25 % menos)
  | 'costeLuz' // % de coste de habilidades
  | 'costeGolpe' // cantidad sumada al coste del golpe básico
  | 'recarga' // turnos sumados a las recargas (−1 = una menos)
  | 'cura' // % de curación recibida
  | 'sigilo' // casillas que se restan a la detección
  | 'botin' // % de mejora de rareza
  | 'perlas' // % de perlas
  | 'espinas' // daño devuelto a quien golpea cuerpo a cuerpo
  | 'resElemental' // % de reducción de daño no físico
  | 'danoSuperficies' // % de daño recibido de superficies y terreno
  | 'aliados'; // % de vida y daño de aliados
export type Mods = Partial<Record<Stat, number>>;

export type TipoDano = 'fisico' | 'fuego' | 'rayo' | 'frio' | 'veneno' | 'sombra' | 'luz';

export type Estado =
  | 'quemado' // pot de daño por turno; ilumina a quien lo sufre
  | 'veneno' // pot de daño por turno, ignora armadura
  | 'sangrado' // pot de daño al moverse
  | 'mojado' // +50 % rayo, −50 % fuego; apaga quemado
  | 'aturdido' // pierde el turno
  | 'raices' // no puede moverse
  | 'lento' // actúa un turno de cada dos (jugador: no puede moverse dos turnos seguidos)
  | 'cegado' // enemigos: solo golpean a distancia 1; jugador: radio de visión 1
  | 'marcado' // recibe +pot % de daño
  | 'debil' // hace −30 % de daño
  | 'fragil' // armadura 0
  | 'miedo' // huye
  | 'furia' // +pot de ataque
  | 'coraza' // +pot de armadura
  | 'regenera' // pot de vida por turno
  | 'oculto' // los enemigos no lo detectan; se rompe al atacar
  | 'velado' // enemigo invisible fuera de la luz
  | 'espejo'; // devuelve el próximo golpe
export interface EstadoActivo {
  e: Estado;
  turnos: number;
  pot: number;
  /** Puesto durante la fase del faro: no se descuenta hasta el turno siguiente. */
  nuevo?: boolean;
}

// ───────────────────────── Lenguaje de efectos ─────────────────────────

/** A quién se aplica. Por defecto: 'objetivo' (cada ser en las casillas elegidas). */
export type Destino = 'objetivo' | 'yo' | 'adyacentes' | 'visibles' | 'azar';

export type Efecto =
  /** Daño = base + esc × ataque. `robo`: % del daño devuelto como vida. */
  | { t: 'dano'; base?: number; esc?: number; tipo?: TipoDano; robo?: number; a?: Destino; si?: Condicion; perfora?: boolean }
  | { t: 'estado'; e: Estado; turnos: number; pot?: number; a?: Destino; si?: Condicion; prob?: number }
  | { t: 'quita'; e: Estado | 'malos'; a?: Destino }
  | { t: 'cura'; n: number; a?: Destino; si?: Condicion } // vida
  | { t: 'escudo'; n: number; a?: Destino; si?: Condicion; tope?: number } // absorbe daño; se pierde al bajar
  | { t: 'luz'; n: number; si?: Condicion } // al jugador; puede ser negativa
  | { t: 'perlas'; n: number }
  | { t: 'empuja'; n: number; a?: Destino } // se aleja del autor; chocar hace 4 + planta/2
  | { t: 'atrae'; n: number; a?: Destino }
  | { t: 'teleporta' } // el autor va a la casilla elegida (o a la libre más cercana)
  | { t: 'embiste' } // el autor avanza en línea hasta quedar pegado al objetivo
  | { t: 'retrocede'; n: number } // el autor se aleja del objetivo
  | { t: 'intercambia' } // cambia el sitio con el objetivo
  | { t: 'superficie'; s: NombreSuperficie; turnos: number; radio?: number; en?: 'casillas' | 'yo' }
  | { t: 'invoca'; id: string; n: number; turnos?: number; /** % de vida y daño de más. */ fuerza?: number } // enemigos: refuerzos; jugador: aliados
  | { t: 'recarga'; n: number } // baja la recarga de todas las habilidades del jugador
  | { t: 'mejoraGolpe'; pct: number } // el próximo golpe básico hace +pct %
  | { t: 'revela' } // explora la planta entera
  | { t: 'duerme'; radio: number } // enemigos que no sean jefes pierden la alerta
  | { t: 'apagaLuz'; n: number } // roba luz al jugador (enemigos)
  | { t: 'turnoExtra' }; // la acción no consume turno

export type Condicion =
  | 'oscuro'
  | 'iluminado'
  | 'plena'
  | 'vidaBaja' // < 35 %
  | 'vidaAlta' // > 80 %
  | 'luzBaja' // < 25 %
  | 'luzAlta' // > 75 %
  | 'enAgua'
  | 'rodeado' // 2 o más enemigos pegados
  | 'sinPegados' // ningún enemigo pegado
  | 'quieto' // no se movió en su último turno
  | 'acabaDeMoverse'
  | 'escudado'
  | 'conAliado'
  | 'objQuemado'
  | 'objMojado'
  | 'objEnvenenado'
  | 'objControlado' // aturdido, raíces, lento, cegado o miedo
  | 'objMarcado'
  | 'objHerido' // < 40 %
  | 'objIleso' // vida completa
  | 'objDesprevenido'
  | 'objLejos' // a 3 o más
  | 'objJefe'
  | 'objIluminado';

export type Momento =
  | 'golpear'
  | 'critico'
  | 'matar'
  | 'recibir' // tras perder vida por un golpe enemigo
  | 'esquivar'
  | 'turno'
  | 'bajar' // al llegar a una planta
  | 'habilidad'
  | 'cauterizar'
  | 'mover'
  | 'cofre'
  | 'fanal'
  | 'consumir'
  | 'morir' // evita la muerte: debe curar
  | 'encender'; // al pasar el farol a pleno

export interface Gatillo {
  cuando: Momento;
  si?: Condicion;
  prob?: number; // 0..1
  cada?: number; // salta una de cada N veces
  usos?: number; // límite en toda la partida
  porPlanta?: number; // límite por planta
  efectos: Efecto[];
}

export interface ModsSi {
  si: Condicion;
  mods: Mods;
}

// ───────────────────────── Habilidades ─────────────────────────

export type Clase = 'farero' | 'arponera' | 'buzo' | 'pirotecnica' | 'contrabandista' | 'medium';

export type Forma =
  | 'yo' // sin puntería
  | 'ser' // un enemigo a alcance con línea de visión
  | 'casilla' // casilla libre a alcance con línea de visión
  | 'linea' // recta ortogonal de longitud `alcance` hasta un muro
  | 'cono' // triángulo de profundidad `alcance`
  | 'area' // rombo de `radio` centrado en casilla a alcance
  | 'nova'; // rombo de `radio` centrado en el autor, sin contarlo

export interface Habilidad {
  id: string;
  nombre: string;
  clase: Clase | 'comun';
  /** Frase de ambiente; las reglas se generan solas. */
  sabor: string;
  icono: string; // clave de dibujo: ver ui/iconos
  tipo: 'activa' | 'pasiva';
  luz?: number;
  recarga?: number;
  /** Usos por planta. */
  porPlanta?: number;
  forma?: Forma;
  alcance?: number;
  radio?: number;
  efectos?: Efecto[];
  mods?: Mods;
  modsSi?: ModsSi[];
  gatillos?: Gatillo[];
}

export interface DefClase {
  id: Clase;
  nombre: string;
  sabor: string;
  rasgo: string; // texto de la regla propia
  vida: number;
  luz: number;
  ataque: number;
  mods: Mods;
  modsSi?: ModsSi[];
  gatillos?: Gatillo[];
  /** Tipo de daño del golpe básico sin arma especial. */
  tipoGolpe: TipoDano;
  habilidades: [string, string];
  arma: string;
  /** Excepciones de motor. */
  inmune?: ('agua' | 'fuego' | 'danoOscuro')[];
  aliado?: string;
}

// ───────────────────────── Objetos ─────────────────────────

export type Rareza = 'comun' | 'raro' | 'epico' | 'abisal';
export type Hueco = 'arma' | 'abrigo' | 'farol' | 'reliquia' | 'consumible';

export interface Objeto {
  id: string;
  nombre: string;
  hueco: Hueco;
  rareza: Rareza;
  sabor: string;
  icono: string;
  mods?: Mods;
  modsSi?: ModsSi[];
  gatillos?: Gatillo[];
  /** Armas: cambia el tipo del golpe básico y añade efectos al objetivo. */
  tipoGolpe?: TipoDano;
  alGolpe?: Efecto[];
  /** Armas: el golpe alcanza además a los adyacentes al objetivo o a toda la línea. */
  barrido?: 'cruz' | 'linea';
  /** Consumibles. */
  forma?: Forma;
  alcance?: number;
  radio?: number;
  efectos?: Efecto[];
}

// ───────────────────────── Enemigos ─────────────────────────

export type Conducta =
  | 'cuerpo' // va a por ti
  | 'distancia' // guarda 3-4 casillas
  | 'emboscada' // quieto hasta que estás a 3
  | 'apoyo' // se queda tras sus aliados
  | 'cobarde' // huye con menos del 40 %
  | 'erratico' // la mitad de sus pasos son al azar
  | 'estatico'; // no se mueve

export type RasgoEnemigo =
  | 'vuela' // ignora agua, simas, coral y superficies
  | 'nada' // rápido y curado en agua
  | 'temeLuz' // no entra por voluntad en casillas iluminadas con el farol pleno
  | 'buscaLuz' // detecta el farol encendido al doble de distancia
  | 'comeLuz' // apaga fanales y se cura al golpear a oscuras
  | 'rapido' // dos pasos por turno
  | 'pesado' // no se le puede mover ni aturdir más de 1 turno
  | 'espinoso' // devuelve 2 + planta/3 de daño al golpe cuerpo a cuerpo
  | 'explota' // al morir daña alrededor
  | 'divide' // al morir deja dos crías
  | 'regenera'
  | 'acorazado' // −40 % de daño mientras no se haya movido en su último turno
  | 'velado'; // invisible si no está iluminado

export interface HabEnemigo {
  id: string;
  nombre: string;
  /** seguido: acierta si sigues a alcance. fijado: cae en las casillas marcadas. */
  modo: 'seguido' | 'fijado';
  forma: Forma;
  alcance: number;
  radio?: number;
  recarga?: number;
  /** Turnos de preparación: 1 = siguiente fase; 2 = avisa dos turnos. */
  carga?: 1 | 2;
  efectos: Efecto[];
  /** Por defecto 'atacar'. 'ayudar' apunta a aliados; 'propia' a sí mismo. */
  uso?: 'atacar' | 'ayudar' | 'propia';
}

/** Aspecto para el pintor de sprites. */
export interface Aspecto {
  cuerpo: CuerpoSprite;
  tono: string; // color principal hex
  tono2: string; // color secundario hex
  detalle?: DetalleSprite[];
  escala?: number;
}

export interface DefEnemigo {
  id: string;
  nombre: string;
  bioma: Bioma;
  sabor: string;
  /** Valores en planta 0; el motor los escala por planta. */
  vida: number;
  dano: number; // equivale al `ataque` de sus efectos
  armadura?: number;
  conducta: Conducta;
  rasgos?: RasgoEnemigo[];
  resiste?: Partial<Record<TipoDano, number>>; // % de reducción (negativo = débil)
  /** En orden de preferencia. */
  habilidades: HabEnemigo[];
  /** Coste al repartir enemigos: 1 débil, 2 normal, 3 fuerte. */
  peso: 1 | 2 | 3;
  aspecto: Aspecto;
}

export interface DefJefe extends DefEnemigo {
  titulo: string;
  /** Fase 2 al bajar de `hasta` (0..1). */
  fases: { hasta: number; nombre: string; alEntrar: Efecto[]; habilidades: HabEnemigo[] }[];
}

// ───────────────────────── Seres en juego ─────────────────────────

export interface Intencion {
  tipo: 'nada' | 'mover' | 'habilidad';
  /** Índice en las habilidades activas del enemigo. */
  hab: number;
  /** Casillas fijadas (modo fijado) o la del objetivo (seguido). */
  casillas: number[];
  /** Turnos que faltan (1 = próxima fase). */
  en: number;
  objetivo: number; // id de ser; −1 = jugador
}

export interface Ser {
  id: number;
  def: string;
  bando: 'enemigo' | 'aliado';
  p: number;
  vida: number;
  vidaMax: number;
  ataque: number;
  armadura: number;
  escudo: number;
  estados: EstadoActivo[];
  recargas: number[];
  alerta: 0 | 1 | 2; // dormido, patrulla, alerta
  /** Última casilla en que vio al jugador. */
  visto: number;
  intencion: Intencion;
  fase: number;
  elite: boolean;
  /** Rasgo de más que llevan los de élite. */
  extra?: RasgoEnemigo;
  /** Aliados temporales; −1 = permanente. */
  turnos: number;
  movido: boolean;
  /** Última habilidad ejecutada: los jefes no la repiten seguida. */
  ultima?: string;
}

export interface Jugador {
  clase: Clase;
  p: number;
  vida: number;
  luz: number;
  farol: 0 | 1 | 2;
  escudo: number;
  perlas: number;
  estados: EstadoActivo[];
  habilidades: { id: string; nivel: number; recarga: number }[];
  arma: string | null;
  abrigo: string | null;
  farolObj: string | null;
  reliquias: string[];
  consumibles: string[];
  movido: boolean;
  mejoraGolpe: number;
  pactos: string[];
  /** Contadores de gatillos: clave → veces. */
  cont: Record<string, number>;
}

export interface Opcion {
  texto: string;
  detalle: string;
  /** Referencia para la interfaz (icono). */
  ref?: { tipo: 'habilidad' | 'objeto' | 'pacto'; id: string; nivel?: number };
  accion: AccionOpcion;
  disponible: boolean;
}
export type AccionOpcion =
  | { t: 'aprender'; id: string }
  | { t: 'mejorar'; id: string }
  | { t: 'equipar'; id: string; sustituye?: number }
  | { t: 'fundir'; id: string }
  | { t: 'comprar'; i: number; sustituye?: number }
  /** Aceite del buhonero. */
  | { t: 'aceite'; n: number; precio: number }
  /** Abre el segundo paso: qué se quita para que quepa. `ids` es el botín al que volver. */
  | { t: 'cambiar'; id: string; ids: string[]; venta?: number; suelo?: number }
  /** Vuelve al primer paso. `suelo`: casilla de la que salió el objeto, si se puede dejar allí. */
  | { t: 'volver'; ids: string[]; suelo?: number }
  /** Deja el objeto en el suelo. */
  | { t: 'dejar'; id: string; p: number }
  | { t: 'pacto'; id: string }
  | { t: 'cura'; n: number }
  | { t: 'luz'; n: number }
  | { t: 'nada' };

export interface Eleccion {
  tipo: 'talento' | 'botin' | 'mercader' | 'altar' | 'forja' | 'santuario';
  titulo: string;
  texto: string;
  opciones: Opcion[];
  rasgo?: number; // índice del rasgo que la abrió
}

export interface Marcas {
  bajas: number;
  danoHecho: number;
  danoRecibido: number;
  luzGastada: number;
  turnosOscuro: number;
  cofres: number;
  jefes: string[];
  vistos: string[]; // ids de enemigos encontrados
  objetos: string[]; // ids de objetos obtenidos
  usos: Record<string, number>; // habilidad u objeto → veces
}

export interface Partida {
  version: number;
  semilla: number;
  azar: number;
  turno: number;
  estado: 'jugando' | 'victoria' | 'derrota';
  causa: string; // quién o qué causó la derrota
  nivel: Nivel;
  jugador: Jugador;
  seres: Ser[];
  sigId: number;
  pendientes: Eleccion[]; // la primera es la activa
  marcas: Marcas;
  /** Multiplicador de daño recibido (modo sereno); 1 = normal. */
  ayuda: number;
  /** Grado de dificultad, de 0 a 8. */
  guardia?: number;
  /** Quienes ya han pagado el suelo que pisan este turno (−1, el jugador). */
  pisados?: number[];
}

// ───────────────────────── Acciones y sucesos ─────────────────────────

export type Accion =
  | { t: 'mover'; a: number } // casilla adyacente; si hay enemigo, golpea; si hay rasgo, lo usa
  | { t: 'golpear'; a: number }
  | { t: 'habilidad'; i: number; a: number }
  | { t: 'consumir'; i: number; a: number }
  | { t: 'esperar' }
  | { t: 'farol'; modo: 0 | 1 | 2 }
  | { t: 'cauterizar' }
  | { t: 'bajar' }
  | { t: 'elegir'; i: number }
  | { t: 'tirar'; i: number }; // descarta un consumible

/** Lo que ha pasado, en orden, para animación, sonido y registro. −1 = jugador. */
export type Suceso =
  | { t: 'mueve'; id: number; de: number; a: number; modo: 'paso' | 'empuje' | 'salto' }
  | { t: 'golpe'; de: number; a: number; hab?: string; casillas: number[] } // alguien ataca
  | { t: 'dano'; id: number; p: number; n: number; tipo: TipoDano; critico?: boolean; absorbido?: number; /** De qué viene, solo para la persona. */ causa?: string }
  | { t: 'falla'; id: number; p: number }
  | { t: 'esquiva'; id: number; p: number }
  /** Un pesado o un jefe aguanta un control; `turnos` que aún lo hará. */
  | { t: 'resiste'; id: number; p: number; e: Estado; turnos: number }
  | { t: 'cura'; id: number; p: number; n: number }
  | { t: 'escudo'; id: number; p: number; n: number }
  | { t: 'luz'; n: number }
  | { t: 'perlas'; n: number }
  | { t: 'estado'; id: number; p: number; e: Estado }
  | { t: 'muere'; id: number; p: number; def: string }
  | { t: 'aparece'; id: number; p: number; def: string }
  | { t: 'habilidad'; id: string; casillas: number[] }
  | { t: 'consumible'; id: string; casillas: number[] }
  | { t: 'superficie'; s: NombreSuperficie; casillas: number[] }
  | { t: 'farol'; modo: 0 | 1 | 2 }
  | { t: 'alerta'; id: number; p: number }
  | { t: 'cofre'; p: number }
  | { t: 'fanal'; p: number }
  | { t: 'objeto'; id: string }
  | { t: 'reliquia'; id: string } // ha saltado un gatillo
  | { t: 'fase'; id: number; p: number; nombre: string }
  | { t: 'vapor'; casillas: number[] }
  | { t: 'marea'; casillas: number[]; inicio: boolean }
  | { t: 'cauteriza'; n: number }
  | { t: 'baja'; piso: number }
  | { t: 'camara'; tipo: TipoCamara }
  | { t: 'pagina'; n: number }
  | { t: 'invalida'; motivo: string }
  | { t: 'fin'; resultado: 'victoria' | 'derrota' };

// ───────────────────────── Plantillas de sprites ─────────────────────────

export type CuerpoSprite =
  | 'cangrejo' | 'pez' | 'medusa' | 'fantasma' | 'marinero' | 'polilla' | 'arana' | 'gusano' | 'anguila' | 'erizo'
  | 'pulpo' | 'estrella' | 'caracol' | 'gota' | 'farol' | 'espejo' | 'cristal' | 'ave' | 'rata' | 'escafandra'
  | 'engranaje' | 'caldera' | 'automata' | 'torreta' | 'coral' | 'anemona' | 'hongo' | 'sirena' | 'rape' | 'calamar'
  | 'ojo' | 'raya' | 'tiburon' | 'esqueleto' | 'sombra' | 'isopodo' | 'almeja' | 'mueble' | 'langosta' | 'manos';
export type DetalleSprite =
  | 'corona' | 'farol' | 'cuerno' | 'espinas' | 'cadena' | 'percebes' | 'dientes' | 'aletas' | 'capucha' | 'sombrero'
  | 'tentaculos' | 'vapor' | 'grietas' | 'brillo' | 'algas' | 'remaches' | 'antenas' | 'alas' | 'baston' | 'ancla' | 'red' | 'muchosojos';

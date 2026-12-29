import type { Bioma } from '../nucleo/tipos.ts';

export interface Pagina {
  bioma: Bioma;
  firma: string;
  texto: string;
}
/** Páginas sueltas del cuaderno de guardia. Cuatro por etapa, en el orden en que se escribieron. */
export const PAGINAS: readonly Pagina[] = [
  { bioma: 'galeria', firma: 'Libro de guardia, primer año', texto: 'La obra se terminó al revés y nadie protestó. El ingeniero dijo que el mar también tiene cielo, pero que está debajo.' },
  { bioma: 'galeria', firma: 'Libro de guardia, noche 40', texto: 'Las polillas no vienen de tierra. Suben por la escalera al apagar la linterna. Hoy he contado treinta y una, y una de ellas llevaba la cuenta conmigo.' },
  { bioma: 'galeria', firma: 'Nota clavada en la lente', texto: 'No limpies el cristal grande por dentro. Quien lo mira desde el otro lado cree que le estás abriendo.' },
  { bioma: 'galeria', firma: 'Factura del taller', texto: 'Dos lentes para el faro de Punta Nadir. Una, la de siempre. La otra, según plano, para alumbrar hacia abajo. Pagado por adelantado y en perlas.' },

  { bioma: 'viviendas', firma: 'Cuaderno de la torrera mayor', texto: 'Cada familia tenía su piso. Cuando entró el agua, el Ama cerró las puertas desde fuera para que no se mojaran las camas. Todavía guarda las llaves.' },
  { bioma: 'viviendas', firma: 'Carta sin echar', texto: 'Querida hermana: la niña ya no pregunta por el sol. Pregunta quién canta en el desagüe. Le he dicho que son las cañerías, y me ha corregido la letra.' },
  { bioma: 'viviendas', firma: 'Lista de la despensa', texto: 'Harina, sal, aceite. Más aceite. El inquilino del ático no baja a comer desde marzo, pero los platos vuelven limpios.' },
  { bioma: 'viviendas', firma: 'Pared del comedor, a lápiz', texto: 'Aquí llegó el agua en enero. Aquí en febrero. La raya de marzo está en el techo, y hay marcas de dedos por encima.' },

  { bioma: 'maquinas', firma: 'Parte de averías', texto: 'La caldera funciona sin carbón desde el jueves. Hemos dejado de alimentarla. Ella no ha dejado de pedir.' },
  { bioma: 'maquinas', firma: 'Instrucciones del regulador', texto: 'Si la torre se hunde un palmo, el mecanismo la baja otro, para que la escalera siga cuadrando. Así se diseñó. No lo pares: lo de abajo cuenta los peldaños.' },
  { bioma: 'maquinas', firma: 'Bolsillo de un mono de trabajo', texto: 'Turno de noche, once hombres. Turno de día, once hombres. He preguntado los nombres y son los mismos.' },
  { bioma: 'maquinas', firma: 'Margen de un plano', texto: 'La segunda lámpara no se ha encendido nunca. Hicimos el faro entero para bajarla hasta allí, y luego nadie quiso ser el que baja.' },

  { bioma: 'coral', firma: 'Informe del buzo', texto: 'Los cimientos no se apoyan en la roca. La roca se apoya en los cimientos. He subido despacio, como manda el manual, y algo ha subido conmigo a la misma velocidad.' },
  { bioma: 'coral', firma: 'Etiqueta de un frasco', texto: 'Muestra 9. Crece hacia la voz. No hablar cerca. No leer esta etiqueta en voz alta.' },
  { bioma: 'coral', firma: 'Diario del ingeniero', texto: 'La almeja grande tiene una perla del tamaño de un puño. Dentro de la perla hay una habitación, y en la habitación, alguien de espaldas.' },
  { bioma: 'coral', firma: 'Tablilla de plomo', texto: 'El Rey lleva el arrecife a cuestas porque una vez lo dejó en el suelo y, al volver, estaba más hondo.' },

  { bioma: 'fosa', firma: 'Última hoja del ingeniero', texto: 'Hubo otro faro antes que este. También bajaba. Su luz sigue encendida, pero ya no avisa: llama.' },
  { bioma: 'fosa', firma: 'Libro de guardia, sin fecha', texto: 'Quien escucha al fondo no es malo. Es paciente. Lleva desde antes del mar esperando a que alguien termine la frase.' },
  { bioma: 'fosa', firma: 'Escrito con aceite en el muro', texto: 'Si te queda llama, no mires lo que alumbra. Si no te queda, no dejes que te lo cuente.' },
  { bioma: 'fosa', firma: 'Tu letra', texto: 'He llegado. La lámpara está donde decía el plano, y debajo hay una escalera que sube. No recuerdo haber escrito esto.' },
];

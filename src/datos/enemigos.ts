import type { DefEnemigo, Efecto, HabEnemigo, TipoDano } from '../nucleo/tipos.ts';

// Doce por bioma: 4 de peso 1, 5 de peso 2 y 3 de peso 3. Valores de planta 0.
// `sabor` resume en una frase el papel que cumple cada uno.

const dano = (esc: number, tipo: TipoDano = 'fisico'): Efecto => ({ t: 'dano', esc, tipo });
/** Golpe seguido cuerpo a cuerpo. */
const golpe = (nombre: string, efectos: Efecto[], recarga = 0): HabEnemigo => ({ id: 'golpe', nombre, modo: 'seguido', forma: 'ser', alcance: 1, recarga, efectos });

export const ENEMIGOS: DefEnemigo[] = [
  // ───────── Galería de la Linterna: cristal, lentes y llamas sueltas ─────────
  {
    id: 'polilla_ceniza', nombre: 'Polilla de ceniza', bioma: 'galeria', sabor: 'Viene de lejos hacia cualquier llama y revolotea sin orden.',
    vida: 9, dano: 4, conducta: 'erratico', rasgos: ['vuela', 'buscaLuz'], resiste: { fuego: -50 }, peso: 1,
    habilidades: [golpe('Polvo de alas', [dano(1)])],
    aspecto: { cuerpo: 'polilla', tono: '#d8c7a0', tono2: '#fff1c9' },
  },
  {
    id: 'rata_mecha', nombre: 'Rata de mecha', bioma: 'galeria', sabor: 'Corre, muerde y se bebe tu aceite.',
    vida: 10, dano: 3, conducta: 'cuerpo', rasgos: ['rapido'], peso: 1,
    habilidades: [golpe('Roer la mecha', [dano(1), { t: 'apagaLuz', n: 2 }])],
    aspecto: { cuerpo: 'rata', tono: '#c98f5a', tono2: '#ffe0a8' },
  },
  {
    id: 'esquirla_inquieta', nombre: 'Esquirla inquieta', bioma: 'galeria', sabor: 'Se acerca despacio y revienta al romperse: mejor lejos.',
    vida: 11, dano: 5, conducta: 'cuerpo', rasgos: ['explota'], resiste: { luz: 50, frio: -25 }, peso: 1,
    habilidades: [golpe('Corte', [dano(0.8), { t: 'estado', e: 'sangrado', turnos: 3, pot: 1 }])],
    aspecto: { cuerpo: 'cristal', tono: '#8fd6f0', tono2: '#f0fdff', detalle: ['grietas'] },
  },
  {
    id: 'pavesa', nombre: 'Pavesa', bioma: 'galeria', sabor: 'Una llama escapada que prende el suelo que pisas.',
    vida: 10, dano: 3, conducta: 'cuerpo', resiste: { fuego: 100, frio: -50 }, peso: 1,
    habilidades: [
      { id: 'prender', nombre: 'Prender', modo: 'fijado', forma: 'casilla', alcance: 2, recarga: 4, efectos: [dano(1.2, 'fuego'), { t: 'superficie', s: 'fuego', turnos: 3 }] },
      golpe('Lamer', [dano(1, 'fuego')]),
    ],
    aspecto: { cuerpo: 'gota', tono: '#ff9a3c', tono2: '#fff0a0', detalle: ['brillo'] },
  },
  {
    id: 'espejo_andante', nombre: 'Espejo andante', bioma: 'galeria', sabor: 'Guarda la distancia y te devuelve la luz en línea recta.',
    vida: 16, dano: 5, conducta: 'distancia', resiste: { luz: 80 }, peso: 2,
    habilidades: [
      { id: 'reflejo', nombre: 'Rayo reflejado', modo: 'fijado', forma: 'linea', alcance: 6, recarga: 1, efectos: [dano(1.7, 'luz')] },
      { id: 'brillo', nombre: 'Brillo', modo: 'seguido', forma: 'ser', alcance: 4, recarga: 1, efectos: [dano(0.6, 'luz')] },
    ],
    aspecto: { cuerpo: 'espejo', tono: '#c9b06a', tono2: '#d8f4ff' },
  },
  {
    id: 'farol_huerfano', nombre: 'Farol huérfano', bioma: 'galeria', sabor: 'Se esconde tras los demás y los protege: apágalo primero.',
    vida: 15, dano: 4, conducta: 'apoyo', rasgos: ['vuela'], resiste: { luz: 50, fuego: 50 }, peso: 2,
    habilidades: [
      { id: 'amparo', nombre: 'Amparo', modo: 'seguido', forma: 'ser', alcance: 5, recarga: 4, uso: 'ayudar', efectos: [{ t: 'escudo', n: 8 }] },
      { id: 'deslumbrar', nombre: 'Deslumbrar', modo: 'fijado', forma: 'area', alcance: 5, radio: 1, recarga: 4, efectos: [dano(1, 'luz'), { t: 'estado', e: 'cegado', turnos: 2 }] },
      { id: 'chispazo', nombre: 'Chispazo', modo: 'seguido', forma: 'ser', alcance: 3, recarga: 1, efectos: [dano(0.7, 'luz')] },
    ],
    aspecto: { cuerpo: 'farol', tono: '#e0b04a', tono2: '#fff6c8' },
  },
  {
    id: 'arana_lente', nombre: 'Araña de lente', bioma: 'galeria', sabor: 'Espera quieta, te pega al suelo y entonces muerde.',
    vida: 18, dano: 5, conducta: 'emboscada', peso: 2,
    habilidades: [
      { id: 'hilo', nombre: 'Hilo de vidrio', modo: 'fijado', forma: 'linea', alcance: 4, recarga: 5, efectos: [dano(0.6), { t: 'estado', e: 'raices', turnos: 2 }] },
      golpe('Mordisco', [dano(0.9), { t: 'estado', e: 'veneno', turnos: 3, pot: 1 }]),
    ],
    aspecto: { cuerpo: 'arana', tono: '#7f9fd8', tono2: '#e8f2ff' },
  },
  {
    id: 'vigia_hueco', nombre: 'Vigía hueco', bioma: 'galeria', sabor: 'Barre todo el frente con el gancho: ponte a su espalda.',
    vida: 21, dano: 6, conducta: 'cuerpo', resiste: { sombra: 30, luz: -25 }, peso: 2,
    habilidades: [
      { id: 'barrido', nombre: 'Barrido de gancho', modo: 'fijado', forma: 'cono', alcance: 2, recarga: 2, efectos: [dano(1.6)] },
      golpe('Ganchazo', [dano(1)]),
    ],
    aspecto: { cuerpo: 'esqueleto', tono: '#e6dcc0', tono2: '#ffd27a', detalle: ['sombrero'] },
  },
  {
    id: 'gaviota_tuerta', nombre: 'Gaviota tuerta', bioma: 'galeria', sabor: 'Se lanza en picado por la línea que ha marcado.',
    vida: 15, dano: 5, conducta: 'erratico', rasgos: ['vuela'], peso: 2,
    habilidades: [
      { id: 'picado', nombre: 'Picado', modo: 'fijado', forma: 'linea', alcance: 5, recarga: 3, efectos: [{ t: 'embiste' }, dano(1.8)] },
      golpe('Picotazo', [dano(1)]),
    ],
    aspecto: { cuerpo: 'ave', tono: '#f2f2ea', tono2: '#ffb347' },
  },
  {
    id: 'vidriera_viva', nombre: 'Vidriera viva', bioma: 'galeria', sabor: 'Dura si está quieta y estalla en esquirlas a su alrededor.',
    vida: 28, dano: 7, armadura: 1, conducta: 'cuerpo', rasgos: ['acorazado', 'pesado'], resiste: { luz: 60, rayo: -30 }, peso: 3,
    habilidades: [
      { id: 'esquirlas', nombre: 'Lluvia de esquirlas', modo: 'fijado', forma: 'nova', alcance: 2, radio: 2, recarga: 3, carga: 2, efectos: [dano(1.6), { t: 'estado', e: 'sangrado', turnos: 3, pot: 2 }] },
      golpe('Canto afilado', [dano(1)]),
    ],
    aspecto: { cuerpo: 'cristal', tono: '#e87fb0', tono2: '#ffe9a0', detalle: ['corona'] },
  },
  {
    id: 'torrero_ahorcado', nombre: 'Torrero ahorcado', bioma: 'galeria', sabor: 'Te arrastra con su cadena y luego golpea a peso.',
    vida: 33, dano: 7, conducta: 'cuerpo', peso: 3,
    habilidades: [
      { id: 'cadena', nombre: 'Tirón de cadena', modo: 'fijado', forma: 'linea', alcance: 5, recarga: 4, efectos: [dano(0.6), { t: 'atrae', n: 4 }] },
      { id: 'mazazo', nombre: 'Mazazo', modo: 'fijado', forma: 'casilla', alcance: 1, recarga: 2, efectos: [dano(1.9), { t: 'empuja', n: 1 }] },
      golpe('Puñetazo', [dano(0.9)]),
    ],
    aspecto: { cuerpo: 'marinero', tono: '#a8b8c8', tono2: '#ffcf80', detalle: ['cadena'] },
  },
  {
    id: 'ojo_lente', nombre: 'Ojo de la lente', bioma: 'galeria', sabor: 'No se mueve: marca y quema toda la línea tras un largo aviso.',
    vida: 27, dano: 7, conducta: 'estatico', rasgos: ['buscaLuz'], resiste: { luz: 70 }, peso: 3,
    habilidades: [
      { id: 'foco', nombre: 'Foco ardiente', modo: 'fijado', forma: 'linea', alcance: 8, recarga: 2, carga: 2, efectos: [dano(2.2, 'luz'), { t: 'estado', e: 'quemado', turnos: 2, pot: 2 }] },
      { id: 'marcar', nombre: 'Clavar la mirada', modo: 'seguido', forma: 'ser', alcance: 6, recarga: 3, efectos: [dano(0.5, 'luz'), { t: 'estado', e: 'marcado', turnos: 3, pot: 25 }] },
      { id: 'parpadeo', nombre: 'Parpadeo', modo: 'seguido', forma: 'ser', alcance: 2, efectos: [dano(0.8, 'luz')] },
    ],
    aspecto: { cuerpo: 'ojo', tono: '#ffd36b', tono2: '#7fe0ff', detalle: ['brillo'] },
  },

  // ───────── Viviendas Anegadas: agua que moja y rayo que la recorre ─────────
  {
    id: 'rata_anegada', nombre: 'Rata anegada', bioma: 'viviendas', sabor: 'Muerde con veneno y huye en cuanto le duele.',
    vida: 11, dano: 3, conducta: 'cobarde', rasgos: ['nada'], peso: 1,
    habilidades: [golpe('Mordisco sucio', [dano(0.9), { t: 'estado', e: 'veneno', turnos: 3, pot: 1 }])],
    aspecto: { cuerpo: 'rata', tono: '#7fb8a0', tono2: '#e0ffe8', detalle: ['algas'] },
  },
  {
    id: 'cria_anguila', nombre: 'Cría de anguila', bioma: 'viviendas', sabor: 'Muy rápida; duele de verdad si estás mojado.',
    vida: 9, dano: 4, conducta: 'cuerpo', rasgos: ['nada', 'rapido'], resiste: { rayo: 80 }, peso: 1,
    habilidades: [golpe('Calambre', [dano(0.9, 'rayo')])],
    aspecto: { cuerpo: 'anguila', tono: '#6fd0c0', tono2: '#f5ff9a' },
  },
  {
    id: 'humedad', nombre: 'Humedad', bioma: 'viviendas', sabor: 'Te empapa y al reventar se parte en dos.',
    vida: 14, dano: 3, conducta: 'cuerpo', rasgos: ['divide'], resiste: { fisico: 20, rayo: -50, fuego: 30 }, peso: 1,
    habilidades: [golpe('Empapar', [dano(1, 'frio'), { t: 'estado', e: 'mojado', turnos: 4 }])],
    aspecto: { cuerpo: 'gota', tono: '#58a8c8', tono2: '#c8f4ff', detalle: ['algas'] },
  },
  {
    id: 'almeja_trampa', nombre: 'Almeja cepo', bioma: 'viviendas', sabor: 'Parece un mueble roto hasta que se cierra sobre tu pie.',
    vida: 13, dano: 5, armadura: 1, conducta: 'emboscada', rasgos: ['nada'], peso: 1,
    habilidades: [golpe('Cepo', [dano(1), { t: 'estado', e: 'raices', turnos: 2 }], 2), golpe('Pellizco', [dano(0.7)])],
    aspecto: { cuerpo: 'almeja', tono: '#c0a878', tono2: '#ffe8d8' },
  },
  {
    id: 'medusa_lampara', nombre: 'Medusa lámpara', bioma: 'viviendas', sabor: 'Flota lejos y descarga un círculo de rayos: sal del agua.',
    vida: 16, dano: 5, conducta: 'distancia', rasgos: ['vuela'], resiste: { rayo: 100, fisico: 15 }, peso: 2,
    habilidades: [
      { id: 'descarga', nombre: 'Descarga', modo: 'fijado', forma: 'area', alcance: 5, radio: 1, recarga: 1, efectos: [dano(1.5, 'rayo')] },
      golpe('Filamento', [dano(0.7, 'rayo')]),
    ],
    aspecto: { cuerpo: 'medusa', tono: '#9ad8f0', tono2: '#fff7a8', detalle: ['brillo'] },
  },
  {
    id: 'inquilino_ausente', nombre: 'Inquilino ausente', bioma: 'viviendas', sabor: 'Solo se le ve si lo iluminas; te deja sin fuerzas.',
    vida: 17, dano: 5, conducta: 'cuerpo', rasgos: ['velado', 'vuela'], resiste: { fisico: 30, luz: -50 }, peso: 2,
    habilidades: [
      golpe('Reproche', [dano(0.9, 'sombra'), { t: 'estado', e: 'debil', turnos: 3 }], 3),
      golpe('Roce helado', [dano(1, 'sombra')]),
    ],
    aspecto: { cuerpo: 'fantasma', tono: '#b8d0d8', tono2: '#ffffff', detalle: ['cadena'] },
  },
  {
    id: 'aparador_hambriento', nombre: 'Aparador hambriento', bioma: 'viviendas', sabor: 'Un mueble con dientes: lento de pensar, brutal de cerca.',
    vida: 24, dano: 7, armadura: 1, conducta: 'emboscada', rasgos: ['pesado'], resiste: { fuego: -40 }, peso: 2,
    habilidades: [
      { id: 'portazo', nombre: 'Portazo', modo: 'fijado', forma: 'cono', alcance: 2, recarga: 2, efectos: [dano(1.6), { t: 'empuja', n: 2 }] },
      golpe('Bocado', [dano(0.9)]),
    ],
    aspecto: { cuerpo: 'mueble', tono: '#b88858', tono2: '#fff0d0', detalle: ['dientes'] },
  },
  {
    id: 'lavandera', nombre: 'Lavandera', bioma: 'viviendas', sabor: 'Cura a los suyos y a ti te cala hasta los huesos.',
    vida: 17, dano: 4, conducta: 'apoyo', peso: 2,
    habilidades: [
      { id: 'panos', nombre: 'Paños limpios', modo: 'seguido', forma: 'ser', alcance: 5, recarga: 3, uso: 'ayudar', efectos: [{ t: 'cura', n: 9 }] },
      { id: 'cubo', nombre: 'Cubo de agua', modo: 'fijado', forma: 'cono', alcance: 3, recarga: 3, efectos: [dano(0.9, 'frio'), { t: 'estado', e: 'mojado', turnos: 5 }] },
      { id: 'jabon', nombre: 'Jabonazo', modo: 'seguido', forma: 'ser', alcance: 3, recarga: 1, efectos: [dano(0.7)] },
    ],
    aspecto: { cuerpo: 'marinero', tono: '#8fc8d8', tono2: '#f8f8ff', detalle: ['capucha', 'algas'] },
  },
  {
    id: 'pulpo_despensa', nombre: 'Pulpo de despensa', bioma: 'viviendas', sabor: 'Tapa la vista con tinta y tira de ti desde dentro.',
    vida: 19, dano: 5, conducta: 'distancia', rasgos: ['nada'], peso: 2,
    habilidades: [
      { id: 'tinta', nombre: 'Chorro de tinta', modo: 'fijado', forma: 'area', alcance: 4, radio: 1, recarga: 6, efectos: [{ t: 'superficie', s: 'tinta', turnos: 4 }, dano(0.8)] },
      { id: 'tentaculo', nombre: 'Tentáculo', modo: 'seguido', forma: 'ser', alcance: 3, recarga: 1, efectos: [dano(0.8), { t: 'atrae', n: 1 }] },
    ],
    aspecto: { cuerpo: 'pulpo', tono: '#d08878', tono2: '#ffd8c8' },
  },
  {
    id: 'anguila_alumbrado', nombre: 'Anguila del alumbrado', bioma: 'viviendas', sabor: 'Vive en el cableado y electrocuta pasillos enteros.',
    vida: 29, dano: 7, conducta: 'cuerpo', rasgos: ['nada'], resiste: { rayo: 100 }, peso: 3,
    habilidades: [
      { id: 'arco', nombre: 'Arco voltaico', modo: 'fijado', forma: 'linea', alcance: 6, recarga: 3, efectos: [dano(1.8, 'rayo')] },
      golpe('Latigazo', [dano(0.9, 'rayo')]),
    ],
    aspecto: { cuerpo: 'anguila', tono: '#e8e05a', tono2: '#5ad8ff', detalle: ['brillo'] },
  },
  {
    id: 'casero', nombre: 'Casero', bioma: 'viviendas', sabor: 'Enfurece a los demás y te echa a bastonazos.',
    vida: 32, dano: 7, conducta: 'cuerpo', peso: 3,
    habilidades: [
      { id: 'exigir', nombre: 'Exigir el alquiler', modo: 'seguido', forma: 'ser', alcance: 6, recarga: 5, uso: 'ayudar', efectos: [{ t: 'estado', e: 'furia', turnos: 4, pot: 2 }] },
      { id: 'desahucio', nombre: 'Desahucio', modo: 'fijado', forma: 'casilla', alcance: 1, recarga: 3, efectos: [dano(1.6), { t: 'empuja', n: 3 }] },
      golpe('Bastonazo', [dano(1)]),
    ],
    aspecto: { cuerpo: 'esqueleto', tono: '#c8d8b8', tono2: '#d8a860', detalle: ['baston'] },
  },
  {
    id: 'langosta_banera', nombre: 'Langosta de bañera', bioma: 'viviendas', sabor: 'Coraza cerrada mientras no camina; su pinza rompe la tuya.',
    vida: 28, dano: 7, armadura: 2, conducta: 'cuerpo', rasgos: ['acorazado', 'nada'], resiste: { rayo: -40 }, peso: 3,
    habilidades: [
      { id: 'pinza', nombre: 'Pinza', modo: 'fijado', forma: 'cono', alcance: 2, recarga: 3, efectos: [dano(1.5), { t: 'estado', e: 'fragil', turnos: 3 }] },
      golpe('Tenazas', [dano(0.9)]),
    ],
    aspecto: { cuerpo: 'langosta', tono: '#e07058', tono2: '#ffd0a0' },
  },

  // ───────── Sala de Máquinas: aceite que prende, vapor y acero ─────────
  {
    id: 'rueda_suelta', nombre: 'Rueda suelta', bioma: 'maquinas', sabor: 'Rueda deprisa y deja heridas que se abren al andar.',
    vida: 11, dano: 4, armadura: 1, conducta: 'cuerpo', rasgos: ['rapido'], peso: 1,
    habilidades: [golpe('Dentellada', [dano(0.8), { t: 'estado', e: 'sangrado', turnos: 3, pot: 1 }])],
    aspecto: { cuerpo: 'engranaje', tono: '#d89850', tono2: '#ffe0a0' },
  },
  {
    id: 'aceitera_viva', nombre: 'Aceitera viva', bioma: 'maquinas', sabor: 'Lo deja todo pringado de aceite para que otro lo prenda.',
    vida: 12, dano: 3, conducta: 'distancia', resiste: { fuego: -50 }, peso: 1,
    habilidades: [
      { id: 'pringar', nombre: 'Pringar', modo: 'fijado', forma: 'area', alcance: 4, radio: 1, recarga: 4, efectos: [{ t: 'superficie', s: 'aceite', turnos: 12 }, { t: 'estado', e: 'lento', turnos: 2 }] },
      { id: 'chorro', nombre: 'Chorrito', modo: 'seguido', forma: 'ser', alcance: 3, recarga: 1, efectos: [dano(0.9)] },
    ],
    aspecto: { cuerpo: 'gota', tono: '#a88848', tono2: '#ffd860', detalle: ['remaches'] },
  },
  {
    id: 'chispon', nombre: 'Chispón', bioma: 'maquinas', sabor: 'Vuela sin rumbo, prende el aceite y explota al morir.',
    vida: 9, dano: 4, conducta: 'erratico', rasgos: ['vuela', 'explota'], resiste: { fuego: 100 }, peso: 1,
    habilidades: [
      { id: 'soltar', nombre: 'Soltar chispas', modo: 'fijado', forma: 'casilla', alcance: 2, recarga: 3, efectos: [dano(1, 'fuego'), { t: 'superficie', s: 'fuego', turnos: 2 }] },
      golpe('Quemadura', [dano(0.8, 'fuego')]),
    ],
    aspecto: { cuerpo: 'polilla', tono: '#ff8a4a', tono2: '#fff2a0', detalle: ['brillo'] },
  },
  {
    id: 'cochinilla_caldera', nombre: 'Cochinilla de caldera', bioma: 'maquinas', sabor: 'Hecha una bola no hay quien la rompa; pégale cuando ande.',
    vida: 13, dano: 4, armadura: 2, conducta: 'cobarde', rasgos: ['acorazado'], resiste: { fuego: 60 }, peso: 1,
    habilidades: [golpe('Topetazo', [dano(1)])],
    aspecto: { cuerpo: 'isopodo', tono: '#b0a8b8', tono2: '#ff9a60' },
  },
  {
    id: 'fogonero', nombre: 'Fogonero', bioma: 'maquinas', sabor: 'Lanza paladas de brasas: si hay aceite cerca, arde todo.',
    vida: 19, dano: 5, conducta: 'distancia', resiste: { fuego: 100, frio: -30 }, peso: 2,
    habilidades: [
      { id: 'palada', nombre: 'Palada de brasas', modo: 'fijado', forma: 'area', alcance: 5, radio: 1, recarga: 2, efectos: [dano(1.3, 'fuego'), { t: 'superficie', s: 'fuego', turnos: 3 }] },
      golpe('Palazo', [dano(0.9)]),
    ],
    aspecto: { cuerpo: 'marinero', tono: '#c87848', tono2: '#ffd070', detalle: ['vapor'] },
  },
  {
    id: 'remachadora', nombre: 'Remachadora', bioma: 'maquinas', sabor: 'Clavada al suelo, dispara en línea recta: acércate en diagonal.',
    vida: 20, dano: 6, armadura: 1, conducta: 'estatico', peso: 2,
    habilidades: [
      { id: 'rafaga', nombre: 'Ráfaga de remaches', modo: 'fijado', forma: 'linea', alcance: 7, recarga: 1, efectos: [dano(1.5)] },
      { id: 'remache', nombre: 'Remache', modo: 'seguido', forma: 'ser', alcance: 3, recarga: 1, efectos: [dano(0.6)] },
    ],
    aspecto: { cuerpo: 'torreta', tono: '#a0a8b0', tono2: '#ffb050' },
  },
  {
    id: 'escafandra_vacia', nombre: 'Escafandra vacía', bioma: 'maquinas', sabor: 'Nadie dentro; empuja como si lo hubiera.',
    vida: 24, dano: 5, armadura: 2, conducta: 'cuerpo', rasgos: ['pesado'], resiste: { rayo: -40 }, peso: 2,
    habilidades: [
      { id: 'empellon', nombre: 'Empellón', modo: 'fijado', forma: 'casilla', alcance: 1, recarga: 3, efectos: [dano(1.5), { t: 'empuja', n: 3 }] },
      golpe('Manotazo de plomo', [dano(1)]),
    ],
    aspecto: { cuerpo: 'escafandra', tono: '#c8a050', tono2: '#90e0e0' },
  },
  {
    id: 'manos_correa', nombre: 'Manos de la correa', bioma: 'maquinas', sabor: 'Te agarran desde lejos y no te sueltan.',
    vida: 18, dano: 5, conducta: 'cuerpo', peso: 2,
    habilidades: [
      { id: 'agarre', nombre: 'Agarre', modo: 'fijado', forma: 'linea', alcance: 4, recarga: 4, efectos: [dano(0.6), { t: 'atrae', n: 3 }, { t: 'estado', e: 'raices', turnos: 2 }] },
      golpe('Estrujar', [dano(1)]),
    ],
    aspecto: { cuerpo: 'manos', tono: '#d8a078', tono2: '#c0c8d0', detalle: ['cadena'] },
  },
  {
    id: 'mecanico', nombre: 'Mecánico sin llave', bioma: 'maquinas', sabor: 'Refuerza y repara a las máquinas desde atrás.',
    vida: 17, dano: 4, armadura: 1, conducta: 'apoyo', peso: 2,
    habilidades: [
      { id: 'soldar', nombre: 'Soldar', modo: 'seguido', forma: 'ser', alcance: 4, recarga: 3, uso: 'ayudar', efectos: [{ t: 'cura', n: 6 }, { t: 'escudo', n: 4 }] },
      { id: 'blindar', nombre: 'Blindar', modo: 'seguido', forma: 'ser', alcance: 4, recarga: 5, uso: 'ayudar', efectos: [{ t: 'estado', e: 'coraza', turnos: 4, pot: 2 }] },
      { id: 'soplete', nombre: 'Soplete', modo: 'seguido', forma: 'ser', alcance: 2, recarga: 1, efectos: [dano(0.8, 'fuego')] },
    ],
    aspecto: { cuerpo: 'automata', tono: '#90b0a0', tono2: '#ffc860', detalle: ['baston'] },
  },
  {
    id: 'caldera_andante', nombre: 'Caldera andante', bioma: 'maquinas', sabor: 'Suelta un cono de vapor con mucho aviso y estalla al caer.',
    vida: 34, dano: 8, armadura: 1, conducta: 'cuerpo', rasgos: ['pesado', 'explota'], resiste: { fuego: 100, frio: -40 }, peso: 3,
    habilidades: [
      { id: 'purga', nombre: 'Purga de vapor', modo: 'fijado', forma: 'cono', alcance: 3, recarga: 3, carga: 2, efectos: [dano(2, 'fuego'), { t: 'estado', e: 'quemado', turnos: 3, pot: 2 }] },
      golpe('Embestida de hierro', [dano(0.8)]),
    ],
    aspecto: { cuerpo: 'caldera', tono: '#c85838', tono2: '#ffc070', detalle: ['vapor'] },
  },
  {
    id: 'automata_prensa', nombre: 'Autómata de prensa', bioma: 'maquinas', sabor: 'Carga en línea recta y, si te alcanza, te aturde. Sal de su fila.',
    vida: 32, dano: 8, armadura: 2, conducta: 'cuerpo', rasgos: ['pesado'], resiste: { rayo: -50 }, peso: 3,
    habilidades: [
      { id: 'carga', nombre: 'Carga de émbolo', modo: 'fijado', forma: 'linea', alcance: 5, recarga: 4, efectos: [{ t: 'embiste' }, dano(1.6), { t: 'estado', e: 'aturdido', turnos: 1 }] },
      golpe('Prensar', [dano(0.9)]),
    ],
    aspecto: { cuerpo: 'automata', tono: '#d0a048', tono2: '#ff7050', detalle: ['cuerno'] },
  },
  {
    id: 'bobina', nombre: 'Bobina', bioma: 'maquinas', sabor: 'Se carga a la vista de todos y descarga a su alrededor.',
    vida: 27, dano: 7, armadura: 1, conducta: 'cuerpo', resiste: { rayo: 100 }, peso: 3,
    habilidades: [
      { id: 'cargar', nombre: 'Acumular', modo: 'seguido', forma: 'yo', alcance: 0, recarga: 7, uso: 'propia', efectos: [{ t: 'escudo', n: 8 }, { t: 'estado', e: 'furia', turnos: 4, pot: 2, a: 'yo' }] },
      { id: 'anillo', nombre: 'Anillo de rayos', modo: 'fijado', forma: 'nova', alcance: 2, radio: 2, recarga: 3, carga: 2, efectos: [dano(1.5, 'rayo')] },
      golpe('Contacto', [dano(0.9, 'rayo')]),
    ],
    aspecto: { cuerpo: 'torreta', tono: '#70b8e8', tono2: '#fff890', detalle: ['brillo', 'antenas'] },
  },

  // ───────── Cimientos de Coral: esporas, púas y veneno ─────────
  {
    id: 'erizo_suelto', nombre: 'Erizo suelto', bioma: 'coral', sabor: 'Pegarle de cerca duele más que sus golpes.',
    vida: 11, dano: 3, conducta: 'cuerpo', rasgos: ['espinoso'], peso: 1,
    habilidades: [golpe('Pincharse', [dano(1)])],
    aspecto: { cuerpo: 'erizo', tono: '#b070d8', tono2: '#ffc0f0' },
  },
  {
    id: 'pez_espora', nombre: 'Pez espora', bioma: 'coral', sabor: 'Nada por el aire y va sembrando veneno.',
    vida: 10, dano: 3, conducta: 'erratico', rasgos: ['vuela'], peso: 1,
    habilidades: [
      { id: 'sembrar', nombre: 'Sembrar esporas', modo: 'fijado', forma: 'casilla', alcance: 3, recarga: 4, efectos: [dano(0.9, 'veneno'), { t: 'superficie', s: 'esporas', turnos: 5 }] },
      golpe('Coletazo', [dano(1)]),
    ],
    aspecto: { cuerpo: 'pez', tono: '#ff9a70', tono2: '#b8ff90', detalle: ['aletas'] },
  },
  {
    id: 'caracol_baboso', nombre: 'Caracol baboso', bioma: 'coral', sabor: 'Lento, te hace lento y se cura si lo dejas.',
    vida: 14, dano: 3, armadura: 1, conducta: 'cuerpo', rasgos: ['regenera'], resiste: { fuego: -30 }, peso: 1,
    habilidades: [golpe('Baba', [dano(0.9), { t: 'estado', e: 'lento', turnos: 2 }])],
    aspecto: { cuerpo: 'caracol', tono: '#f0a8b8', tono2: '#fff0c8' },
  },
  {
    id: 'estrella_partida', nombre: 'Estrella partida', bioma: 'coral', sabor: 'Córtala y tendrás dos.',
    vida: 13, dano: 4, conducta: 'cuerpo', rasgos: ['divide'], peso: 1,
    habilidades: [golpe('Ventosas', [dano(0.8), { t: 'estado', e: 'raices', turnos: 1 }], 2), golpe('Brazo', [dano(1)])],
    aspecto: { cuerpo: 'estrella', tono: '#ff7a68', tono2: '#ffe0b0' },
  },
  {
    id: 'anemona', nombre: 'Anémona boba', bioma: 'coral', sabor: 'No se mueve, pero tira de quien pasa cerca.',
    vida: 21, dano: 5, conducta: 'estatico', resiste: { veneno: 100 }, peso: 2,
    habilidades: [
      { id: 'filamentos', nombre: 'Filamentos', modo: 'fijado', forma: 'nova', alcance: 3, radio: 3, recarga: 2, efectos: [dano(0.8, 'veneno'), { t: 'atrae', n: 2 }, { t: 'estado', e: 'veneno', turnos: 3, pot: 1 }] },
      golpe('Envolver', [dano(1.1, 'veneno')]),
    ],
    aspecto: { cuerpo: 'anemona', tono: '#ff80b8', tono2: '#a0ffd0' },
  },
  {
    id: 'hongo_lumbre', nombre: 'Hongo de lumbre', bioma: 'coral', sabor: 'Bombardea con esporas desde su sitio y revienta al caer.',
    vida: 17, dano: 5, conducta: 'estatico', rasgos: ['explota'], resiste: { fuego: -40, veneno: 100 }, peso: 2,
    habilidades: [
      { id: 'nube', nombre: 'Nube de esporas', modo: 'fijado', forma: 'area', alcance: 5, radio: 1, recarga: 3, efectos: [dano(1, 'veneno'), { t: 'superficie', s: 'esporas', turnos: 5 }] },
      { id: 'bufido', nombre: 'Bufido', modo: 'seguido', forma: 'ser', alcance: 2, recarga: 1, efectos: [dano(0.8, 'veneno')] },
    ],
    aspecto: { cuerpo: 'hongo', tono: '#e8a050', tono2: '#c0ff80', detalle: ['brillo'] },
  },
  {
    id: 'cangrejo_ermitano', nombre: 'Cangrejo ermitaño', bioma: 'coral', sabor: 'Se mete en su concha para aguantar y luego contraataca.',
    vida: 22, dano: 6, armadura: 1, conducta: 'cuerpo', rasgos: ['acorazado'], peso: 2,
    habilidades: [
      { id: 'concha', nombre: 'Meterse en la concha', modo: 'seguido', forma: 'yo', alcance: 0, recarga: 7, uso: 'propia', efectos: [{ t: 'escudo', n: 7 }] },
      golpe('Pinza', [dano(1)]),
    ],
    aspecto: { cuerpo: 'cangrejo', tono: '#f08850', tono2: '#ffe8c0', detalle: ['percebes'] },
  },
  {
    id: 'sirena_menor', nombre: 'Sirena menor', bioma: 'coral', sabor: 'Canta para curar a los suyos y para llamarte hacia ella.',
    vida: 18, dano: 4, conducta: 'apoyo', rasgos: ['nada'], peso: 2,
    habilidades: [
      { id: 'nana', nombre: 'Nana', modo: 'seguido', forma: 'ser', alcance: 5, recarga: 4, uso: 'ayudar', efectos: [{ t: 'cura', n: 6 }, { t: 'estado', e: 'regenera', turnos: 3, pot: 2 }] },
      { id: 'canto', nombre: 'Canto', modo: 'seguido', forma: 'ser', alcance: 5, recarga: 4, efectos: [dano(0.6, 'sombra'), { t: 'atrae', n: 2 }] },
      { id: 'nota', nombre: 'Nota aguda', modo: 'fijado', forma: 'linea', alcance: 5, recarga: 2, efectos: [dano(1.5, 'sombra')] },
    ],
    aspecto: { cuerpo: 'sirena', tono: '#70e0c0', tono2: '#ffb8d8' },
  },
  {
    id: 'raya_espinosa', nombre: 'Raya espinosa', bioma: 'coral', sabor: 'Pasa de largo como un cuchillo y deja veneno.',
    vida: 16, dano: 5, conducta: 'cuerpo', rasgos: ['vuela', 'rapido'], peso: 2,
    habilidades: [
      { id: 'pasada', nombre: 'Pasada', modo: 'fijado', forma: 'linea', alcance: 4, recarga: 3, efectos: [{ t: 'embiste' }, dano(1.4), { t: 'estado', e: 'veneno', turnos: 3, pot: 2 }] },
      golpe('Aguijón', [dano(0.9)]),
    ],
    aspecto: { cuerpo: 'raya', tono: '#9a90f0', tono2: '#ffd8a0', detalle: ['espinas'] },
  },
  {
    id: 'gorgona_coral', nombre: 'Gorgona de coral', bioma: 'coral', sabor: 'Llama erizos y azota todo lo que tiene delante.',
    vida: 30, dano: 7, armadura: 1, conducta: 'cuerpo', rasgos: ['pesado'], resiste: { veneno: 100, fuego: -25 }, peso: 3,
    habilidades: [
      { id: 'brote', nombre: 'Brote', modo: 'seguido', forma: 'yo', alcance: 0, recarga: 12, uso: 'propia', efectos: [{ t: 'invoca', id: 'erizo_suelto', n: 1 }] },
      { id: 'azote', nombre: 'Azote de ramas', modo: 'fijado', forma: 'cono', alcance: 3, recarga: 2, efectos: [dano(1.5)] },
      golpe('Rama', [dano(0.9)]),
    ],
    aspecto: { cuerpo: 'coral', tono: '#ff5a80', tono2: '#ffd0a0', detalle: ['tentaculos'] },
  },
  {
    id: 'tiburon_arrecife', nombre: 'Tiburón de arrecife', bioma: 'coral', sabor: 'Huele la sangre: se enfurece y te abre heridas.',
    vida: 31, dano: 8, conducta: 'cuerpo', rasgos: ['nada'], peso: 3,
    habilidades: [
      { id: 'frenesi', nombre: 'Frenesí', modo: 'seguido', forma: 'yo', alcance: 0, recarga: 9, uso: 'propia', efectos: [{ t: 'estado', e: 'furia', turnos: 4, pot: 3, a: 'yo' }] },
      { id: 'dentellada', nombre: 'Dentellada', modo: 'fijado', forma: 'casilla', alcance: 1, recarga: 3, efectos: [dano(1.7), { t: 'estado', e: 'sangrado', turnos: 4, pot: 2 }] },
      golpe('Mordisco', [dano(0.9)]),
    ],
    aspecto: { cuerpo: 'tiburon', tono: '#88a8c8', tono2: '#ffe0e0', detalle: ['dientes'] },
  },
  {
    id: 'nautilo_coronado', nombre: 'Nautilo coronado', bioma: 'coral', sabor: 'Fortaleza que dispara a lo lejos y aparta al que se acerca.',
    vida: 28, dano: 7, armadura: 2, conducta: 'distancia', rasgos: ['pesado'], peso: 3,
    habilidades: [
      { id: 'torbellino', nombre: 'Torbellino', modo: 'fijado', forma: 'nova', alcance: 1, radio: 1, recarga: 3, efectos: [dano(1), { t: 'empuja', n: 3 }] },
      { id: 'chorro', nombre: 'Chorro a presión', modo: 'fijado', forma: 'linea', alcance: 7, recarga: 2, efectos: [dano(1.6, 'frio'), { t: 'estado', e: 'mojado', turnos: 3 }] },
      { id: 'escupir', nombre: 'Escupir arena', modo: 'seguido', forma: 'ser', alcance: 4, recarga: 1, efectos: [dano(0.6)] },
    ],
    aspecto: { cuerpo: 'caracol', tono: '#e8d0a0', tono2: '#ff8060', detalle: ['corona', 'tentaculos'] },
  },

  // ───────── Fosa Abisal: lo que teme la luz y lo que la devora ─────────
  {
    id: 'larva_fosa', nombre: 'Larva de la fosa', bioma: 'fosa', sabor: 'No entra en la luz plena; en la sombra, viene en grupo.',
    vida: 10, dano: 4, conducta: 'cuerpo', rasgos: ['temeLuz'], resiste: { luz: -50 }, peso: 1,
    habilidades: [golpe('Roer', [dano(1)])],
    aspecto: { cuerpo: 'gusano', tono: '#a890e8', tono2: '#e0fff8', detalle: ['brillo'] },
  },
  {
    id: 'sombra_menuda', nombre: 'Sombra menuda', bioma: 'fosa', sabor: 'Sin luz no se la ve; con luz no se atreve.',
    vida: 9, dano: 5, conducta: 'cuerpo', rasgos: ['velado', 'temeLuz', 'vuela'], resiste: { fisico: 20, luz: -100, sombra: 80 }, peso: 1,
    habilidades: [golpe('Arañazo', [dano(1, 'sombra')])],
    aspecto: { cuerpo: 'sombra', tono: '#8878c8', tono2: '#ff90c0' },
  },
  {
    id: 'pez_vibora', nombre: 'Pez víbora', bioma: 'fosa', sabor: 'Muerde, corre y vuelve cuando no miras.',
    vida: 11, dano: 4, conducta: 'cobarde', rasgos: ['rapido'], peso: 1,
    habilidades: [golpe('Colmillos', [dano(0.8), { t: 'estado', e: 'sangrado', turnos: 3, pot: 2 }])],
    aspecto: { cuerpo: 'pez', tono: '#60c8d8', tono2: '#f0f0ff', detalle: ['dientes', 'antenas'] },
  },
  {
    id: 'manos_pecio', nombre: 'Manos del pecio', bioma: 'fosa', sabor: 'Salen del suelo cuando ya estás encima.',
    vida: 13, dano: 4, conducta: 'emboscada', peso: 1,
    habilidades: [golpe('Sujetar', [dano(0.7, 'frio'), { t: 'estado', e: 'raices', turnos: 2 }], 3), golpe('Tirar', [dano(1, 'frio')])],
    aspecto: { cuerpo: 'manos', tono: '#98c0b8', tono2: '#e8fff0' },
  },
  {
    id: 'rape_mendigo', nombre: 'Rape mendigo', bioma: 'fosa', sabor: 'Pide luz y, si no se la das, la toma.',
    vida: 22, dano: 5, conducta: 'cuerpo', rasgos: ['comeLuz', 'buscaLuz'], peso: 2,
    habilidades: [
      { id: 'sorber', nombre: 'Sorber la llama', modo: 'seguido', forma: 'ser', alcance: 3, recarga: 4, efectos: [dano(0.5, 'sombra'), { t: 'apagaLuz', n: 5 }] },
      golpe('Tarascada', [dano(1)]),
    ],
    aspecto: { cuerpo: 'rape', tono: '#7890a8', tono2: '#b0ffd0', detalle: ['farol'] },
  },
  {
    id: 'calamar_negro', nombre: 'Calamar negro', bioma: 'fosa', sabor: 'Te ciega con tinta y ataca desde la nube.',
    vida: 18, dano: 5, conducta: 'distancia', rasgos: ['vuela'], peso: 2,
    habilidades: [
      { id: 'nube', nombre: 'Nube negra', modo: 'fijado', forma: 'area', alcance: 5, radio: 1, recarga: 6, efectos: [{ t: 'superficie', s: 'tinta', turnos: 4 }, { t: 'estado', e: 'cegado', turnos: 2 }] },
      { id: 'lanza', nombre: 'Tentáculo lanza', modo: 'fijado', forma: 'linea', alcance: 4, recarga: 1, efectos: [dano(1.6)] },
      { id: 'latigo', nombre: 'Látigo', modo: 'seguido', forma: 'ser', alcance: 2, efectos: [dano(0.7)] },
    ],
    aspecto: { cuerpo: 'calamar', tono: '#b070c0', tono2: '#a0f0ff' },
  },
  {
    id: 'ojo_abisal', nombre: 'Ojo abisal', bioma: 'fosa', sabor: 'Cuanta más luz llevas, desde más lejos te mira y te vacía.',
    vida: 16, dano: 5, conducta: 'distancia', rasgos: ['vuela', 'buscaLuz'], resiste: { luz: -40 }, peso: 2,
    habilidades: [
      { id: 'juicio', nombre: 'Juicio', modo: 'fijado', forma: 'casilla', alcance: 6, recarga: 3, carga: 2, efectos: [dano(2.2, 'sombra')] },
      { id: 'vaciar', nombre: 'Vaciar', modo: 'seguido', forma: 'ser', alcance: 5, recarga: 2, efectos: [dano(0.5, 'sombra'), { t: 'apagaLuz', n: 4 }] },
      { id: 'mirada', nombre: 'Mirada fija', modo: 'seguido', forma: 'ser', alcance: 3, recarga: 1, efectos: [dano(0.7, 'sombra')] },
    ],
    aspecto: { cuerpo: 'ojo', tono: '#c0a0f8', tono2: '#70ffe0', detalle: ['tentaculos'] },
  },
  {
    id: 'buzo_perdido', nombre: 'Buzo perdido', bioma: 'fosa', sabor: 'Aún arrastra el ancla; apártate cuando la levante.',
    vida: 24, dano: 7, armadura: 2, conducta: 'cuerpo', rasgos: ['pesado'], resiste: { rayo: -40 }, peso: 2,
    habilidades: [
      { id: 'ancla', nombre: 'Anclazo', modo: 'fijado', forma: 'area', alcance: 2, radio: 1, recarga: 3, carga: 2, efectos: [dano(1.9)] },
      golpe('Empujón cansado', [dano(0.8)]),
    ],
    aspecto: { cuerpo: 'escafandra', tono: '#90a890', tono2: '#ff9060', detalle: ['ancla', 'algas'] },
  },
  {
    id: 'sanguijuela', nombre: 'Sanguijuela ciega', bioma: 'fosa', sabor: 'Se cura con cada mordisco: mátala deprisa o apártala.',
    vida: 19, dano: 5, conducta: 'cuerpo', resiste: { fuego: -40 }, peso: 2,
    habilidades: [golpe('Chupar', [{ t: 'dano', esc: 1, robo: 80 }])],
    aspecto: { cuerpo: 'gusano', tono: '#d06088', tono2: '#ffd0d8', detalle: ['dientes'] },
  },
  {
    id: 'corifeo', nombre: 'Corifeo ahogado', bioma: 'fosa', sabor: 'Dirige el coro: llama larvas y enfurece a los demás.',
    vida: 27, dano: 6, conducta: 'apoyo', rasgos: ['vuela'], resiste: { fisico: 20, luz: -30 }, peso: 3,
    habilidades: [
      { id: 'llamar', nombre: 'Llamar al coro', modo: 'seguido', forma: 'yo', alcance: 0, recarga: 11, uso: 'propia', efectos: [{ t: 'invoca', id: 'larva_fosa', n: 2 }] },
      { id: 'dirigir', nombre: 'Dirigir', modo: 'seguido', forma: 'ser', alcance: 6, recarga: 4, uso: 'ayudar', efectos: [{ t: 'estado', e: 'furia', turnos: 3, pot: 2 }] },
      { id: 'lamento', nombre: 'Lamento', modo: 'fijado', forma: 'area', alcance: 6, radio: 1, recarga: 2, efectos: [dano(1.4, 'sombra'), { t: 'estado', e: 'debil', turnos: 2 }] },
    ],
    aspecto: { cuerpo: 'fantasma', tono: '#a0b0e8', tono2: '#ffe0ff', detalle: ['capucha'] },
  },
  {
    id: 'leviatan_joven', nombre: 'Leviatán joven', bioma: 'fosa', sabor: 'Embiste de punta a punta; si chocas, duele el doble.',
    vida: 36, dano: 8, armadura: 1, conducta: 'cuerpo', rasgos: ['pesado', 'vuela'], peso: 3,
    habilidades: [
      { id: 'arremetida', nombre: 'Arremetida', modo: 'fijado', forma: 'linea', alcance: 6, recarga: 3, efectos: [{ t: 'embiste' }, dano(1.6), { t: 'empuja', n: 3 }] },
      { id: 'coletazo', nombre: 'Coletazo', modo: 'fijado', forma: 'nova', alcance: 1, radio: 1, recarga: 2, efectos: [dano(1.4)] },
      golpe('Mordisco', [dano(0.9)]),
    ],
    aspecto: { cuerpo: 'anguila', tono: '#5890d0', tono2: '#d0ffe8', detalle: ['cuerno', 'dientes'] },
  },
  {
    id: 'devorafaros', nombre: 'Devorafaros', bioma: 'fosa', sabor: 'Apaga los fanales a su paso y crece con cada golpe a oscuras.',
    vida: 30, dano: 7, conducta: 'cuerpo', rasgos: ['comeLuz', 'regenera'], resiste: { sombra: 80, luz: -60 }, peso: 3,
    habilidades: [
      { id: 'eclipse', nombre: 'Eclipse', modo: 'fijado', forma: 'cono', alcance: 3, recarga: 4, efectos: [dano(1.5, 'sombra'), { t: 'estado', e: 'cegado', turnos: 2 }] },
      golpe('Tragar luz', [dano(0.9, 'sombra'), { t: 'apagaLuz', n: 3 }]),
    ],
    aspecto: { cuerpo: 'sombra', tono: '#6a60b8', tono2: '#ffd070', detalle: ['cuerno', 'dientes'] },
  },
];

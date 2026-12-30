import type { DefJefe, Efecto, HabEnemigo, TipoDano } from '../nucleo/tipos.ts';

// Dos por bioma. Cada uno plantea una pregunta sobre la luz o el terreno y todo
// golpe fuerte es fijado: se responde con posición, no con un objeto concreto.
// Los efectos de cambio de fase nunca hacen daño directo.

const dano = (esc: number, tipo: TipoDano = 'fisico'): Efecto => ({ t: 'dano', esc, tipo });
const golpe = (nombre: string, efectos: Efecto[], recarga = 0): HabEnemigo => ({ id: 'golpe', nombre, modo: 'seguido', forma: 'ser', alcance: 1, recarga, efectos });

// ── Galería ──
const polvo: HabEnemigo = { id: 'polvo', nombre: 'Polvo cegador', modo: 'fijado', forma: 'cono', alcance: 3, recarga: 4, efectos: [dano(1.2), { t: 'estado', e: 'cegado', turnos: 3 }] };
const beberLlama = golpe('Beber la llama', [dano(0.9), { t: 'apagaLuz', n: 3 }]);
const vendaval: HabEnemigo = { id: 'vendaval', nombre: 'Vendaval de alas', modo: 'fijado', forma: 'nova', alcance: 2, radio: 2, recarga: 5, carga: 2, efectos: [dano(1.8), { t: 'empuja', n: 3 }] };
const picado: HabEnemigo = { id: 'picado', nombre: 'Caída a la llama', modo: 'fijado', forma: 'linea', alcance: 7, recarga: 3, efectos: [{ t: 'embiste' }, dano(1.6)] };

const haz = (carga: 1 | 2, esc: number): HabEnemigo => ({ id: 'haz', nombre: 'Haz de Fresnel', modo: 'fijado', forma: 'linea', alcance: 12, recarga: 4, carga, efectos: [dano(esc, 'luz')] });
const foco: HabEnemigo = { id: 'foco', nombre: 'Foco al rojo', modo: 'fijado', forma: 'area', alcance: 7, radio: 1, recarga: 4, efectos: [dano(1.4, 'luz')] };
const repeler: HabEnemigo = { id: 'repeler', nombre: 'Fulgor', modo: 'fijado', forma: 'nova', alcance: 2, radio: 2, recarga: 5, carga: 2, efectos: [dano(1.3, 'luz'), { t: 'empuja', n: 2 }] };
const punzada: HabEnemigo = { id: 'punzada', nombre: 'Punzada de luz', modo: 'seguido', forma: 'ser', alcance: 4, recarga: 2, efectos: [dano(0.7, 'luz')] };

// ── Viviendas ──
const fregar: HabEnemigo = { id: 'fregar', nombre: 'Fregar el suelo', modo: 'fijado', forma: 'cono', alcance: 3, recarga: 4, efectos: [dano(1, 'frio'), { t: 'estado', e: 'mojado', turnos: 5 }, { t: 'empuja', n: 1 }] };
const llaves: HabEnemigo = { id: 'llaves', nombre: 'Lanzar el manojo', modo: 'fijado', forma: 'linea', alcance: 6, recarga: 2, efectos: [dano(1.5)] };
const cadena: HabEnemigo = { id: 'cadena', nombre: 'Ven aquí ahora mismo', modo: 'fijado', forma: 'linea', alcance: 7, recarga: 5, efectos: [dano(0.6), { t: 'atrae', n: 6 }] };
const timbre: HabEnemigo = { id: 'timbre', nombre: 'Timbre del servicio', modo: 'fijado', forma: 'nova', alcance: 2, radio: 2, recarga: 5, carga: 2, efectos: [dano(1.9, 'rayo')] };

const tentaculos: HabEnemigo = { id: 'tentaculos', nombre: 'Tentáculos por el techo', modo: 'fijado', forma: 'area', alcance: 6, radio: 1, recarga: 2, efectos: [dano(1.5)] };
const tinta: HabEnemigo = { id: 'tinta', nombre: 'Apagar la habitación', modo: 'fijado', forma: 'area', alcance: 5, radio: 2, recarga: 9, efectos: [{ t: 'superficie', s: 'tinta', turnos: 4 }, dano(0.8)] };
const estrujar: HabEnemigo = { id: 'estrujar', nombre: 'Estrujar', modo: 'fijado', forma: 'nova', alcance: 2, radio: 2, recarga: 4, carga: 2, efectos: [dano(2)] };

// ── Máquinas ──
const derrame: HabEnemigo = { id: 'derrame', nombre: 'Derrame', modo: 'fijado', forma: 'area', alcance: 5, radio: 2, recarga: 6, efectos: [{ t: 'superficie', s: 'aceite', turnos: 14 }, dano(0.5)] };
const escupitajo: HabEnemigo = { id: 'escupitajo', nombre: 'Escupir brasas', modo: 'fijado', forma: 'area', alcance: 6, radio: 1, recarga: 3, efectos: [dano(1.2, 'fuego'), { t: 'superficie', s: 'fuego', turnos: 3 }] };
const purga: HabEnemigo = { id: 'purga', nombre: 'Purga mayor', modo: 'fijado', forma: 'cono', alcance: 4, recarga: 4, carga: 2, efectos: [dano(2.1, 'fuego')] };
const sobrepresion: HabEnemigo = { id: 'sobrepresion', nombre: 'Sobrepresión', modo: 'fijado', forma: 'nova', alcance: 2, radio: 2, recarga: 5, carga: 2, efectos: [dano(2, 'fuego'), { t: 'empuja', n: 2 }] };

const rodada: HabEnemigo = { id: 'rodada', nombre: 'Rodada', modo: 'fijado', forma: 'linea', alcance: 9, recarga: 3, efectos: [{ t: 'embiste' }, dano(1.6), { t: 'empuja', n: 1 }] };
const dientes: HabEnemigo = { id: 'dientes', nombre: 'Dientes', modo: 'fijado', forma: 'nova', alcance: 1, radio: 1, recarga: 2, efectos: [dano(1.4), { t: 'estado', e: 'sangrado', turnos: 3, pot: 2 }] };
const ajuste: HabEnemigo = { id: 'ajuste', nombre: 'Ajuste de par', modo: 'seguido', forma: 'yo', alcance: 0, recarga: 9, uso: 'propia', efectos: [{ t: 'estado', e: 'coraza', turnos: 4, pot: 2, a: 'yo' }] };
const campoRayo: HabEnemigo = { id: 'campo', nombre: 'Fuera de tolerancia', modo: 'fijado', forma: 'area', alcance: 7, radio: 2, recarga: 4, carga: 2, efectos: [dano(2, 'rayo'), { t: 'estado', e: 'aturdido', turnos: 1 }] };

// ── Coral ──
const perla: HabEnemigo = { id: 'perla', nombre: 'Perla negra', modo: 'fijado', forma: 'linea', alcance: 9, recarga: 2, efectos: [dano(1.6)] };
const esporas: HabEnemigo = { id: 'esporas', nombre: 'Desove', modo: 'fijado', forma: 'area', alcance: 7, radio: 1, recarga: 3, efectos: [dano(1, 'veneno'), { t: 'superficie', s: 'esporas', turnos: 5 }] };
const cerrarse: HabEnemigo = { id: 'cerrarse', nombre: 'Cerrarse', modo: 'seguido', forma: 'yo', alcance: 0, recarga: 9, uso: 'propia', efectos: [{ t: 'escudo', n: 14 }] };
const cepo: HabEnemigo = { id: 'cepo', nombre: 'Cepo de nácar', modo: 'fijado', forma: 'nova', alcance: 1, radio: 1, recarga: 2, efectos: [dano(1.6)] };

const pinza: HabEnemigo = { id: 'pinza', nombre: 'Pinza real', modo: 'fijado', forma: 'cono', alcance: 2, recarga: 3, efectos: [dano(1.6), { t: 'estado', e: 'fragil', turnos: 3 }] };
const salto: HabEnemigo = { id: 'salto', nombre: 'Caer encima', modo: 'fijado', forma: 'area', alcance: 6, radio: 1, recarga: 5, carga: 2, efectos: [{ t: 'teleporta' }, dano(2.1)] };
const burbujas: HabEnemigo = { id: 'burbujas', nombre: 'Espuma', modo: 'seguido', forma: 'ser', alcance: 4, recarga: 3, efectos: [dano(0.6, 'frio'), { t: 'estado', e: 'lento', turnos: 2 }] };

// ── Fosa ──
const reclamo: HabEnemigo = { id: 'reclamo', nombre: 'Reclamo', modo: 'fijado', forma: 'linea', alcance: 8, recarga: 5, efectos: [dano(0.5, 'luz'), { t: 'atrae', n: 5 }, { t: 'estado', e: 'marcado', turnos: 3, pot: 25 }] };
const engullir: HabEnemigo = { id: 'engullir', nombre: 'Engullir', modo: 'fijado', forma: 'cono', alcance: 3, recarga: 4, carga: 2, efectos: [dano(2.2)] };
const sorber: HabEnemigo = { id: 'sorber', nombre: 'Sorber la lámpara', modo: 'seguido', forma: 'ser', alcance: 4, recarga: 4, efectos: [dano(0.6, 'sombra'), { t: 'apagaLuz', n: 6 }] };

const silencio: HabEnemigo = { id: 'silencio', nombre: 'Silencio', modo: 'fijado', forma: 'area', alcance: 8, radio: 2, recarga: 5, carga: 2, efectos: [dano(2, 'sombra')] };
const zarpa: HabEnemigo = { id: 'zarpa', nombre: 'Zarpa de sombra', modo: 'fijado', forma: 'linea', alcance: 6, recarga: 2, efectos: [dano(1.4, 'sombra')] };
const preguntar: HabEnemigo = { id: 'preguntar', nombre: 'Preguntar tu nombre', modo: 'seguido', forma: 'ser', alcance: 6, recarga: 3, efectos: [dano(0.7, 'sombra'), { t: 'estado', e: 'debil', turnos: 2 }] };

const invocar = (id: string, nombre: string, def: string, n: number, recarga: number): HabEnemigo => ({ id, nombre, modo: 'seguido', forma: 'yo', alcance: 0, recarga, uso: 'propia', efectos: [{ t: 'invoca', id: def, n }] });

export const JEFES: DefJefe[] = [
  {
    id: 'reina_polilla', nombre: 'La Reina Polilla', titulo: 'La que vino por la llama', bioma: 'galeria',
    sabor: 'Se bebe la luz a mordiscos. Apagar el farol la despista; matarla a oscuras, no.',
    vida: 128, dano: 10, conducta: 'cuerpo', rasgos: ['vuela', 'buscaLuz'], resiste: { fuego: -30, luz: 30 }, peso: 3,
    habilidades: [polvo, picado, beberLlama],
    fases: [{ hasta: 0.5, nombre: 'Enjambre', alEntrar: [{ t: 'invoca', id: 'polilla_ceniza', n: 2 }], habilidades: [vendaval, invocar('llamar', 'Llamar al enjambre', 'polilla_ceniza', 2, 14), polvo, picado, beberLlama] }],
    aspecto: { cuerpo: 'polilla', tono: '#f0d890', tono2: '#ff9a50', detalle: ['corona', 'alas'], escala: 1.6 },
  },
  {
    id: 'gran_fresnel', nombre: 'Gran Fresnel', titulo: 'La lente que mira', bioma: 'galeria',
    sabor: 'No se mueve. Mira en línea recta y quema lo que mira: rodéala en diagonal.',
    vida: 118, dano: 8, armadura: 1, conducta: 'estatico', rasgos: ['pesado'], resiste: { luz: 80, rayo: -25 }, peso: 3,
    habilidades: [repeler, haz(2, 2.2), foco, punzada],
    fases: [{ hasta: 0.5, nombre: 'Lente partida', alEntrar: [{ t: 'superficie', s: 'fuego', turnos: 5, radio: 1, en: 'yo' }, { t: 'invoca', id: 'pavesa', n: 2 }], habilidades: [repeler, haz(1, 1.7), { ...foco, radio: 2, recarga: 3 }, punzada] }],
    aspecto: { cuerpo: 'espejo', tono: '#ffd070', tono2: '#a0f0ff', detalle: ['corona', 'brillo'], escala: 1.6 },
  },
  {
    id: 'ama_llaves', nombre: 'El Ama de Llaves', titulo: 'Todas las puertas son suyas', bioma: 'viviendas',
    sabor: 'Primero friega; luego llama al timbre. Sécate o apártate antes de que suene.',
    vida: 140, dano: 11, conducta: 'cuerpo', peso: 3,
    habilidades: [cadena, fregar, llaves, golpe('Bofetada', [dano(0.9)])],
    fases: [
      { hasta: 0.6, nombre: 'Timbre del servicio', alEntrar: [{ t: 'invoca', id: 'lavandera', n: 1 }, { t: 'estado', e: 'mojado', turnos: 4 }], habilidades: [timbre, cadena, fregar, llaves, golpe('Bofetada', [dano(0.9)])] },
      { hasta: 0.25, nombre: 'Última limpieza', alEntrar: [{ t: 'estado', e: 'furia', turnos: 6, pot: 2, a: 'yo' }], habilidades: [timbre, llaves, golpe('Escobazo', [dano(1), { t: 'empuja', n: 1 }])] },
    ],
    aspecto: { cuerpo: 'marinero', tono: '#d0b8e0', tono2: '#ffe070', detalle: ['corona', 'cadena'], escala: 1.5 },
  },
  {
    id: 'inquilino_atico', nombre: 'El Inquilino del Ático', titulo: 'Ocho brazos y ningún contrato', bioma: 'viviendas',
    sabor: 'Apaga la habitación y golpea por el techo. No te quedes dentro de la tinta.',
    vida: 140, dano: 11, conducta: 'distancia', rasgos: ['nada'], resiste: { rayo: -30 }, peso: 3,
    habilidades: [estrujar, tinta, tentaculos, golpe('Ventosa', [dano(0.9)])],
    fases: [{ hasta: 0.5, nombre: 'Se baja del techo', alEntrar: [{ t: 'superficie', s: 'tinta', turnos: 4, radio: 2, en: 'yo' }], habilidades: [estrujar, tinta, { ...tentaculos, recarga: 1, efectos: [dano(1.5), { t: 'estado', e: 'raices', turnos: 1 }] }, golpe('Ventosa', [dano(1)])] }],
    aspecto: { cuerpo: 'pulpo', tono: '#e08070', tono2: '#ffe0a0', detalle: ['sombrero', 'muchosojos'], escala: 1.6 },
  },
  {
    id: 'caldera_madre', nombre: 'Caldera Madre', titulo: 'La que calienta el fondo', bioma: 'maquinas',
    sabor: 'Derrama, y luego escupe brasas. Sal del aceite antes de que prenda.',
    vida: 118, dano: 8, armadura: 1, conducta: 'cuerpo', rasgos: ['pesado'], resiste: { fuego: 100, frio: -40 }, peso: 3,
    habilidades: [purga, derrame, escupitajo, golpe('Chapa ardiente', [dano(0.9, 'fuego')])],
    fases: [{ hasta: 0.45, nombre: 'Sobrepresión', alEntrar: [{ t: 'superficie', s: 'fuego', turnos: 4, radio: 2, en: 'yo' }, { t: 'invoca', id: 'aceitera_viva', n: 1 }], habilidades: [sobrepresion, purga, derrame, escupitajo, golpe('Chapa ardiente', [dano(1, 'fuego')])] }],
    aspecto: { cuerpo: 'caldera', tono: '#d86038', tono2: '#ffe080', detalle: ['corona', 'remaches'], escala: 1.7 },
  },
  {
    id: 'regulador', nombre: 'El Regulador', titulo: 'Todo a su par exacto', bioma: 'maquinas',
    sabor: 'Rueda de pared a pared. Las columnas lo paran; el vapor también le quema.',
    vida: 126, dano: 10, armadura: 2, conducta: 'cuerpo', rasgos: ['pesado'], resiste: { rayo: 50, fuego: -20 }, peso: 3,
    habilidades: [ajuste, rodada, dientes, golpe('Engranar', [dano(0.9)])],
    fases: [{ hasta: 0.5, nombre: 'Fuera de tolerancia', alEntrar: [{ t: 'invoca', id: 'rueda_suelta', n: 2 }], habilidades: [campoRayo, rodada, dientes, golpe('Engranar', [dano(1)])] }],
    aspecto: { cuerpo: 'engranaje', tono: '#e0b050', tono2: '#80e0ff', detalle: ['corona', 'brillo'], escala: 1.7 },
  },
  {
    id: 'madreperla', nombre: 'Madreperla', titulo: 'Lo que guarda no es tuyo', bioma: 'coral',
    sabor: 'Clavada en el suelo, dispara perlas en línea y siembra esporas. Entra entre una y otra.',
    vida: 108, dano: 5.5, armadura: 1, conducta: 'estatico', rasgos: ['pesado'], resiste: { veneno: 100 }, peso: 3,
    habilidades: [cerrarse, cepo, perla, esporas],
    fases: [{ hasta: 0.5, nombre: 'Abierta de par en par', alEntrar: [{ t: 'estado', e: 'fragil', turnos: 8, a: 'yo' }, { t: 'invoca', id: 'pez_espora', n: 1 }], habilidades: [{ ...cepo, radio: 2, alcance: 2, carga: 2, efectos: [dano(2.1)] }, { ...perla, recarga: 1 }, invocar('cria', 'Soltar crías', 'erizo_suelto', 1, 13), { ...esporas, radio: 2 }] }],
    aspecto: { cuerpo: 'almeja', tono: '#f0a8d0', tono2: '#f8fff0', detalle: ['corona', 'brillo'], escala: 1.7 },
  },
  {
    id: 'rey_cangrejo', nombre: 'Rey de los Cimientos', titulo: 'Lleva el arrecife a cuestas', bioma: 'coral',
    sabor: 'Quieto es una muralla. Oblígalo a caminar y golpea cuando se mueva.',
    vida: 108, dano: 6.5, armadura: 1, conducta: 'cuerpo', rasgos: ['acorazado', 'pesado'], resiste: { rayo: -25 }, peso: 3,
    habilidades: [salto, pinza, burbujas, golpe('Tenaza', [dano(0.9)])],
    fases: [{ hasta: 0.5, nombre: 'Muda de concha', alEntrar: [{ t: 'escudo', n: 20 }, { t: 'invoca', id: 'cangrejo_ermitano', n: 1 }], habilidades: [{ ...salto, recarga: 4 }, pinza, { ...burbujas, recarga: 4 }, golpe('Tenaza', [dano(1), { t: 'estado', e: 'sangrado', turnos: 3, pot: 2 }])] }],
    aspecto: { cuerpo: 'cangrejo', tono: '#ff7858', tono2: '#ffe8a0', detalle: ['corona', 'percebes'], escala: 1.7 },
  },
  {
    id: 'luz_falsa', nombre: 'La Luz Falsa', titulo: 'Hubo otro faro aquí abajo', bioma: 'fosa',
    sabor: 'Apaga tus fanales y se alimenta a oscuras. Mantén tu llama o serás su cena.',
    vida: 182, dano: 10, conducta: 'cuerpo', rasgos: ['comeLuz', 'buscaLuz'], resiste: { sombra: 50 }, peso: 3,
    habilidades: [reclamo, engullir, sorber, golpe('Mordisco', [dano(0.9)])],
    fases: [{ hasta: 0.45, nombre: 'Hambre', alEntrar: [{ t: 'invoca', id: 'pez_vibora', n: 2 }], habilidades: [engullir, { ...sorber, recarga: 3 }, reclamo, golpe('Mordisco voraz', [{ t: 'dano', esc: 1, robo: 40 }])] }],
    aspecto: { cuerpo: 'rape', tono: '#8090c8', tono2: '#e0ffa0', detalle: ['corona', 'farol'], escala: 1.8 },
  },
  {
    id: 'el_que_escucha', nombre: 'El que Escucha', titulo: 'Ya estaba aquí antes del mar', bioma: 'fosa',
    sabor: 'No entra por su pie en la luz plena, pero desde la sombra también alcanza, y si la luz le cae encima no huye.',
    vida: 128, dano: 8, conducta: 'cuerpo', rasgos: ['temeLuz', 'vuela'], resiste: { sombra: 80, luz: -40, fisico: 10 }, peso: 3,
    habilidades: [silencio, zarpa, preguntar, golpe('Abrazo', [dano(1, 'sombra')])],
    fases: [
      { hasta: 0.6, nombre: 'Ha oído tu nombre', alEntrar: [{ t: 'invoca', id: 'sombra_menuda', n: 2 }], habilidades: [silencio, zarpa, invocar('ecos', 'Ecos', 'sombra_menuda', 1, 13), preguntar, golpe('Abrazo', [dano(1, 'sombra')])] },
      { hasta: 0.25, nombre: 'Responde', alEntrar: [{ t: 'estado', e: 'furia', turnos: 8, pot: 2, a: 'yo' }], habilidades: [{ ...silencio, recarga: 3 }, zarpa, preguntar, golpe('Abrazo', [dano(1, 'sombra')])] },
    ],
    aspecto: { cuerpo: 'sombra', tono: '#7060c0', tono2: '#70ffe8', detalle: ['corona', 'muchosojos'], escala: 1.8 },
  },
];

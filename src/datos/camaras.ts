import type { Bioma } from '../nucleo/tipos.ts';

export type TipoCamara = 'tesoro' | 'polvorin' | 'cisterna' | 'nido' | 'relicario' | 'salinas' | 'velas';
/**
 * Salas de 5×5 con un problema propio. Leyenda del plano:
 * `#` muro · `.` suelo · `+` entrada · `C` cofre · `X` cofre abisal · `V` santuario
 * `w` agua · `~` agua profunda · `a` aceite · `t` tinta · `s` sal · `r` resplandor
 * `o` frasco de aceite en el suelo · `p` perlas · `P` perlas bajo agua profunda
 * `G` guardián de élite dormido · `g` enemigo menor dormido.
 */
export interface DefCamara {
  id: TipoCamara;
  nombre: string;
  texto: string;
  plano: readonly [string, string, string, string, string];
  biomas?: readonly Bioma[];
}
export const CAMARAS: readonly DefCamara[] = [
  { id: 'tesoro', nombre: 'Cámara del tesoro', texto: 'Dos cofres y alguien grande dormido entre ellos.', plano: ['#####', '#C.C#', '#.G.#', '#...#', '##+##'] },
  { id: 'polvorin', nombre: 'Polvorín', texto: 'El suelo está empapado de aceite. Una chispa y arde todo, tú incluido.', plano: ['#####', '#oCo#', '#aaa#', '#aga#', '##+##'] },
  { id: 'cisterna', nombre: 'Cisterna', texto: 'Hay perlas en lo hondo. Bajar a por ellas cuesta vida y luz.', plano: ['#####', '#PCP#', '#~w~#', '#PwP#', '##+##'], biomas: ['viviendas', 'maquinas', 'coral', 'fosa'] },
  { id: 'nido', nombre: 'Nido', texto: 'Duermen apiñados. Si despierta uno, despiertan todos.', plano: ['#####', '#gCg#', '#.g.#', '#o.o#', '##+##'] },
  { id: 'relicario', nombre: 'Relicario a oscuras', texto: 'La tinta no deja pasar la luz. Lo que guarda no es de este lado.', plano: ['#####', '#tXt#', '#ttt#', '#tGt#', '##+##'] },
  { id: 'salinas', nombre: 'Salina', texto: 'Nada de lo que vive aquí pisa la sal. Tú sí puedes, y hay perlas al fondo.', plano: ['#####', '#pCp#', '#sss#', '#sss#', '##+##'] },
  { id: 'velas', nombre: 'Capilla de velas', texto: 'Alguien las sigue encendiendo. Aquí se respira.', plano: ['#####', '#rVr#', '#r.r#', '#o.r#', '##+##'] },
];
export const camara = (id: TipoCamara): DefCamara => CAMARAS.find((c) => c.id === id)!;

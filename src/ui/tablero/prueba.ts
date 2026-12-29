// Banco visual del tablero: monta escenas concretas. No entra en el build.
import { ENEMIGOS, JEFES, OBJETOS } from '../../datos/catalogo.ts';
import { Juego } from '../../nucleo/motor.ts';
import { rombo } from '../../nucleo/rejilla.ts';
import type { Accion, Clase, NombreSuperficie } from '../../nucleo/tipos.ts';
import { AJUSTES_BASE, type Ajustes } from '../ajustes.ts';
import { Lienzo, type CapaPunteria } from '../lienzo.ts';

const ajustes: Ajustes = { ...AJUSTES_BASE };
const lienzo = new Lienzo(document.querySelector('canvas')!, ajustes);
let j = Juego.nueva(1, 'farero');

export interface Escena {
  piso: number;
  semilla?: number;
  clase?: Clase;
  farol?: 0 | 1 | 2;
  explora?: boolean;
  /** Pone cerca enemigos en todos los estados de ánimo, objetos y superficies. */
  poblada?: boolean;
  superficies?: boolean;
  hallazgos?: boolean;
  marea?: boolean;
  turnos?: number;
  /** Coloca a este jefe a dos casillas y marca con él una zona de `radio`. */
  jefe?: string;
  /** Casilla del jugador respecto al jefe. */
  junto?: [number, number];
  en?: number;
  ajustes?: Partial<Ajustes>;
}

const banco = {
  monta(e: Escena): void {
    Object.assign(ajustes, AJUSTES_BASE, e.ajustes);
    j = Juego.nueva(e.semilla ?? 5, e.clase ?? 'farero', 0.1);
    while (j.nivel.piso < e.piso) {
      j.g.pendientes = [];
      j.g.seres = j.g.seres.filter((s) => s.bando === 'aliado');
      j.jug.p = j.nivel.salida;
      j.actua({ t: 'bajar' });
    }
    j.g.pendientes = [];
    const n = j.nivel;
    j.jug.farol = e.farol ?? 2;
    j.jug.luz = 90;
    if (n.esJefe) j.jug.p = 14 * 21 + 10;
    const cerca = rombo(j.jug.p, 5).filter((p) => j.libre(p));
    if (e.poblada) {
      const l = ENEMIGOS.filter((x) => x.bioma === n.bioma);
      for (let i = 0; i < 6; i++) {
        const s = j.invoca(l[(i * 5) % l.length]!.id, cerca[(i * 7 + 3) % cerca.length]!, 'enemigo', -1);
        if (!s) continue;
        s.alerta = i === 4 ? 0 : i === 5 ? 1 : 2;
        s.elite = i === 1;
        if (i === 0) j.pon(s, 'quemado', 5, 1);
        if (i === 0) j.pon(s, 'marcado', 5, 20);
        if (i === 2) j.pon(s, 'veneno', 5, 1);
        if (i === 2) j.pon(s, 'raices', 5, 1);
        s.vida = Math.ceil(s.vidaMax * (0.4 + i * 0.12));
      }
      const libres = rombo(j.jug.p, 4).filter((p) => j.libre(p));
      (['comun', 'raro', 'epico'] as const).forEach((r, i) => n.suelo.push({ p: libres[(i * 5 + 1) % libres.length]!, tipo: 'objeto', id: OBJETOS.find((o) => o.rareza === r)!.id }));
      const f = n.rasgos.find((r) => r.tipo === 'fanal');
      if (f) f.usado = true;
    }
    if (e.hallazgos) {
      const l = rombo(j.jug.p, 3).filter((p) => j.libre(p));
      n.rasgos.push({ tipo: 'cofre', p: l[2]!, usado: false }, { tipo: 'cofre', p: l[5]!, usado: false, abisal: true }, { tipo: 'cofre', p: l[8]!, usado: true, abisal: true });
      n.suelo.push({ p: l[3]!, tipo: 'pagina', n: 12 }, { p: l[6]!, tipo: 'perlas', n: 5 }, { p: l[9]!, tipo: 'aceite', n: 5 });
    }
    if (e.superficies) (['fuego', 'aceite', 'resplandor', 'tinta', 'esporas', 'sal'] as NombreSuperficie[]).forEach((s, i) => j.superficie(s, cerca.slice(i * 5, i * 5 + 4), 40));
    if (e.marea) {
      n.turnosAqui = n.marea - 1;
      for (let i = 0; i < 12; i++) banco.actua({ t: 'esperar' });
    }
    for (let i = 0; i < (e.turnos ?? 1); i++) j.actua({ t: 'esperar' });
    if (e.jefe) {
      j.g.seres = [];
      const p = 9 * 21 + 10;
      const s = j.invoca(e.jefe, p, 'enemigo', -1)!;
      s.alerta = 2;
      const [dx, dy] = e.junto ?? [0, 2];
      j.jug.p = p + dx + dy * 21;
      const h = j.habsDe(s).findIndex((x) => x.modo === 'fijado' && (x.uso ?? 'atacar') === 'atacar');
      if (h >= 0) s.intencion = { ...s.intencion, tipo: 'habilidad', hab: h, en: e.en ?? 1, casillas: rombo(p + 21 * 2 + 1, 2) };
    }
    if (e.explora) n.explorado.fill(1);
    j.refresca();
    lienzo.muestra(j);
  },
  actua(a: Accion): void {
    j.jug.vida = j.vidaMax();
    j.actua(a);
  },
  /** Actúa y anima; devuelve cuánto tardó. */
  async anima(a: Accion): Promise<number> {
    const t = performance.now();
    await lienzo.anima(j.actua(a), j);
    return performance.now() - t;
  },
  apunta(tipo: 'ser' | 'area' | 'camino'): void {
    const h = tipo === 'ser' ? { forma: 'ser' as const, alcance: 5 } : { forma: 'area' as const, alcance: 5, radio: 1 };
    const validas = j.apuntables(h);
    const cursor = validas[Math.floor(validas.length * 0.3)] ?? j.jug.p;
    const capa: CapaPunteria = tipo === 'camino' ? { validas: [], zona: [], cursor: j.jug.p - 45, camino: [j.jug.p - 1, j.jug.p - 2, j.jug.p - 3, j.jug.p - 24, j.jug.p - 45] } : { validas, zona: j.casillas(h, cursor), cursor, dano: new Map([[cursor, 12]]) };
    lienzo.muestra(j, capa);
  },
  reiniciaCoste(): void {
    lienzo.reiniciaCoste();
  },
  get coste(): number {
    return lienzo.coste;
  },
  get jefes(): number {
    return JEFES.length;
  },
  get juego(): Juego {
    return j;
  },
};
export type Banco = typeof banco;
(window as unknown as { banco: Banco }).banco = banco;

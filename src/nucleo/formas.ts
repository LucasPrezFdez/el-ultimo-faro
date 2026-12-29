import { dentro, dirDominante, enP, esSolido, hayLinea, paso, rombo, xDe, yDe } from './rejilla.ts';
import { LADO, type Forma, type Nivel } from './tipos.ts';

/** Casillas a las que afecta una forma lanzada desde `o` hacia `a`. */
export function casillasForma(n: Nivel, forma: Forma, alcance: number, radio: number, o: number, a: number): number[] {
  switch (forma) {
    case 'yo':
      return [o];
    case 'ser':
    case 'casilla':
      return [a];
    case 'linea': {
      const d = dirDominante(o, a);
      const res: number[] = [];
      for (let p = paso(o, d), k = 0; p >= 0 && k < alcance && !esSolido(n.terreno[p]!); p = paso(p, d), k++) res.push(p);
      return res;
    }
    case 'cono': {
      const d = dirDominante(o, a);
      const [dx, dy] = d === 1 ? [1, 0] : d === -1 ? [-1, 0] : d === LADO ? [0, 1] : [0, -1];
      const res: number[] = [];
      for (let k = 1; k <= alcance; k++) {
        for (let l = -(k - 1); l <= k - 1; l++) {
          const x = xDe(o) + dx * k + (dx ? 0 : l);
          const y = yDe(o) + dy * k + (dy ? 0 : l);
          if (!dentro(x, y)) continue;
          const p = enP(x, y);
          if (!esSolido(n.terreno[p]!) && hayLinea(n, o, p)) res.push(p);
        }
      }
      return res;
    }
    case 'area':
      // El centro va primero: es a donde salta quien se teletransporta.
      return [a, ...rombo(a, radio).filter((p) => p !== a && !esSolido(n.terreno[p]!) && hayLinea(n, a, p))];
    case 'nova':
      return rombo(o, radio).filter((p) => p !== o && !esSolido(n.terreno[p]!) && hayLinea(n, o, p));
  }
}

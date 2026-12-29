/** Generador determinista (mulberry32) con estado serializable de 32 bits. */
export class Azar {
  estado: number;

  constructor(semilla: number) {
    this.estado = semilla >>> 0;
  }

  /** Real en [0, 1). */
  real(): number {
    this.estado = (this.estado + 0x6d2b79f5) >>> 0;
    let t = this.estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Entero en [min, max], ambos incluidos. */
  entero(min: number, max: number): number {
    return min + Math.floor(this.real() * (max - min + 1));
  }

  prob(p: number): boolean {
    return this.real() < p;
  }

  elige<T>(lista: readonly T[]): T {
    if (!lista.length) throw new Error('No se puede elegir de una lista vacía');
    return lista[Math.floor(this.real() * lista.length)]!;
  }

  /** Elección con pesos; los pesos no positivos nunca salen. */
  pesado<T>(lista: readonly T[], peso: (t: T) => number): T {
    let total = 0;
    for (const t of lista) total += Math.max(0, peso(t));
    if (total <= 0) return this.elige(lista);
    let r = this.real() * total;
    let ultimo: T = lista[0]!;
    for (const t of lista) {
      const p = Math.max(0, peso(t));
      if (p <= 0) continue;
      ultimo = t;
      r -= p;
      if (r < 0) return t;
    }
    return ultimo;
  }

  baraja<T>(lista: readonly T[]): T[] {
    const a = [...lista];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(this.real() * (i + 1));
      [a[i], a[j]] = [a[j]!, a[i]!];
    }
    return a;
  }
}

/** Convierte un texto en semilla de 32 bits (FNV-1a). */
export function semillaDeTexto(texto: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

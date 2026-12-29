// Utilidades mínimas de DOM.
type Hijo = Node | string | null | undefined | false;
type Props = Record<string, unknown>;

/** El signo no se separa de su cifra al partir la línea. */
const junta = (t: string): string => t.replace(/(\d) %/g, '$1\u00a0%');

/** Crea un elemento. `on…` son eventos; `clase`, `texto` y `datos` tienen atajo. */
export function h<K extends keyof HTMLElementTagNameMap>(etiqueta: K, props: Props = {}, ...hijos: Hijo[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(etiqueta);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'clase') el.className = String(v);
    else if (k === 'texto') el.textContent = junta(String(v));
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v as EventListener);
    else if (k === 'value' && 'value' in el) (el as unknown as { value: string }).value = String(v);
    else if (k === 'checked') (el as unknown as HTMLInputElement).checked = Boolean(v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  mete(el, ...hijos);
  return el;
}
export function mete(el: Element, ...hijos: Hijo[]): void {
  for (const x of hijos) if (x !== null && x !== undefined && x !== false) el.append(typeof x === 'string' ? junta(x) : x);
}

/**
 * Sustituye el contenido solo si cambió la firma, y conserva el foco si estaba
 * en un elemento con el mismo `data-foco`.
 */
const firmas = new WeakMap<Element, string>();
export function rellena(el: HTMLElement, firma: string, hijos: () => Hijo[]): void {
  if (firmas.get(el) === firma) return;
  firmas.set(el, firma);
  const activo = document.activeElement;
  const foco = activo instanceof HTMLElement && el.contains(activo) ? activo.dataset.foco : undefined;
  el.replaceChildren();
  mete(el, ...hijos());
  if (foco) el.querySelector<HTMLElement>(`[data-foco="${foco}"]`)?.focus();
}

/** Lienzo pequeño para iconos y retratos, nítido en pantallas densas. */
export function dibujo(tam: number, pinta: (ctx: CanvasRenderingContext2D, tam: number) => void, clase = ''): HTMLCanvasElement {
  const c = h('canvas', { clase: `dibujo ${clase}`, 'aria-hidden': 'true' });
  const d = Math.min(3, Math.max(2, window.devicePixelRatio || 1));
  // Sombreros, armas y halos sobresalen: el lienzo lleva margen y se compensa en la maqueta.
  const aire = tam * 0.3;
  c.width = c.height = Math.round((tam + aire * 2) * d);
  c.style.width = c.style.height = `${(tam + aire * 2) / 16}rem`;
  c.style.margin = `${-aire / 16}rem`;
  c.style.pointerEvents = 'none';
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.scale(d, d);
    ctx.translate(aire, aire);
    pinta(ctx, tam);
  }
  return c;
}


// Ilustración: el faro invertido, con la planta actual encendida.
const NS = 'http://www.w3.org/2000/svg';
function s(t: string, a: Record<string, string | number>, ...hijos: Element[]): SVGElement {
  const e = document.createElementNS(NS, t);
  for (const [k, v] of Object.entries(a)) e.setAttribute(k, String(v));
  e.append(...hijos);
  return e;
}
/** `planta` 0..14 marca dónde estás; −1 = ninguna. `lampara` prende la del fondo, del todo o apenas. */
export function torre(planta: number, lampara?: 'plena' | 'tenue'): SVGElement {
  const encendida = lampara === 'plena';
  const tenue = lampara === 'tenue';
  const W = 420;
  const arriba = 150;
  const alto = 42;
  const ancho = (i: number) => 118 - i * 4.2;
  const cx = W / 2;
  const fondo = arriba + alto * 15;
  const parada = (o: number, c: string, a = 1) => s('stop', { offset: o, 'stop-color': c, 'stop-opacity': a });
  const svg = s(
    'svg',
    { viewBox: `0 0 ${W} 950`, class: 'torre', role: 'img', 'aria-label': 'Un faro construido del revés: la torre baja desde la superficie hacia el fondo del mar', preserveAspectRatio: 'xMidYMin meet' },
    s('defs', {},
      s('linearGradient', { id: 'tMar', x1: 0, y1: 0, x2: 0, y2: 1 }, parada(0, '#1d5560'), parada(0.35, '#0e323d'), parada(1, '#040d12')),
      s('linearGradient', { id: 'tPiedra', x1: 0, y1: 0, x2: 1, y2: 0 }, parada(0, '#0c2028'), parada(0.3, '#3d5b5e'), parada(0.55, '#5c7470'), parada(1, '#0b1c23')),
      s('linearGradient', { id: 'tHondo', x1: 0, y1: 0, x2: 0, y2: 1 }, parada(0, '#040d12', 0), parada(1, '#040d12', encendida ? 0.25 : 0.86)),
      s('radialGradient', { id: 'tHalo' }, parada(0, '#ffd27a', 0.95), parada(0.25, '#f0a63c', 0.5), parada(1, '#f0a63c', 0)),
      s('linearGradient', { id: 'tHaz', x1: 0, y1: 0, x2: 1, y2: 0 }, parada(0, '#ffd27a', 0.55), parada(1, '#ffd27a', 0)),
    ),
    s('rect', { x: -900, width: 2220, height: 1400, fill: 'url(#tMar)' }),
    s('rect', { x: -900, width: 2220, height: 92, fill: '#0a171d' }),
    s('circle', { cx: 330, cy: 40, r: 15, fill: '#d9d2bd', opacity: 0.8 }),
  );
  // Superficie
  for (const [y, o] of [[92, 0.9], [101, 0.45], [113, 0.22]] as const) {
    let d = `M-882 ${y}`;
    for (let x = -882; x < 1300; x += 42) d += ` q 10.5 -7 21 0 t 21 0`;
    svg.append(s('path', { d, fill: 'none', stroke: '#9cc7bd', 'stroke-width': 2, opacity: o }));
  }
  // Cimientos que asoman: el edificio cuelga de la roca
  svg.append(s('path', { d: `M${cx - 160} 96 L${cx - 128} 66 L${cx - 70} 74 L${cx - 20} 52 L${cx + 46} 70 L${cx + 112} 60 L${cx + 162} 96 L${cx + 124} ${arriba} L${cx - 124} ${arriba} Z`, fill: '#0b181d', stroke: '#2c4a4e', 'stroke-width': 2 }));
  for (let i = 0; i < 15; i++) {
    const y = arriba + i * alto;
    const [a, b] = [ancho(i), ancho(i + 1)];
    const jefe = i % 3 === 2;
    svg.append(s('path', { d: `M${cx - a} ${y} L${cx + a} ${y} L${cx + b} ${y + alto} L${cx - b} ${y + alto} Z`, fill: 'url(#tPiedra)' }));
    if (Math.floor(i / 3) % 2 === 0) svg.append(s('path', { d: `M${cx - a} ${y} L${cx + a} ${y} L${cx + b} ${y + alto} L${cx - b} ${y + alto} Z`, fill: '#8f3a2c', opacity: 0.4 }));
    svg.append(s('path', { d: `M${cx - a - (jefe ? 9 : 2)} ${y + alto - 3} H${cx + a + (jefe ? 9 : 2)}`, stroke: jefe ? '#b98b3e' : '#0a1a20', 'stroke-width': jefe ? 5 : 2, opacity: 0.9 }));
    const pasada = i < planta;
    const actual = i === planta;
    for (const k of [-1, 0, 1]) {
      const x = cx + k * a * 0.52;
      const luz = actual || (pasada && k === 0) || encendida;
      svg.append(s('path', { d: `M${x - 6} ${y + 30} v-12 a6 6 0 0 1 12 0 v12 Z`, fill: luz ? '#f6bf58' : '#07151b', stroke: '#0a1a20', 'stroke-width': 1.5, opacity: pasada && !actual ? 0.55 : 1 }));
    }
    if (actual) svg.append(s('circle', { cx, cy: y + 22, r: 92, fill: 'url(#tHalo)', opacity: 0.6, class: 'torre-aqui' }));
  }
  // La lámpara, abajo del todo
  svg.append(
    s('path', { d: `M${cx - 62} ${fondo} h124 l-10 14 h-104 Z`, fill: '#b98b3e' }),
    s('rect', { x: cx - 40, y: fondo + 14, width: 80, height: 50, fill: encendida ? '#ffe2a0' : tenue ? '#3a2c1c' : '#14313a', stroke: '#b98b3e', 'stroke-width': 3 }),
    s('path', { d: `M${cx - 13} ${fondo + 14} v50 M${cx + 13} ${fondo + 14} v50`, stroke: '#b98b3e', 'stroke-width': 2 }),
    s('path', { d: `M${cx - 46} ${fondo + 64} h92 l-46 34 Z`, fill: '#8a6529' }),
    s('rect', { x: -900, y: arriba, width: 2220, height: 1400 - arriba, fill: 'url(#tHondo)' }),
  );
  if (tenue) {
    // Una llama, la escalera que sube desde debajo y, muy al fondo, la otra luz.
    let d = `M${cx - 78} ${fondo + 170}`;
    for (let i = 0; i < 6; i++) d += ' v-11 h26';
    svg.append(
      s('circle', { cx, cy: fondo + 42, r: 96, fill: 'url(#tHalo)', opacity: 0.55, class: 'torre-aqui' }),
      s('path', { d: `M${cx} ${fondo + 22} q13 17 0 32 q-13 -15 0 -32 Z`, fill: '#ffd27a' }),
      s('path', { d, fill: 'none', stroke: '#c79a55', 'stroke-width': 3, opacity: 0.75 }),
      s('circle', { cx: cx - 118, cy: fondo + 158, r: 30, fill: 'url(#tHalo)', opacity: 0.5 }),
      s('circle', { cx: cx - 118, cy: fondo + 158, r: 2.5, fill: '#fff3d2' }),
    );
  }
  if (encendida) {
    svg.append(
      s('path', { d: `M${cx - 24} ${fondo + 70} L${cx - 330} ${fondo + 620} H${cx + 330} L${cx + 24} ${fondo + 70} Z`, fill: '#ffd27a', opacity: 0.2 }),
      s('path', { d: `M${cx + 30} ${fondo + 38} L900 ${fondo - 190} V${fondo + 300} Z`, fill: 'url(#tHaz)' }),
      s('path', { d: `M${cx - 30} ${fondo + 38} L-480 ${fondo - 190} V${fondo + 300} Z`, fill: '#ffd27a', opacity: 0.16 }),
      s('circle', { cx, cy: fondo + 38, r: 170, fill: 'url(#tHalo)' }),
    );
  }
  for (let i = 0; i < 16; i++) svg.append(s('circle', { cx: ((i * 173) % 900) - 240, cy: 160 + ((i * 211) % 760), r: 1.5 + (i % 4), fill: 'none', stroke: '#8fc0b8', opacity: 0.28, class: 'burbuja' }));
  return svg;
}

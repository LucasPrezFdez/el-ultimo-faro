import { describe, expect, it } from 'vitest';
import { CAMARAS } from '../src/datos/camaras.ts';
import { CLASES, defSer, OBJETOS } from '../src/datos/catalogo.ts';
import { Azar } from '../src/nucleo/azar.ts';
import { Juego, MAX_CONSUMIBLES } from '../src/nucleo/motor.ts';
import { planifica, turnoSer } from '../src/nucleo/ia.ts';
import { distancia, enP, rombo } from '../src/nucleo/rejilla.ts';
import { T } from '../src/nucleo/tipos.ts';
import { valida } from '../src/ui/guardado.ts';
import { accionAlAzar, C, pon, sala } from './ayudas.ts';

const at = (x: number, y: number) => enP(10 + x, 10 + y);
const hab = (j: Juego, id: string, nivel = 1) => {
  j.jug.habilidades = [{ id, nivel, recarga: 0 }];
  j.refresca();
};
const recarga = (j: Juego) => new Juego(JSON.parse(JSON.stringify(j.g)));
const quieto = { vida: 200, quieto: true };
const MUDO = 'vigia_hueco';

describe('fallos de la tercera revisión', () => {
  it('T251: la bolsa no pasa de seis aunque se llene con la elección abierta', () => {
    const j = sala();
    j.jug.consumibles = Array(MAX_CONSUMIBLES - 1).fill('vendas');
    j.nivel.rasgos.push({ tipo: 'cofre', p: at(0, -1), usado: false });
    j.eligeObjeto = () => 'cuchillo_lanzar';
    j.actua({ t: 'mover', a: at(0, -1) });
    j.jug.consumibles.push('caparazon');
    j.actua({ t: 'elegir', i: 0 });
    expect(j.jug.consumibles).toHaveLength(MAX_CONSUMIBLES);
    expect(j.eleccion!.titulo).toContain('¿qué dejas?');
    j.actua({ t: 'elegir', i: 0 });
    expect(j.jug.consumibles).toHaveLength(MAX_CONSUMIBLES);
    expect(j.jug.consumibles).toContain('cuchillo_lanzar');
    expect(valida(JSON.parse(JSON.stringify(j.g)))).toHaveProperty('partida');
  });
  it.each([[2, 2], [3, 1], [4, 0], [1, 2]])('T252: Embate acaba junto al objetivo en (%i, %i)', (x, y) => {
    const j = sala('buzo');
    const s = pon(j, MUDO, at(x, y), quieto);
    const de = s.p;
    j.actua({ t: 'habilidad', i: 0, a: de });
    expect(distancia(j.jug.p, de)).toBe(1);
  });
  it.each([[2, 1], [1, 1], [2, 2], [4, 0]])('T253: Garfio trae al objetivo desde (%i, %i)', (x, y) => {
    const j = sala('arponera');
    const s = pon(j, MUDO, at(x, y), quieto);
    j.actua({ t: 'habilidad', i: 0, a: s.p });
    expect(distancia(j.jug.p, s.p)).toBe(1);
  });
  it('T254: el cofre abisal da abisales también con luz', () => {
    let abisales = 0;
    for (let k = 1; k <= 120; k++) {
      const j = sala('farero', k);
      j.nivel.rasgos.push({ tipo: 'cofre', p: at(1, 0), usado: false, abisal: true });
      j.actua({ t: 'mover', a: at(1, 0) });
      abisales += j.eleccion!.opciones.filter((o) => OBJETOS.find((x) => x.id === o.ref?.id)?.rareza === 'abisal').length;
    }
    expect(abisales).toBeGreaterThan(10);
  });
  it('T255: una zona grande alcanza a su víctima aunque haya tinta', () => {
    const j = sala();
    const e = pon(j, 'gran_fresnel', at(4, 3), { fase: 1, recargas: [9, 9, 0, 9], alerta: 2 });
    j.superficie('tinta', rombo(C, 1), 9);
    planifica(j, e);
    expect(e.intencion.tipo).toBe('habilidad');
    expect(e.intencion.casillas).toContain(C);
  });
  it('T256: recargar tras un salto gratis no cambia el daño del suelo', () => {
    const j = sala();
    hab(j, 'com_esquive');
    j.nivel.terreno[at(2, 0)] = T.coral;
    j.actua({ t: 'habilidad', i: 0, a: at(2, 0) });
    expect(j.jug.p).toBe(at(2, 0));
    const k = recarga(j);
    j.actua({ t: 'esperar' });
    k.actua({ t: 'esperar' });
    expect(k.jug.vida).toBe(j.jug.vida);
  });
  it('T257: la vida máxima ganada se suma igual en viva y recargada', () => {
    const j = sala();
    j.jug.vida = 20;
    j.g.pendientes.push({ tipo: 'altar', titulo: '', texto: '', opciones: [{ texto: '', detalle: '', accion: { t: 'pacto', id: 'pacto_ahogado' }, disponible: true }] });
    const k = recarga(j);
    const antes = j.vidaMax();
    j.actua({ t: 'elegir', i: 0 });
    k.actua({ t: 'elegir', i: 0 });
    expect(j.vidaMax()).toBeGreaterThan(antes);
    expect(j.jug.vida).toBe(20 + j.vidaMax() - antes);
    expect(k.jug.vida).toBe(j.jug.vida);
  });
  it('T258: el aliado que caduca ardiendo se lleva su luz', () => {
    const j = sala('medium');
    j.jug.farol = 0;
    const a = pon(j, 'ahogado', at(2, 0), { bando: 'aliado', turnos: 1, vida: 50 });
    a.estados.push({ e: 'quemado', turnos: 9, pot: 1 });
    j.refresca();
    expect(j.vision().luz[at(3, 0)]).toBeTruthy();
    turnoSer(j, a);
    expect(j.vision().luz[at(3, 0)]).toBeFalsy();
  });
  it('T259: aprender Vínculo refuerza al aliado presente', () => {
    const j = Juego.nueva(3, 'medium');
    const s = j.g.seres.find((x) => x.bando === 'aliado')!;
    const { vidaMax, ataque } = s;
    j.g.pendientes = [{ tipo: 'talento', titulo: '', texto: '', opciones: [{ texto: '', detalle: '', accion: { t: 'aprender', id: 'med_vinculo' }, disponible: true }] }];
    j.actua({ t: 'elegir', i: 0 });
    expect(s.vidaMax).toBeGreaterThan(vidaMax);
    expect(s.ataque).toBeGreaterThan(ataque);
  });
  it('T260: la tienda retira lo que ya tienes y los cofres no repiten lo que vende', () => {
    const j = sala();
    j.jug.perlas = 200;
    j.nivel.rasgos.push({ tipo: 'mercader', p: at(1, 0), usado: false, venta: [{ objeto: 'reloj_ahogado', precio: 44 }, { objeto: 'vendas', precio: 9 }] });
    j.equipa('reloj_ahogado');
    j.actua({ t: 'mover', a: at(1, 0) });
    expect(j.eleccion!.opciones.map((o) => o.ref?.id)).toEqual(['vendas', undefined, undefined]);
    j.actua({ t: 'elegir', i: 2 });
    const r = OBJETOS.find((o) => o.hueco === 'reliquia' && o.rareza === 'comun')!.id;
    j.nivel.rasgos[0]!.venta!.push({ objeto: r, precio: 5 });
    for (let k = 0; k < 300; k++) expect(j.eligeObjeto('reliquia', false)).not.toBe(r);
  });
  it('T261: la Salina no promete un daño que no hace', () => {
    expect(CAMARAS.find((c) => c.id === 'salinas')!.texto).not.toMatch(/escuece/);
    const j = sala();
    j.superficie('sal', [at(1, 0)], 99);
    j.actua({ t: 'mover', a: at(1, 0) });
    expect(j.jug.vida).toBe(j.vidaMax());
  });
  it('T262: no se golpea a quien cayó en la explosión del mismo golpe', () => {
    const j = sala();
    j.equipa('remo_partido');
    const bichos = [pon(j, 'esquirla_inquieta', at(1, 0), { vida: 1 }), pon(j, 'esquirla_inquieta', at(2, 0), { vida: 1 })];
    const s = j.actua({ t: 'golpear', a: at(1, 0) });
    for (const b of bichos) {
      expect(b.vida).toBe(0);
      expect(s.filter((x) => x.t === 'dano' && x.id === b.id)).toHaveLength(1);
    }
  });
  it('T263: esquivar el Reclamo evita también el arrastre', () => {
    const j = sala();
    j.stat = (x) => (x === 'esquiva' ? 60 : 0);
    j.azar.prob = () => true;
    const luz = pon(j, 'luz_falsa', at(6, 0), { vida: 300 });
    const h = defSer('luz_falsa').habilidades.find((x) => x.id === 'reclamo')!;
    j.aplica(h.efectos, { autor: luz.id, origen: luz.p, casillas: [C], fuente: 'enemigo' });
    expect(j.jug.p).toBe(C);
  });
  it.each(['com_lanzar', 'arp_garfio'])('T264: la Aguja imantada marca con %s', (id) => {
    const j = sala();
    j.equipa('aguja_imantada');
    hab(j, id);
    const s = pon(j, MUDO, at(3, 0), quieto);
    j.actua({ t: 'habilidad', i: 0, a: s.p });
    expect(j.tiene(s, 'marcado')).toBe(true);
  });
  it('T265: «a la vista» alcanza a todo lo que se ve', () => {
    const j = sala();
    const s = pon(j, MUDO, at(4, 5), quieto);
    expect(j.ve(s)).toBeGreaterThan(0);
    j.jug.consumibles = ['trueno_enlatado'];
    j.actua({ t: 'consumir', i: 0, a: C });
    expect(s.vida).toBeLessThan(200);
  });
  it('T266: la Tinta de la fosa hiere aunque deje el farol sin luz', () => {
    const j = sala();
    const s = pon(j, MUDO, at(4, 0), quieto);
    j.jug.luz = 15;
    j.jug.consumibles = ['tinta_fosa'];
    j.actua({ t: 'consumir', i: 0, a: C });
    expect(s.vida).toBeLessThan(200);
  });
  it('T267: rodar cuenta como moverse', () => {
    const j = sala();
    hab(j, 'com_esquive');
    j.actua({ t: 'habilidad', i: 0, a: at(2, 0) });
    expect(j.jug.movido).toBe(true);
    expect(j.cumple('acabaDeMoverse')).toBe(true);
  });
  it('T268: al cambiar de fase, un jefe no repite su último ataque', () => {
    const j = sala();
    const s = pon(j, 'ama_llaves', at(3, 0), { vida: 50, vidaMax: 152, alerta: 2, ultima: 'cadena' });
    s.fase = 1;
    s.recargas = [0, 0, 0, 0, 0];
    planifica(j, s);
    const d = defSer('ama_llaves') as unknown as { fases: { habilidades: { id: string }[] }[] };
    expect(d.fases[0]!.habilidades[s.intencion.hab]!.id).not.toBe('cadena');
  });
  it('T269 y T272: volver da el mismo menú, y lo dejado cae en su sitio y se ofrece otra vez', () => {
    const j = sala();
    j.jug.consumibles = Array(MAX_CONSUMIBLES).fill('vendas');
    j.sueltaObjeto(at(1, 0), 'caparazon');
    j.actua({ t: 'mover', a: at(1, 0) });
    const menu = JSON.stringify(j.eleccion);
    j.actua({ t: 'elegir', i: 0 });
    j.actua({ t: 'elegir', i: MAX_CONSUMIBLES });
    expect(JSON.stringify(j.eleccion)).toBe(menu);
    j.jug.p = at(-2, 0); // como si lo hubieran empujado
    j.actua({ t: 'elegir', i: 2 });
    expect(j.nivel.suelo).toEqual([{ p: at(1, 0), tipo: 'objeto', id: 'caparazon' }]);
    j.jug.p = C;
    j.actua({ t: 'mover', a: at(1, 0) });
    expect(j.eleccion!.opciones.map((o) => o.accion)).toEqual(JSON.parse(menu).opciones.map((o: { accion: unknown }) => o.accion));
  });
  it('T270: hablar con el buhonero no borra que te has movido', () => {
    const j = sala();
    j.nivel.rasgos.push({ tipo: 'mercader', p: at(2, 0), usado: false });
    j.actua({ t: 'mover', a: at(1, 0) });
    j.actua({ t: 'mover', a: at(2, 0) });
    j.actua({ t: 'elegir', i: j.eleccion!.opciones.length - 1 });
    expect(j.jug.movido).toBe(true);
  });
  it('T271: al cambiar de sitio con un enemigo se recoge lo que había', () => {
    const j = sala();
    const s = pon(j, MUDO, at(2, 0), quieto);
    j.nivel.suelo.push({ p: s.p, tipo: 'perlas', n: 5 });
    const antes = j.jug.perlas;
    j.aplica([{ t: 'intercambia' }], { autor: -1, origen: C, casillas: [s.p], fuente: 'habilidad' });
    expect(j.jug.p).toBe(at(2, 0));
    expect(j.jug.perlas).toBeGreaterThan(antes);
  });
  it('T273: Llamada no cobra si ya te acompañan cuatro', () => {
    const j = sala('medium');
    hab(j, 'med_llamada');
    for (let k = 0; k < 4; k++) pon(j, 'ahogado', at(-4 + k, 4), { bando: 'aliado' });
    const luz = j.jug.luz;
    expect(j.impedimento(0)).toMatch(/cuatro/);
    expect(j.actua({ t: 'habilidad', i: 0, a: at(1, 0) }).some((x) => x.t === 'invalida')).toBe(true);
    expect(j.jug.luz).toBe(luz);
  });
  it('T274: el botín de quien cae a una sima queda al borde', () => {
    let sueltos = 0;
    for (let k = 1; k <= 60; k++) {
      const j = sala('farero', k);
      j.nivel.terreno[at(3, 0)] = T.sima;
      const s = pon(j, MUDO, at(3, 0), { vida: 1 });
      s.elite = true;
      j.hiere(s, 99, 'fisico', -1);
      for (const x of j.nivel.suelo) {
        sueltos++;
        expect(j.nivel.terreno[x.p]).not.toBe(T.sima);
      }
    }
    expect(sueltos).toBeGreaterThan(5);
  });
});

it('jugar y jugar tras recargar dan siempre lo mismo', () => {
  for (let s = 1; s <= 24; s++) {
    const j = Juego.nueva(s * 31, CLASES[s % 6]!.id);
    const a = new Azar(s);
    for (let k = 0; k < 120 && j.g.estado === 'jugando'; k++) {
      if (k % 9 === 0) j.jug.vida = j.vidaMax();
      const x = accionAlAzar(j, a);
      const c = recarga(j);
      j.actua(x);
      c.actua(x);
      expect(JSON.stringify(c.g), `semilla ${s}, acción ${k}: ${JSON.stringify(x)}`).toBe(JSON.stringify(j.g));
    }
  }
});

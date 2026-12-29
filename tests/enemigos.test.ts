import { describe, expect, it } from 'vitest';
import { ALIADOS, defSer, ENEMIGOS, JEFES } from '../src/datos/catalogo.ts';
import { Azar } from '../src/nucleo/azar.ts';
import { faseDe } from '../src/nucleo/ia.ts';
import { BIOMAS } from '../src/nucleo/mapa.ts';
import { Juego } from '../src/nucleo/motor.ts';
import { distancia, rombo } from '../src/nucleo/rejilla.ts';
import { CASILLAS, T, type Conducta, type DefEnemigo, type DefJefe, type HabEnemigo, type RasgoEnemigo, type Ser } from '../src/nucleo/tipos.ts';

const TODOS: DefEnemigo[] = [...ENEMIGOS, ...JEFES];
const habsDe = (d: DefEnemigo): HabEnemigo[] => [...d.habilidades, ...((d as DefJefe).fases?.flatMap((f) => f.habilidades) ?? [])];
const CENTRO = 10 * 21 + 10;

/** Sala vacía con la persona invulnerable. */
function sala(semilla = 1): Juego {
  const j = Juego.nueva(semilla, 'farero');
  const n = j.nivel;
  for (let p = 0; p < CASILLAS; p++) if (n.terreno[p] !== T.vacio && n.terreno[p] !== T.muro) n.terreno[p] = T.suelo;
  for (const p of rombo(CENTRO, 8)) n.terreno[p] = T.suelo;
  n.rasgos = [];
  n.suelo = [];
  n.marea = 1e9;
  j.g.seres = [];
  j.g.ayuda = 0;
  j.jug.p = CENTRO + 3;
  j.refresca();
  return j;
}

describe('datos de enemigos', () => {
  it('60 enemigos: 12 por bioma, 4 débiles, 5 normales y 3 fuertes', () => {
    expect(ENEMIGOS).toHaveLength(60);
    for (const b of BIOMAS) for (const [peso, n] of [[1, 4], [2, 5], [3, 3]]) expect(ENEMIGOS.filter((e) => e.bioma === b && e.peso === peso), `${b} peso ${peso}`).toHaveLength(n!);
  });
  it('10 jefes: 2 por bioma, con otra fase, título y un golpe fijado grande', () => {
    expect(JEFES).toHaveLength(10);
    for (const b of BIOMAS) expect(JEFES.filter((e) => e.bioma === b)).toHaveLength(2);
    for (const j of JEFES) {
      expect(j.titulo).not.toBe('');
      expect(j.fases.length).toBeGreaterThanOrEqual(1);
      expect(habsDe(j).some((h) => h.modo === 'fijado' && h.efectos.some((e) => e.t === 'dano' && (e.esc ?? 0) >= 1.6)), j.id).toBe(true);
      // Entrar en una fase no puede herir sin aviso.
      for (const f of j.fases) expect(f.alEntrar.some((e) => e.t === 'dano')).toBe(false);
    }
  });
  it('ids, nombres y aspectos únicos, también frente a los aliados', () => {
    const l = [...TODOS, ...ALIADOS];
    expect(new Set(l.map((e) => e.id)).size).toBe(l.length);
    expect(new Set(l.map((e) => e.nombre)).size).toBe(l.length);
    expect(new Set(l.map((e) => `${e.aspecto.cuerpo}+${[...(e.aspecto.detalle ?? [])].sort().join('+')}`)).size).toBe(l.length);
    expect(new Set(l.map((e) => e.aspecto.cuerpo)).size).toBe(40);
  });
  it('valores base en los márgenes de su peso y sabor escrito', () => {
    const m = { 1: [9, 14, 3, 5], 2: [15, 24, 4, 7], 3: [26, 38, 6, 9] } as const;
    for (const e of ENEMIGOS) {
      const [v0, v1, d0, d1] = m[e.peso];
      expect(e.vida >= v0 && e.vida <= v1 && e.dano >= d0 && e.dano <= d1, e.id).toBe(true);
      expect(e.sabor.length).toBeGreaterThan(20);
    }
  });
  it('lo que pega fuerte se puede esquivar, y lo demoledor avisa dos turnos', () => {
    for (const e of TODOS) for (const h of habsDe(e)) {
      const esc = h.efectos.reduce((n, x) => n + (x.t === 'dano' ? (x.esc ?? 0) : 0), 0);
      if (h.modo === 'seguido') expect(esc, `${e.id}/${h.id}`).toBeLessThanOrEqual(1.1);
      if (esc >= 2) expect(h.carga, `${e.id}/${h.id}`).toBe(2);
      for (const x of h.efectos) if (x.t === 'invoca') {
        expect(() => defSer(x.id)).not.toThrow();
        expect(h.recarga).toBeGreaterThanOrEqual(10);
      }
    }
  });
  it('los refuerzos de jefe no explotan ni se dividen al caer con él', () => {
    for (const b of JEFES) for (const x of [...b.fases.flatMap((f) => f.alEntrar), ...habsDe(b).flatMap((h) => h.efectos)]) if (x.t === 'invoca') expect(defSer(x.id).rasgos?.some((r) => r === 'explota' || r === 'divide') ?? false, b.id).toBe(false);
  });
  it('entre todos usan cada conducta y cada rasgo', () => {
    const con: Conducta[] = ['cuerpo', 'distancia', 'emboscada', 'apoyo', 'cobarde', 'erratico', 'estatico'];
    const ras: RasgoEnemigo[] = ['vuela', 'nada', 'temeLuz', 'buscaLuz', 'comeLuz', 'rapido', 'pesado', 'espinoso', 'explota', 'divide', 'regenera', 'acorazado', 'velado'];
    for (const c of con) expect(ENEMIGOS.some((e) => e.conducta === c), c).toBe(true);
    for (const r of ras) expect(ENEMIGOS.some((e) => e.rasgos?.includes(r)), r).toBe(true);
  });
});

describe('cada habilidad enemiga se planifica, se anuncia y se ejecuta', () => {
  for (const d of TODOS) {
    it(d.id, () => {
      const fases = 'fases' in d ? (d as DefJefe).fases.length : 0;
      for (let fase = 0; fase <= fases; fase++) {
        const usadas = new Set<string>();
        const a = new Azar(fase + 9);
        let habs: HabEnemigo[] = [];
        for (let ronda = 0; ronda < 6; ronda++) {
          const j = sala(ronda + 1);
          const s = j.invoca(d.id, CENTRO, 'enemigo', -1)!;
          const amigo = j.invoca('escafandra_vacia', CENTRO + 21, 'enemigo', -1)!;
          s.fase = fase;
          habs = faseDe(s);
          s.recargas = habs.map(() => 0);
          for (let k = 0; k < 70; k++) {
            const vivo = j.ser(s.id);
            if (!vivo || j.eleccion) break;
            vivo.vida = vivo.vidaMax;
            const am = j.ser(amigo.id);
            if (am) {
              am.vida = Math.ceil(am.vidaMax / 2);
              am.estados = [];
            }
            // Se limpian los refuerzos para que no llenen la sala.
            j.g.seres = j.g.seres.filter((x) => x.id === s.id || x.id === amigo.id);
            j.jug.vida = j.vidaMax();
            j.jug.luz = 80;
            j.jug.estados = [];
            j.jug.p = a.elige(rombo(vivo.p, 6).filter((p) => p !== j.jug.p && j.nivel.terreno[p] === T.suelo && j.libre(p) && distancia(p, vivo.p) <= (k % 3 ? 2 : 6)));
            j.refresca();
            const plan = new Map(j.enemigos().map((x: Ser) => [x.id, x.intencion.tipo === 'habilidad' && x.intencion.en === 1 ? faseDe(x)[x.intencion.hab]?.id : undefined]));
            // Si te aturden hay una segunda fase sin turno tuyo: solo cuenta el primer golpe.
            const golpearon = new Set<number>();
            const antes = j.g.turno;
            const senales = j.actua({ t: 'esperar' });
            const dosFases = j.g.turno - antes > 1;
            for (const e of senales) {
              if (e.t !== 'golpe' || e.hab === undefined || !plan.has(e.de) || golpearon.has(e.de)) continue;
              golpearon.add(e.de);
              // Quien no iba a golpear en la primera fase lo hace en la segunda, con aviso nuevo.
              if (dosFases && plan.get(e.de) === undefined) continue;
              // Solo se ejecuta lo que ya estaba anunciado antes de tu turno.
              expect(e.hab).toBe(plan.get(e.de));
              if (e.de === s.id) usadas.add(e.hab);
            }
          }
          if (habs.every((h) => usadas.has(h.id))) break;
        }
        expect([...usadas].sort(), `${d.id} fase ${fase}`).toEqual([...new Set(habs.map((h) => h.id))].sort());
      }
    });
  }
});

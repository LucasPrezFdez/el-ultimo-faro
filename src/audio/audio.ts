// Fachada de sonido: contexto, volúmenes, voces y planificación de la música.
import type { Juego } from '../nucleo/motor.ts';
import type { Bioma, Suceso } from '../nucleo/tipos.ts';
import { decide } from './decision.ts';
import { corteDe, creaGrafo, GANANCIA, toca, tocaNota, type Grafo, type Voz } from './grafo.ts';
import { compas, duracionCompas, NIVEL, type Pista } from './musica.ts';
import { receta, type IdSonido } from './recetas.ts';

const MAX_VOCES = 20;
/** Margen programado por delante: aguanta el freno de los temporizadores en segundo plano. */
const ADELANTO = 2.5;
const LATIDO = 400;
const FUNDIDO = 1.6;

interface EnMarcha {
  pista: Pista;
  gan: GainNode;
  /** Envío propio a la reverberación: se funde con la pista. */
  envio: GainNode;
  compas: number;
  /** Tiempo del contexto en que empieza el próximo compás. */
  siguiente: number;
}

export class Sonido {
  private ctx: AudioContext | null = null;
  private grafo: Grafo | null = null;
  private vol = { efectos: 0.7, musica: 0.45 };
  private voces: Voz[] = [];
  private pista: EnMarcha | null = null;
  private querida: Pista | null = null;
  private luz = 1;
  private reloj: ReturnType<typeof setInterval> | null = null;
  private elites = new Set<number>();

  /** Se llama en el primer gesto de la persona. Repetirlo no hace daño. */
  desbloquea(): void {
    if (!this.ctx) {
      const Contexto = (globalThis as { AudioContext?: typeof AudioContext }).AudioContext;
      if (!Contexto) return;
      try {
        this.ctx = new Contexto();
        this.grafo = creaGrafo(this.ctx);
      } catch {
        // Sin tarjeta o con el audio bloqueado se juega en silencio.
        this.ctx = null;
        this.grafo = null;
        return;
      }
      this.aplicaVolumen();
      this.grafo.filtro.frequency.value = corteDe(this.luz);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {});
    this.actualizaMusica();
  }

  volumen(efectos: number, musica: number): void {
    const acota = (x: number) => (Number.isFinite(x) ? Math.max(0, Math.min(1, x)) : 0);
    this.vol = { efectos: acota(efectos), musica: acota(musica) };
    this.aplicaVolumen();
    this.actualizaMusica();
  }
  private aplicaVolumen(): void {
    if (!this.grafo) return;
    // Curva cuadrática: el recorrido del mando se percibe uniforme.
    this.grafo.efectos.gain.value = this.vol.efectos ** 2 * GANANCIA.efectos;
    this.grafo.musica.gain.value = this.vol.musica ** 2 * GANANCIA.musica;
  }

  /** Reproduce lo ocurrido y devuelve subtítulos de los sonidos relevantes. */
  sucesos(lista: readonly Suceso[], j: Juego): string[] {
    const d = decide(lista, j, this.elites);
    this.elites = new Set(j.g.seres.filter((s) => s.elite).map((s) => s.id));
    for (const q of d.toques) this.suena(q.id, q.en, q.vol, q.pan);
    return d.subtitulos;
  }

  interfaz(que: 'mover' | 'elegir' | 'cancelar' | 'error'): void {
    this.suena(`ui_${que}`, 0, 1, 0);
  }

  private suena(id: IdSonido, en: number, vol: number, pan: number): void {
    const { ctx, grafo } = this;
    if (!ctx || !grafo || this.vol.efectos <= 0 || ctx.state !== 'running') return;
    const r = receta(id);
    const ahora = ctx.currentTime;
    this.voces = this.voces.filter((v) => v.fin > ahora);
    if (this.voces.length >= MAX_VOCES) {
      const floja = this.voces.reduce((a, b) => (b.prioridad < a.prioridad || (b.prioridad === a.prioridad && b.fin < a.fin) ? b : a));
      if (floja.prioridad > r.prioridad) return;
      floja.corta();
      this.voces = this.voces.filter((v) => v !== floja);
    }
    // Las melodías van afinadas; el resto varía un poco para no cansar.
    const fijo = /^(ui_|objeto_|victoria|derrota|fanal|cura)/.test(id);
    this.voces.push(toca(grafo, r, ahora + 0.005 + en, { vol, pan, tono: fijo ? 1 : 0.94 + Math.random() * 0.12 }));
  }

  /** Música del bioma; null = menú. `luz` 0..1 abre o cierra el filtro. */
  ambiente(b: Bioma | null, jefe: boolean, luz: number): void {
    this.querida = jefe ? 'jefe' : (b ?? 'menu');
    this.luz = luz;
    if (this.ctx && this.grafo) this.grafo.filtro.frequency.setTargetAtTime(corteDe(luz), this.ctx.currentTime, 0.35);
    this.actualizaMusica();
  }

  /** Corta música y efectos. `ambiente` la vuelve a poner. */
  silencio(): void {
    this.querida = null;
    for (const v of this.voces) v.corta();
    this.voces = [];
    this.actualizaMusica();
  }

  private actualizaMusica(): void {
    const { ctx, grafo } = this;
    if (!ctx || !grafo) return;
    const quiere = this.vol.musica > 0 ? this.querida : null;
    if (this.pista?.pista !== quiere) {
      const t = ctx.currentTime;
      if (this.pista) {
        const { gan, envio } = this.pista;
        for (const g of [gan, envio]) {
          g.gain.cancelScheduledValues(t);
          g.gain.setTargetAtTime(0, t, FUNDIDO / 4);
        }
        // Las notas ya programadas acaban solas; aquí solo se suelta el bus.
        setTimeout(() => {
          gan.disconnect();
          envio.disconnect();
        }, FUNDIDO * 1500);
        this.pista = null;
      }
      if (quiere) {
        const gan = ctx.createGain();
        const envio = ctx.createGain();
        gan.connect(grafo.musica);
        envio.connect(grafo.reverb);
        gan.gain.setValueAtTime(0, t);
        gan.gain.linearRampToValueAtTime(NIVEL[quiere], t + FUNDIDO);
        this.pista = { pista: quiere, gan, envio, compas: 0, siguiente: t + 0.1 };
      }
    }
    // La reverberación no pasa por el bus de música, así que sigue su volumen aquí.
    if (this.pista) this.pista.envio.gain.setTargetAtTime(grafo.musica.gain.value * 0.6, ctx.currentTime, FUNDIDO / 3);
    if (this.pista && !this.reloj) this.reloj = setInterval(() => this.planifica(), LATIDO);
    else if (!this.pista && this.reloj) {
      clearInterval(this.reloj);
      this.reloj = null;
    }
    this.planifica();
  }

  private planifica(): void {
    const { ctx, grafo, pista } = this;
    if (!ctx || !grafo || !pista || ctx.state !== 'running') return;
    const ahora = ctx.currentTime;
    // Tras una suspensión larga se sigue desde ahora, sin tocar lo atrasado de golpe.
    if (pista.siguiente < ahora) pista.siguiente = ahora + 0.05;
    while (pista.siguiente < ahora + ADELANTO) {
      for (const n of compas(pista.pista, pista.compas)) tocaNota(grafo, n, pista.siguiente, pista.gan, pista.envio);
      pista.siguiente += duracionCompas(pista.pista);
      pista.compas++;
    }
  }
}

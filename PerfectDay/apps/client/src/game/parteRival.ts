/**
 * A-01 (DEC-099, propuesta): parte del turno rival, generado de los eventos de dominio. Entre el fin de la última
 * activación propia y el principio de la siguiente, resume qué hizo cada unidad rival (se movió, a quién golpeó,
 * cuánto le quitó, si fue crítico, si lo derribó, qué estados aplicó, si curó o esperó) y lo que pasó entre medias
 * (efectos de estado, ataques preparados que impactan, caídas). Solo lee eventos: las cifras son las que ya decidió
 * el núcleo (DEC-079). El recolector acumula los eventos según se MUESTRAN (reproducción sincronizada, A-02).
 */
import type { Catalog, Side } from "@perfectday/content";
import type { DomainEvent, MatchState } from "@perfectday/rules-core";

export interface GolpeParte {
  readonly objetivoId: string;
  readonly objetivo: string;
  readonly ladoObjetivo: Side | null;
  /** Arma o hechizo. */
  readonly accion: string;
  /** PV quitados (o curados, con `cura`). */
  readonly pv: number;
  readonly cura: boolean;
  readonly critico: boolean;
  /** El objetivo cayó con este golpe. */
  readonly derriba: boolean;
  /** Fue el contraataque de la unidad golpeada (la cifra es la que recibe quien atacó). */
  readonly contraataque: boolean;
  /** Impacto de un ataque preparado antes. */
  readonly preparado: boolean;
}

export interface EstadoParte {
  readonly objetivoId: string;
  readonly objetivo: string;
  readonly estado: string;
}

export interface AccionParte {
  readonly unitId: string;
  readonly nombre: string;
  readonly lado: Side;
  readonly movio: boolean;
  /** Empezó a preparar un ataque (impactará más tarde) contra ese objetivo. */
  readonly prepara: { readonly objetivo: string; readonly accion: string } | null;
  readonly golpes: readonly GolpeParte[];
  readonly estados: readonly EstadoParte[];
  /** No golpeó, no curó ni preparó nada (esperó o cerró la activación). */
  readonly espero: boolean;
}

export interface SucesoParte {
  readonly texto: string;
  readonly tipo: "estado" | "preparado" | "caida";
}

export interface ParteRival {
  /** Una entrada por activación rival, en orden. */
  readonly acciones: readonly AccionParte[];
  /** Lo que pasó fuera de las activaciones rivales (venenos, ataques preparados, caídas). */
  readonly sucesos: readonly SucesoParte[];
  /** Unidades caídas durante el turno rival (de cualquier bando). */
  readonly caidos: readonly {
    readonly id: string;
    readonly nombre: string;
    readonly lado: Side | null;
  }[];
  /** PV perdidos por los bandos propios. */
  readonly pvPerdidos: number;
}

const nombreDe = (state: MatchState, id: string) => state.units[id]?.name ?? id;
const ladoDe = (state: MatchState, id: string): Side | null => state.units[id]?.side ?? null;
const accionDe = (catalog: Catalog, id: string) =>
  catalog.weapons[id]?.name ?? catalog.spells[id]?.name ?? id;
const estadoDe = (catalog: Catalog, id: string) => catalog.states[id]?.name ?? id;

interface AccionMutable {
  unitId: string;
  nombre: string;
  lado: Side;
  movio: boolean;
  prepara: { objetivo: string; accion: string } | null;
  golpes: GolpeParte[];
  estados: EstadoParte[];
}

/**
 * Parte de los eventos de un turno rival. `state` es el estado tras ellos (para nombres y bandos: una unidad caída
 * sigue en el estado). `propios`, los bandos del jugador. null si en los eventos no actuó ninguna unidad rival.
 */
export function parteDelRival(
  events: readonly DomainEvent[],
  state: MatchState,
  catalog: Catalog,
  propios: readonly Side[],
): ParteRival | null {
  const acciones: AccionMutable[] = [];
  const sucesos: SucesoParte[] = [];
  const caidos: { id: string; nombre: string; lado: Side | null }[] = [];
  let pvPerdidos = 0;
  let actual: AccionMutable | null = null;
  /** Último golpe recibido por cada unidad, para marcarlo como el que la derriba si cae. */
  const ultimo = new Map<string, { acc: AccionMutable | null; idx: number }>();
  const esPropio = (id: string) => {
    const l = ladoDe(state, id);
    return l !== null && propios.includes(l);
  };
  const lineaAjena = (texto: string, tipo: SucesoParte["tipo"]) => sucesos.push({ texto, tipo });

  for (const e of events) {
    switch (e.type) {
      case "ActivationStarted": {
        const l = ladoDe(state, e.unitId);
        actual =
          l !== null && !propios.includes(l)
            ? {
                unitId: e.unitId,
                nombre: nombreDe(state, e.unitId),
                lado: l,
                movio: false,
                prepara: null,
                golpes: [],
                estados: [],
              }
            : null;
        if (actual) acciones.push(actual);
        break;
      }
      case "ActivationEnded":
        actual = null;
        break;
      case "UnitMoved":
        if (actual && e.unitId === actual.unitId) actual.movio = true;
        break;
      case "PreparedAttackQueued":
        if (actual && e.attackerId === actual.unitId)
          actual.prepara = {
            objetivo: nombreDe(state, e.defenderId),
            accion: accionDe(catalog, e.actionId),
          };
        break;
      case "AttackResolved":
      case "CounterAttackResolved": {
        const contra = e.type === "CounterAttackResolved";
        if (esPropio(e.defenderId)) pvPerdidos += e.damage;
        const g: GolpeParte = {
          objetivoId: e.defenderId,
          objetivo: nombreDe(state, e.defenderId),
          ladoObjetivo: ladoDe(state, e.defenderId),
          accion: accionDe(catalog, e.actionId),
          pv: e.damage,
          cura: false,
          critico: e.crit,
          derriba: false,
          contraataque: contra,
          preparado: e.prepared,
        };
        // Golpe de la unidad rival activa, o contraataque que recibe; fuera de una activación rival (un preparado
        // que impacta en la activación de otro), va a los sucesos.
        const dueño =
          actual && (e.attackerId === actual.unitId || e.defenderId === actual.unitId)
            ? actual
            : null;
        if (dueño) {
          dueño.golpes.push(g);
          ultimo.set(e.defenderId, { acc: dueño, idx: dueño.golpes.length - 1 });
        } else {
          lineaAjena(
            `${nombreDe(state, e.attackerId)} ${e.prepared ? "descarga su ataque preparado sobre" : "golpea a"} ${g.objetivo}: −${e.damage} PV${e.crit ? " (crítico)" : ""}`,
            "preparado",
          );
          ultimo.set(e.defenderId, { acc: null, idx: -1 });
        }
        break;
      }
      case "SpellEffectResolved": {
        if (e.damageDelta === 0) break;
        const cura = e.damageDelta < 0;
        const pv = Math.abs(e.damageDelta);
        if (!cura && esPropio(e.targetId)) pvPerdidos += pv;
        const g: GolpeParte = {
          objetivoId: e.targetId,
          objetivo: nombreDe(state, e.targetId),
          ladoObjetivo: ladoDe(state, e.targetId),
          accion: accionDe(catalog, e.spellId),
          pv,
          cura,
          critico: e.crit,
          derriba: false,
          contraataque: false,
          preparado: false,
        };
        if (actual && e.casterId === actual.unitId) {
          actual.golpes.push(g);
          ultimo.set(e.targetId, { acc: actual, idx: actual.golpes.length - 1 });
        }
        break;
      }
      case "StateApplied":
        if (actual)
          actual.estados.push({
            objetivoId: e.targetId,
            objetivo: nombreDe(state, e.targetId),
            estado: estadoDe(catalog, e.stateId),
          });
        break;
      case "StateTicked": {
        if (e.damageDelta === 0) break;
        if (e.damageDelta > 0 && esPropio(e.targetId)) pvPerdidos += e.damageDelta;
        const nombre = e.stateId ? estadoDe(catalog, e.stateId) : "Un estado";
        lineaAjena(
          e.damageDelta > 0
            ? `${nombre} quita ${e.damageDelta} PV a ${nombreDe(state, e.targetId)}`
            : `${nombre} cura ${-e.damageDelta} PV a ${nombreDe(state, e.targetId)}`,
          "estado",
        );
        ultimo.set(e.targetId, { acc: null, idx: -1 });
        break;
      }
      case "UnitDied": {
        caidos.push({
          id: e.unitId,
          nombre: nombreDe(state, e.unitId),
          lado: ladoDe(state, e.unitId),
        });
        const u = ultimo.get(e.unitId);
        if (u?.acc) {
          const g = u.acc.golpes[u.idx];
          if (g) u.acc.golpes[u.idx] = { ...g, derriba: true };
        } else {
          lineaAjena(`${nombreDe(state, e.unitId)} cae`, "caida");
        }
        break;
      }
      default:
        break;
    }
  }
  if (acciones.length === 0) return null;
  return {
    acciones: acciones.map((a) => ({
      ...a,
      espero: a.golpes.every((g) => g.contraataque) && !a.prepara && a.estados.length === 0,
    })),
    sucesos,
    caidos,
    pvPerdidos,
  };
}

/**
 * Frase corta de una acción del parte: «Lancero se acerca y golpea a Elvira con Lanza: −9 PV (crítico), cae».
 */
export function fraseAccion(a: AccionParte): string {
  const clausulas: string[] = [];
  for (const g of a.golpes.filter((x) => !x.contraataque)) {
    const cifra = g.cura ? `+${g.pv} PV` : `−${g.pv} PV`;
    clausulas.push(
      `${g.cura ? "cura a" : "golpea a"} ${g.objetivo} con ${g.accion}: ${cifra}${g.critico ? " (crítico)" : ""}${g.derriba ? ", cae" : ""}`,
    );
  }
  if (a.prepara) clausulas.push(`prepara ${a.prepara.accion} contra ${a.prepara.objetivo}`);
  if (a.estados.length > 0)
    clausulas.push(`aplica ${a.estados.map((s) => `${s.estado} a ${s.objetivo}`).join(", ")}`);
  for (const g of a.golpes.filter((x) => x.contraataque))
    clausulas.push(`recibe un contraataque: −${g.pv} PV${g.derriba ? ", cae" : ""}`);
  const mueve = a.movio ? (clausulas.length > 0 ? "se acerca y " : "se mueve") : "";
  return `${a.nombre} ${mueve}${clausulas.length > 0 ? clausulas.join("; ") : a.movio ? "" : "espera"}`.trim();
}

/**
 * Recolector del parte: recibe los eventos según se muestran y devuelve el parte cuando vuelve a empezar una
 * activación propia. Abre la recogida al cerrarse una activación propia (o al empezar una rival si no se había
 * abierto, p. ej. al principio de la partida).
 */
export class RecolectorParte {
  private eventos: DomainEvent[] = [];
  private abierto = false;

  constructor(private readonly propios: readonly Side[]) {}

  /** Añade un evento mostrado; devuelve los eventos del turno rival si con él vuelve a tocar a un bando propio. */
  push(e: DomainEvent, antes: MatchState): readonly DomainEvent[] | null {
    const lado = (id: string) => antes.units[id]?.side;
    const propio = (id: string) => {
      const l = lado(id);
      return l !== undefined && this.propios.includes(l);
    };
    if (e.type === "ActivationStarted" && propio(e.unitId)) {
      const lote = this.abierto ? this.eventos : [];
      this.eventos = [];
      this.abierto = false;
      // Solo hay parte si actuó alguna unidad rival (no por un veneno entre dos activaciones propias).
      return lote.some((x) => x.type === "ActivationStarted" && !propio(x.unitId)) ? lote : null;
    }
    if (e.type === "ActivationEnded" && propio(e.unitId)) {
      this.eventos = [];
      this.abierto = true;
      return null;
    }
    if (e.type === "ActivationStarted" && !propio(e.unitId)) this.abierto = true;
    if (this.abierto) this.eventos.push(e);
    return null;
  }

  /** Olvida lo recogido (instantánea o deshacer). */
  reiniciar(): void {
    this.eventos = [];
    this.abierto = false;
  }
}

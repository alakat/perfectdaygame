/**
 * Amenazas sobre una casilla (DEC-095; base de la zona de peligro con daño y de la intención enemiga): qué unidades
 * rivales pueden golpearla, con qué acción y en qué UT actuarán según la pila de activación. Función pura; alcances,
 * áreas, movimiento y costes salen de las mismas primitivas que valida decide(). No calcula daño: para eso,
 * previewStrike() con `from`.
 */
import type { Catalog, Effect, Id, Shape, Side } from "@perfectday/content";
import { actionCost } from "./decide";
import type { Cell } from "./grid";
import { inBounds, inShape, sameCell, shapeCells } from "./grid";
import { movementReach } from "./movement";
import { previewStrike, type PrevisionGolpe } from "./preview";
import type { MatchState } from "./state";
import { unitAt, updateUnit } from "./state";

/** ¿El efecto quita PV al objetivo? (directamente o con un estado de daño periódico, como el veneno). */
export function isHarmful(catalog: Catalog, effect: Effect): boolean {
  switch (effect.kind) {
    case "damage":
      return true;
    case "flatDamage":
    case "percentVitDamage":
    case "death":
      return effect.target === "target";
    case "applyState": {
      if (effect.target !== "target") return false;
      const tick = catalog.states[effect.stateId]?.tick?.effect;
      return !!tick && tick.kind !== "applyState" && isHarmful(catalog, tick);
    }
    default:
      return false;
  }
}

export interface Threat {
  /** Unidad rival que amenaza la casilla y acción con la que lo haría. */
  readonly unitId: string;
  readonly actionId: Id;
  readonly tipo: "arma" | "hechizo";
  /** UT en la que actuará: la de su próxima activación en la pila (la actual si es la unidad activa). */
  readonly ut: number;
  /** UT en la que el golpe hace daño: `ut` salvo en los ataques preparados (se suma movimiento y preparación). */
  readonly utImpacto: number;
  /** true si alcanza la casilla desde donde está; false si antes tiene que moverse. */
  readonly ahora: boolean;
  /** Casilla desde la que golpearía (la suya, o la más barata de alcanzar si tiene que moverse). */
  readonly desde: Cell;
  /** Casilla a la que apuntaría: la propia casilla o, si solo llega con el área, el centro del área. */
  readonly apunta: Cell;
  /** La casilla solo se alcanza por el área de la acción, no como objetivo directo. */
  readonly porArea: boolean;
  /** Ataque preparado que ya está en la pila contra la unidad de la casilla (o que la cubre con su área). */
  readonly enCola: boolean;
}

export interface ThreatOptions {
  /** Bando amenazado. Por defecto, el de la unidad que ocupa la casilla; si está vacía, el de la unidad activa. */
  readonly side?: Side;
  /** false para contar solo lo que alcanza desde su casilla actual. Por defecto se cuenta también tras mover. */
  readonly conMovimiento?: boolean;
}

interface Aim {
  readonly apunta: Cell;
  readonly porArea: boolean;
}

/** ¿Desde `from`, una acción con ese alcance y área puede tocar `cell`? Directo antes que por área. */
function aimAt(
  state: MatchState,
  reach: Shape,
  area: Shape | undefined,
  from: Cell,
  cell: Cell,
): Aim | null {
  if (inShape(reach, from, cell, state.map)) return { apunta: cell, porArea: false };
  if (!area) return null;
  for (const t of shapeCells(reach, from, state.map)) {
    if (inShape(area, t, cell, state.map)) return { apunta: t, porArea: true };
  }
  return null;
}

/**
 * Unidades rivales que pueden golpear `cell`, ordenadas por la UT en la que actuarán. Una entrada por unidad y
 * acción dañina (armas y hechizos de daño con PM suficientes). No comprueba quién ocupa la casilla: responde a «si
 * dejo aquí una unidad, ¿quién le llega y cuándo?». Los ataques preparados ya en la pila van con `enCola`. DEC-095
 */
export function threatsAt(
  state: MatchState,
  catalog: Catalog,
  cell: Cell,
  opts: ThreatOptions = {},
): Threat[] {
  if (state.status !== "playing" || !inBounds(state.map, cell)) return [];
  const occupant = unitAt(state, cell);
  const active = state.active ? state.units[state.active.unitId] : undefined;
  const side: Side = opts.side ?? occupant?.side ?? active?.side ?? "A";
  const conMovimiento = opts.conMovimiento ?? true;
  const out: Threat[] = [];

  // Ataques preparados ya encolados: el alcance se medirá desde la casilla del atacante al impactar (DEC-018).
  for (const acc of state.stack) {
    if (acc.kind !== "preparedAttack") continue;
    const att = state.units[acc.unitId];
    const tgt = state.units[acc.targetId];
    const w = catalog.weapons[acc.actionId];
    if (!att?.alive || !tgt?.alive || !w || att.side === side) continue;
    const direct = sameCell(tgt.pos, cell);
    const byArea = !direct && !!w.area && inShape(w.area, tgt.pos, cell, state.map);
    if (!direct && !byArea) continue;
    out.push({
      unitId: att.id,
      actionId: w.id,
      tipo: "arma",
      ut: acc.ut,
      utImpacto: acc.ut,
      ahora: inShape(w.reach, att.pos, tgt.pos, state.map),
      desde: att.pos,
      apunta: tgt.pos,
      porArea: byArea,
      enCola: true,
    });
  }

  for (const id of state.unitOrder) {
    const u = state.units[id];
    if (!u?.alive || u.side === side) continue;
    const isActive = state.active?.unitId === u.id;
    const pending = state.stack.find((a) => a.kind === "activation" && a.unitId === u.id);
    if (!isActive && !pending) continue;
    const ut = isActive ? state.time : (pending?.ut ?? state.time);
    const spent = isActive ? (state.active?.turnTime ?? 0) : 0;
    const canMove = conMovimiento && !(isActive && state.active?.moved);
    let reachNodes: ReturnType<typeof movementReach> | null = null;
    for (const actionId of new Set(catalog.units[u.unitId]?.actions ?? [])) {
      const w = catalog.weapons[actionId];
      const s = w ? undefined : catalog.spells[actionId];
      if (!w && !(s && isHarmful(catalog, s.effect) && u.pm >= s.pmCost)) continue;
      const reach = w?.reach ?? s?.reach;
      if (!reach) continue;
      const area = w?.area ?? s?.area;
      const prep = w?.preparationUt ?? 0;
      let desde: Cell = u.pos;
      let aim = aimAt(state, reach, area, u.pos, cell);
      const ahora = aim !== null;
      if (!aim && canMove) {
        reachNodes ??= [...movementReach(state, catalog, u)].sort(
          (a, b) => a.cost - b.cost || a.cell[1] - b.cell[1] || a.cell[0] - b.cell[0],
        );
        for (const node of reachNodes) {
          if (sameCell(node.cell, cell)) continue; // no puede golpear la casilla que pasaría a ocupar
          aim = aimAt(state, reach, area, node.cell, cell);
          if (aim) {
            desde = node.cell;
            break;
          }
        }
      }
      if (!aim) continue;
      const moveUt = ahora ? 0 : actionCost(state, catalog, u, "move");
      out.push({
        unitId: u.id,
        actionId,
        tipo: w ? "arma" : "hechizo",
        ut,
        utImpacto: prep > 0 ? ut + spent + moveUt + prep : ut,
        ahora,
        desde,
        apunta: aim.apunta,
        porArea: aim.porArea,
        enCola: false,
      });
    }
  }
  const order = (t: Threat) => state.unitOrder.indexOf(t.unitId);
  return out.sort((a, b) => a.ut - b.ut || order(a) - order(b));
}

/**
 * Malla de previewStrike para las amenazas (solo cuenta con las reglas originales: con v2 no hay tiradas). Pequeña:
 * se calcula al pasar el puntero y el contraataque es un nudo anidado (malla² × malla²).
 */
export const MALLA_AMENAZA = 4;

/** Amenaza con lo que le haría a una unidad concreta en la casilla (A-09, zona de peligro con daño). */
export interface ThreatDamage extends Threat {
  /** Previsión del núcleo del golpe sobre la unidad defensora en la casilla; null si no hay a quién prever. */
  readonly golpe: PrevisionGolpe | null;
}

export interface ThreatDamageOptions extends ThreatOptions {
  /**
   * Unidad sobre la que se prevé el daño. Si no está en la casilla, se coloca allí de forma hipotética (la casilla
   * tiene que estar libre): «si dejo aquí a esta unidad, ¿cuánto le quitan?». Sin indicar, el ocupante de la casilla.
   */
  readonly defenderId?: string;
}

/**
 * threatsAt con el daño (A-09; DEC-095, DEC-099 propuesta): para cada amenaza, la previsión del núcleo
 * (previewStrike desde la casilla desde la que golpearía) sobre la unidad defensora puesta en la casilla. No
 * reimplementa ninguna regla: coloca la unidad en un estado hipotético y deja que el motor resuelva el golpe. Si
 * no hay defensor (casilla vacía sin `defenderId`, defensor caído o casilla ocupada por otra), `golpe` es null y
 * la lista sigue diciendo quién llega y cuándo.
 */
export function threatsWithDamage(
  state: MatchState,
  catalog: Catalog,
  cell: Cell,
  opts: ThreatDamageOptions = {},
): ThreatDamage[] {
  const occupant = unitAt(state, cell);
  const defId = opts.defenderId ?? occupant?.id;
  const def = defId ? state.units[defId] : undefined;
  const side = opts.side ?? def?.side;
  const ts = threatsAt(state, catalog, cell, {
    ...(side ? { side } : {}),
    ...(opts.conMovimiento !== undefined ? { conMovimiento: opts.conMovimiento } : {}),
  });
  const libre = !occupant || occupant.id === def?.id;
  if (!def?.alive || !libre) return ts.map((t) => ({ ...t, golpe: null }));
  const hipotetico = sameCell(def.pos, cell)
    ? state
    : updateUnit(state, def.id, (u) => ({ ...u, pos: cell }));
  return ts.map((t) => {
    const p = previewStrike(hipotetico, catalog, {
      attackerId: t.unitId,
      actionId: t.actionId,
      target: t.apunta,
      from: t.desde,
      desglose: false,
      malla: MALLA_AMENAZA,
    });
    const golpe = p.ok
      ? ([p.objetivo, ...p.otros].find((g) => g?.unitId === def.id) ?? null)
      : null;
    return { ...t, golpe };
  });
}

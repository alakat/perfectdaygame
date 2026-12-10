/**
 * Barra de coste en UT (HU-034, REQ-062): tiempo de activación gastado, previsualización de la acción
 * seleccionada o señalada y máximo de referencia. Los costes salen de rules-core (actionCost: fórmula
 * de iniciativa con la INI efectiva de la unidad; castCost para hechizos, que respeta castUt por hechizo),
 * los mismos que aplica el servidor.
 */
import type { Catalog } from "@perfectday/content";
import {
  actionCost,
  activationEndUt,
  attackTargets,
  castCost,
  reachableCells,
} from "@perfectday/rules-core";
import type { MatchState, UnitState } from "@perfectday/rules-core";
import { activeUnit, unitActions } from "./selection";

/** Acción cuyo coste se previsualiza (botones del panel de acciones). */
export type CostAction =
  | { readonly kind: "mover" }
  | { readonly kind: "arma"; readonly actionId: string }
  | { readonly kind: "hechizo"; readonly spellId: string }
  | { readonly kind: "esperar" }
  | { readonly kind: "terminar" }
  | { readonly kind: "cargar" };

export interface CostBarView {
  readonly unitId: string;
  /** UT en que empezó la activación: la próxima será en startedAt + gastado + previsto. */
  readonly startedAt: number;
  /** UT ya gastadas en la activación (tiempo de activación). */
  readonly spent: number;
  /** UT que añadiría la acción, o null si no hay acción o no es posible. */
  readonly preview: number | null;
  /** La acción cierra la activación (atacar, lanzar, esperar, terminar, carga fallida). */
  readonly endsActivation: boolean;
  /** Etiqueta de la acción previsualizada. */
  readonly label: string | null;
  /** Máximo de referencia: mover + la acción más cara de la unidad. */
  readonly max: number;
}

function spellCost(state: MatchState, catalog: Catalog, u: UnitState, spellId: string): number {
  const s = catalog.spells[spellId];
  return s ? castCost(state, catalog, u, s) : actionCost(state, catalog, u, "cast");
}

function weaponCost(state: MatchState, catalog: Catalog, u: UnitState, weaponId: string): number {
  const w = catalog.weapons[weaponId];
  return actionCost(state, catalog, u, "combat") + (w?.preparationUt ?? 0);
}

/** Máximo de referencia de una activación: mover + la acción final más cara de la unidad. */
export function referenceMax(state: MatchState, catalog: Catalog, u: UnitState): number {
  const finals = unitActions(catalog, u).map((a) =>
    a.kind === "arma" ? weaponCost(state, catalog, u, a.id) : spellCost(state, catalog, u, a.id),
  );
  finals.push(actionCost(state, catalog, u, "wait"));
  return actionCost(state, catalog, u, "move") + Math.max(...finals);
}

function previewOf(
  state: MatchState,
  catalog: Catalog,
  u: UnitState,
  action: CostAction,
): { ut: number; ends: boolean; label: string } | null {
  const a = state.active;
  if (!a) return null;
  switch (action.kind) {
    case "mover":
      // Tras una carga con éxito, el paso extra es gratuito.
      if (a.moved) return a.chargeSteps > 0 ? { ut: 0, ends: false, label: "Paso extra" } : null;
      if (reachableCells(state, catalog, u.id).length === 0) return null;
      return { ut: actionCost(state, catalog, u, "move"), ends: false, label: "Mover" };
    case "arma": {
      const w = catalog.weapons[action.actionId];
      if (!w || attackTargets(state, catalog, u.id, action.actionId).length === 0) return null;
      return { ut: weaponCost(state, catalog, u, w.id), ends: true, label: w.name };
    }
    case "hechizo": {
      const s = catalog.spells[action.spellId];
      if (!s || u.pm < s.pmCost) return null;
      return { ut: castCost(state, catalog, u, s), ends: true, label: s.name };
    }
    // A-13 (ola 6): las UT con las que acaba la activación las da el núcleo (las mismas que aplica decide).
    case "esperar":
      return {
        ut: (activationEndUt(state, catalog, u.id, "esperar") ?? a.turnTime) - a.turnTime,
        ends: true,
        label: "Esperar",
      };
    case "terminar":
      return {
        ut: (activationEndUt(state, catalog, u.id, "terminar") ?? a.turnTime) - a.turnTime,
        ends: true,
        label: "Terminar",
      };
    case "cargar":
      if (a.chargeTries >= catalog.rules.charge.maxTries) return null;
      return {
        ut: actionCost(state, catalog, u, "chargeFail"),
        ends: true,
        label: "¡A por ellos! (si falla)",
      };
  }
}

/** Vista de la barra para la unidad activa; null si no hay activación. */
export function costBar(
  state: MatchState,
  catalog: Catalog,
  action: CostAction | null,
): CostBarView | null {
  const u = activeUnit(state);
  const a = state.active;
  if (!u || !a || state.status !== "playing") return null;
  const p = action ? previewOf(state, catalog, u, action) : null;
  return {
    unitId: u.id,
    startedAt: a.startedAt,
    spent: a.turnTime,
    preview: p ? p.ut : null,
    endsActivation: p?.ends ?? false,
    label: p?.label ?? null,
    max: referenceMax(state, catalog, u),
  };
}

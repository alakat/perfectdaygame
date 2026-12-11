/** Núcleo de reglas puro y determinista (DEC-009): estado, decide(), apply(), advance(), RNG. */
export const RULES_CORE_VERSION = "0.1.0";

export * from "./rng";
export * from "./grid";
export * from "./time";
export * from "./formulas";
export * from "./critico"; // DEC-096
export * from "./state";
export * from "./events";
export * from "./intents";
export * from "./attrs";
export * from "./progression";
export * from "./movement";
export { apply, applyAll, emptyState, nextAccidentId } from "./apply";
export {
  decide,
  actionCost,
  castCost,
  attackTargets,
  activationEndUt, // A-13 (ola 6)
  chargeOdds, // A-13 (ola 6)
  type ChargeOdds,
} from "./decide";
export {
  initMatch,
  advance,
  step,
  replay,
  stateAtActivation, // DEC-122
  MatchSetupError,
  PM_PER_AM,
} from "./match";
export type { ArmyInput, ArmyUnitInput } from "./match";
export * from "./preview";
export * from "./threats";

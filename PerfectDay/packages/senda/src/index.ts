/**
 * La Senda (ESP-008, ESP-009 §3.2): lógica pura y determinista del modo roguelite. Recibe un estado y una acción y
 * devuelve el estado siguiente; no dibuja ni guarda nada. DEC-054.
 */
export type {
  ActoId,
  AfinidadDef,
  Afinidad,
  AfliccionDef,
  AjusteEnsenanza,
  AjusteLuz,
  AscensionDef,
  BotinDef,
  ClaseReliquia,
  DesbloqueoDef,
  Efecto,
  EfectoAfliccion,
  EfectoModificador,
  EfectoReliquia,
  EncuentroDef,
  EnsenanzaLuzDef,
  FiltroUnidad,
  Franja,
  Luz,
  MalEncuentroDef,
  ModificadorDef,
  ReliquiaDef,
  SendaConfig,
  TipoDescanso,
  TipoEnsenanza,
  TipoParada,
  UnidadRef,
} from "@perfectday/content";
export { parseSendaConfig } from "@perfectday/content";
export type {
  AjusteAtributo,
  ArticuloMercado,
  BattleSetup,
  Camino,
  Fase,
  Llegada,
  OpcionDescanso,
  OpcionPendiente,
  Parada,
  Pendiente,
  RivalPendiente,
  RunAction,
  RunEvent,
  RunResult,
  RunState,
  RunUnit,
  SendaCtx,
} from "./types";
export { subSeed } from "./rng";
export {
  awakeMinutes,
  battleMinutes,
  clockParts,
  deadline,
  deadlineSurcharge,
  effectiveConfig,
  inVigil,
  lightAt,
  minutesPerUt,
  slotAt,
} from "./clock";
export { unitAffinity, unitAttrs, unitMaxPv } from "./attrs";
export { applyAction, arrivals, createRun, legalActions, restOptions } from "./run";
export { applyInitialPv, battleSetup, mostValuable, playBattle, resolveBattle } from "./battle";
export { parseRun, runScore, runUnlocks, serializeRun, shareText } from "./score";
export { runCatalog, validateRunCatalog } from "./catalog";
export * from "./bots";

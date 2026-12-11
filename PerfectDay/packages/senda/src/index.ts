/**
 * La Senda (ESP-008, ESP-009 §3.2): lógica pura y determinista del modo roguelite. Recibe un estado y una acción y
 * devuelve el estado siguiente; no dibuja ni guarda nada. DEC-054. Contrato v2: ESP-012 §4.3.
 */
export type {
  ActoId,
  AfinidadDef,
  Afinidad,
  AfliccionDef,
  AjusteEnsenanza,
  AjusteLuz,
  AsaltoDef,
  AscensionDef,
  BotinDef,
  ClaseReliquia,
  DesbloqueoDef,
  DespliegueRival,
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
  ModoSenda,
  NucleoRef,
  PlantillaDef,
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
  AsaltoPendiente,
  AvisoRival,
  BattleSetup,
  Camino,
  EstadoAsalto,
  Fase,
  Llegada,
  OfertaPlaza,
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
  UnidadRival,
} from "./types";
export { subSeed } from "./rng";
export {
  awakeStretches,
  battleStretches,
  clockParts,
  deadline,
  deadlineReinforcements,
  effectiveConfig,
  inVigil,
  lightAt,
  marchStretches,
  nextSlotStart,
  slotAt,
  utPerStretch,
} from "./clock";
export { attrBreakdown, unitAffinity, unitAttrs, unitMaxPv, type DesgloseAtributo } from "./attrs";
export { strikeSources } from "./fuentes";
export {
  applyAction,
  arrivals,
  createRun,
  legalActions,
  previewAscension,
  previewExperience,
  restOptions,
  type PrevisionExperiencia,
} from "./run";
export { deploySlots } from "./core";
export { recruitPrice, slotOffer, typicalRecruit } from "./market";
export {
  applyInitialPv,
  battleParticipants, // A-15 (ola 6)
  battleSetup,
  mostValuable,
  participants,
  playBattle,
  resolveBattle,
  rivalDeployment,
} from "./battle";
export {
  parseRun,
  runRulesTag,
  runScore,
  runUnlocks,
  RULES_TAG_V1,
  serializeRun,
  shareText,
} from "./score";
export {
  dailyFactor,
  dailyReinforcement,
  dayOf,
  reinforcedPv,
  reinforcementOfDay,
  rivalLifeFactor,
  type RefuerzoDelDia,
} from "./refuerzo"; // DEC-097
export { companyCatalog, rivalCatalog, runCatalog, validateRunCatalog } from "./catalog";
export { stopBudget, typicalRival, type RivalTipo } from "./rival";
// DEC-124 (ola 7): límite de curaciones por acto.
export {
  campsAhead,
  countHeal,
  healAllowed,
  healCounts,
  healLimit,
  healsUsed,
  type ClaveCuracion,
} from "./curaciones";
export {
  sendaChronicle,
  type CronicaSenda,
  type HechoCronica,
  type ParadaCronica,
  type UnidadCronica,
} from "./chronicle"; // Ola 4, P-12 (DEC-111 propuesta)
export {
  battleReward,
  fallRisks,
  previewBattleReward,
  type PrevisionRecompensa,
  type RecompensaBatalla,
  type RiesgoCaida,
} from "./prevision"; // Ola 6, A-05 y A-16
export {
  perfectDayProgress,
  previewMarch,
  type CierreDia,
  type PrevisionMarcha,
  type ProgresoDiaPerfecto,
} from "./prevision"; // Ola 4, A-17 y A-18 (DEC-112 propuesta)
export * from "./bots";

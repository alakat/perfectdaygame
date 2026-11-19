// Jugadores automáticos de La Senda, runSenda e informe de balance (ESP-009 §6, carril S).
export {
  CAUTO,
  codicioso,
  efectosPlanos,
  LUCES,
  POLITICAS,
  aleatorio,
  cauto,
  descansoCauto,
  descansoLargo,
  lucesDe,
  malherida,
  primeraLegal,
  pvCompania,
  sinAbandonar,
  valorDeLuz,
  type Politica,
} from "./politicas";
export { MAX_ACCIONES, runSenda, type BatallaJugada, type ResultadoSenda } from "./runSenda";
export { parseSimArgs, type SimArgs, type SimArgsResult } from "./args";
export {
  construirInforme,
  informeMarkdown,
  mediana,
  percentil,
  porcentaje,
  resumirSenda,
  tablaFinalMarkdown,
  type BatallaResumida,
  type FilaIndicador,
  type GrupoInforme,
  type InformeSenda,
  type ResumenSenda,
} from "./informe";

// Jugadores automáticos de La Senda, runSenda e informe de balance (ESP-009 §6, carril S).
export {
  CAUTO,
  codicioso,
  efectosPlanos,
  ensenanzaLuz,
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
export { DUELO_DIFERENCIA_MIN, dueloDeLuz, type ResultadoDuelo } from "./duelo";
export { MAX_ACCIONES, runSenda, type BatallaJugada, type ResultadoSenda } from "./runSenda";
export { parseSimArgs, type SimArgs, type SimArgsResult } from "./args";
export {
  construirInforme,
  ganadaSinDia,
  informeMarkdown,
  mediana,
  percentil,
  porcentaje,
  repartoBotin,
  resumirSenda,
  tablaFinalMarkdown,
  type BatallaResumida,
  type DueloResumido,
  type Elecciones,
  type FilaIndicador,
  type GrupoInforme,
  type InformeSenda,
  type ResumenSenda,
} from "./informe";

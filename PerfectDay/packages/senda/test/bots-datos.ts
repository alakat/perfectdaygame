/**
 * Datos fabricados de los tests del informe del carril S (bots-informe*.test.ts): una parada de combate y un resumen
 * de senda con todos los campos de v2 (ESP-010 §8.3). Los números son de prueba, no de senda.json.
 */
import type { BatallaResumida, Luz, ResumenSenda, SendaCtx } from "../src";

/** Parada de combate ganada de 40 UT y 4 tramos, con tres desplegadas que participan y sin bajas. */
export const batalla = (luz: Luz, o: Partial<BatallaResumida> = {}): BatallaResumida => ({
  paradaId: "a1e1p0",
  acto: 1,
  tipo: "batalla",
  ut: 40,
  tramos: 4,
  luz,
  ganada: true,
  atascada: false,
  conRecargo: false,
  asaltos: 1,
  unidadesRival: 3,
  plantillaId: "v1_batalla_1",
  participantes: ["u1", "u2", "u3"],
  desplegadas: ["u1", "u2", "u3"],
  bajas: 0,
  metricas: [],
  conSentencia: false,
  ...o,
});

/** Fábrica de resúmenes: una victoria con muerte permanente, antes del plazo, de medio día y una batalla de día. */
export function fabricaResumen(ctx: SendaCtx): (o: Partial<ResumenSenda>) => ResumenSenda {
  const D = 4 * ctx.config.reloj.tramosPorFranja;
  return (o) => {
    const relojFinal = o.relojFinal ?? D / 2;
    return {
      politica: "cauto",
      companyId: "guardia",
      seed: 1,
      ascension: 0,
      modo: "permanente",
      resultado: "victoria",
      error: null,
      paradaPerdida: null,
      numeroParada: null,
      relojFinal,
      dias: relojFinal / D,
      plazo: ctx.config.reloj.plazo,
      batallas: [batalla("dia")],
      altos: { raso: 0, campamento: 0 },
      acampadas: { raso: 0, campamento: 0 },
      gastoDescansos: 0,
      ingreso: 40,
      tramosVigilia: 0,
      caidas: 0,
      cicatrices: 0,
      muertes: 0,
      malosEncuentros: { marcha: 0, acampada: 0 },
      diasPerfectos: 0,
      diasCerrados: 0,
      botin: {},
      aflicciones: 0,
      maldicionesAlFinal: 0,
      sendaPerfecta: false,
      elecciones: { mercado: {}, encuentros: {}, malosEncuentros: {}, pactos: {}, campamento: {} },
      duelos: [],
      ensenanzas: {},
      ensenanzasDeRival: { ofrecidas: {}, elegidas: {} },
      paradas: 1,
      actoMaximo: 1,
      ascensos: [],
      plazas: [],
      reclutadas: 0,
      muertesDetalle: [],
      gastos: {},
      sobrantes: 0,
      rangosTitulares: [1, 1, 1],
      conHeroe: false,
      desbloqueos: [],
      ...o,
    };
  };
}

/**
 * Reglas de afinidad de prueba (+1 en su luz y −1 en la contraria; la crepuscular, −1 de día y de noche): los tests que
 * comprueban valores de luz las fijan aquí para no depender de los números de `luz.reglas` de senda.json (ESP-012
 * §8.1), que calibra el carril S.
 */
export const REGLAS_LUZ_DE_PRUEBA = {
  diurna: [
    { luz: "dia", attr: "propio", delta: 1 },
    { luz: "noche", attr: "propio", delta: -1 },
  ],
  nocturna: [
    { luz: "noche", attr: "propio", delta: 1 },
    { luz: "dia", attr: "propio", delta: -1 },
  ],
  crepuscular: [
    { luz: "crepusculo", attr: "propio", delta: 1 },
    { luz: "dia", attr: "propio", delta: -1 },
    { luz: "noche", attr: "propio", delta: -1 },
  ],
  neutra: [],
} as const;

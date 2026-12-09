/**
 * Ola 4, A-17 (DEC-112 propuesta): textos de los avisos de una marcha a partir de la previsión del núcleo
 * (`previewMarch`) y de la configuración efectiva (nombre de la aflicción de la vigilia, batallas del día perfecto).
 * Puro: sin cifras escritas a mano.
 */
import type { PrevisionMarcha, SendaConfig } from "@perfectday/senda";

export interface TextosAvisosMarcha {
  readonly cierres: readonly {
    readonly dia: number;
    readonly perfecto: boolean;
    readonly texto: string;
  }[];
  /** Aviso de que empieza la vigilia, o null. */
  readonly vigilia: string | null;
}

export function textosAvisosMarcha(config: SendaConfig, p: PrevisionMarcha): TextosAvisosMarcha {
  const dp = config.reloj.diaPerfecto;
  const bajas =
    dp.maxBajas === 0
      ? "sin bajas"
      : `con ${dp.maxBajas} ${dp.maxBajas === 1 ? "baja" : "bajas"} como mucho`;
  const cierres = p.cierres.map((c) => ({
    dia: c.dia,
    perfecto: c.perfecto,
    texto: c.perfecto
      ? `Por el camino se cierra el día ${c.dia}: ¡día perfecto! +${c.provisiones} provisiones.`
      : `Por el camino se cierra el día ${c.dia} y no será perfecto (${c.batallas} de ${dp.batallas} ${
          dp.batallas === 1 ? "batalla" : "batallas"
        }${c.bajas > dp.maxBajas ? `, ${c.bajas} ${c.bajas === 1 ? "baja" : "bajas"}` : ""}; hacen falta ${dp.batallas} ${bajas}).`,
  }));
  const afl = config.aflicciones.lista.find((a) => a.id === config.reloj.vigilia.afliccion);
  const vigilia = p.entraEnVigilia
    ? `Al llegar empieza la vigilia: más de ${config.reloj.vigilia.tramos} tramos sin acampar${
        afl ? ` (${afl.name.toLowerCase()})` : ""
      }. Acampar la termina.`
    : null;
  return { cierres, vigilia };
}

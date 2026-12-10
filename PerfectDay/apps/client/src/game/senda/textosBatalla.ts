/**
 * Ola 6 (hallazgos de combate en La Senda): textos de la batalla. Solo frases; las cifras salen del núcleo
 * (`previewBattleReward`, `fallRisks`, `battleParticipants`) o de la configuración (DEC-079).
 * - A-05: recompensa de la batalla: base, bono de rapidez (hasta qué UT) y botín nocturno.
 * - A-15: qué cuenta como participar.
 * - A-16: qué le pasa a una malherida si cae (cicatriz o, con las cicatrices llenas, la muerte).
 */
import type { PrevisionRecompensa, RiesgoCaida } from "@perfectday/senda";

const TIPO: Readonly<Record<PrevisionRecompensa["tipoParada"], string>> = {
  batalla: "batalla",
  elite: "élite",
  jefe: "jefe del acto",
};

const pct = (f: number) => `${Math.round(f * 100)} %`;

/** A-05: la recompensa prevista, en una cifra corta y sus líneas de detalle. */
export interface TextoRecompensa {
  /** «+24»: provisiones que daría ganar ahora. */
  readonly corto: string;
  /** Frase completa (tooltip y lector de pantalla). */
  readonly frase: string;
  readonly lineas: readonly string[];
}

export function textoRecompensa(p: PrevisionRecompensa): TextoRecompensa {
  const lineas: string[] = [`Base por ganar (${TIPO[p.tipoParada]}): ${p.base} provisiones.`];
  if (p.rapidez > 0 && p.rapidezHastaUt !== null) {
    const despues = p.rapidez - 1;
    lineas.push(
      `Bono de rapidez: +${p.rapidez} si ganas hasta la UT ${p.rapidezHastaUt}` +
        (despues > 0 ? `; después, +${despues}.` : "; después, ya no hay bono.") +
        ` Sin bono desde la UT ${p.rapidezSinBonoUt}.`,
    );
  } else {
    lineas.push(
      p.ut >= p.rapidezSinBonoUt
        ? `Sin bono de rapidez: se pierde al llegar a la UT ${p.rapidezSinBonoUt}.`
        : `Sin bono de rapidez por ahora.`,
    );
  }
  if (p.reliquias !== 0)
    lineas.push(`Reliquias: ${p.reliquias > 0 ? "+" : "−"}${Math.abs(p.reliquias)}.`);
  lineas.push(
    p.noche
      ? `Botín nocturno: +${pct(p.botinNoche)} por ganar de noche (+${p.nocturno}).`
      : `De noche, ganar daría un +${pct(p.botinNoche)} más (botín nocturno).`,
  );
  return {
    corto: `+${p.total}`,
    frase: `Ganar ahora daría ${p.total} provisiones. ${lineas.join(" ")}`,
    lineas,
  };
}

/** A-15: qué cuenta como participar (y ganar Experiencia), con la opción de los apoyos de la configuración. */
export function reglaParticipacion(participaApoyo: boolean): string {
  return (
    "Gana Experiencia la desplegada que participa: ataca, lanza un hechizo o recibe un ataque o un hechizo rival" +
    (participaApoyo ? ", o cubre con su apoyo a una aliada atacada" : "") +
    ". Moverse o esperar no cuenta."
  );
}

/** A-15: marca de una desplegada durante la batalla. */
export function textoParticipa(participa: boolean): string {
  return participa
    ? "Ya ha participado: ganará Experiencia si se gana la batalla."
    : "Aún no ha participado: no ganará Experiencia.";
}

/** A-16: aviso de una malherida en el despliegue del modo clásico. */
export function textoRiesgo(r: RiesgoCaida): string {
  return r === "muerte"
    ? "Malherida y con las cicatrices llenas: si cae en esta batalla, muere."
    : "Está malherida: si cae, se llevará una cicatriz.";
}

/**
 * Descripción de «¡A por ellos!» para el jugador. Regla (núcleo, decideCharge): cada intento gasta una tirada
 * del RNG aunque falle, y un fallo termina la activación. No es un fallo de reglas: es el precio del intento.
 */
import type { Catalog } from "@perfectday/content";

const pct = (p: number): string => `${Math.round(p * 100)} %`;

/** Texto del botón (title): probabilidades por intento y aviso de que el intento se gasta aunque falle. */
export function chargeHint(catalog: Catalog, triesDone = 0): string {
  const { p0, decay, maxTries } = catalog.rules.charge;
  const probs = Array.from({ length: maxTries }, (_, i) => pct(p0 * decay ** i)).join(" / ");
  const next = triesDone < maxTries ? ` Próximo intento: ${pct(p0 * decay ** triesDone)}.` : "";
  return (
    `Intenta ganar un paso extra hacia una casilla adyacente. ` +
    `Probabilidad por intento: ${probs} (máximo ${maxTries}).${next} ` +
    `Cada intento gasta una tirada aunque falle, y si falla termina la activación.`
  );
}

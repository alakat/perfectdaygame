/**
 * A-02 (DEC-099, propuesta): reproducción sincronizada. La pantalla de combate no enseña el estado que acaba de
 * llegar de la conexión, sino el que el tablero ya ha mostrado: cada evento se proyecta (apply del núcleo, la misma
 * proyección que hace el servidor) cuando termina su animación, y al acabar cada lote se toma el estado del lote
 * tal cual (así lo mostrado nunca se desvía del real). Paneles, barras de vida, línea de tiempo y registro avanzan
 * con el golpe que se ve, no antes.
 */
import { apply, type DomainEvent, type MatchState } from "@perfectday/rules-core";

/**
 * Lo que el tablero acaba de mostrar: un evento ya animado o el estado completo de un lote (o de una instantánea,
 * que reinicia lo mostrado).
 */
export type PasoMostrado =
  | { readonly evento: DomainEvent }
  | { readonly estado: MatchState; readonly instantanea?: boolean };

export interface Mostrado {
  /** Estado que la pantalla enseña. */
  readonly estado: MatchState;
  /** Lotes (de eventos o instantáneas) que el tablero ha terminado de mostrar. */
  readonly lotes: number;
}

export const mostradoInicial = (estado: MatchState): Mostrado => ({ estado, lotes: 0 });

/** Avanza lo mostrado con un paso del tablero. Un evento que no se puede proyectar se salta (lo corrige el lote). */
export function avanzarMostrado(m: Mostrado, paso: PasoMostrado): Mostrado {
  if ("evento" in paso) {
    try {
      return { ...m, estado: apply(m.estado, paso.evento) };
    } catch {
      return m;
    }
  }
  return { estado: paso.estado, lotes: m.lotes + 1 };
}

/** El evento del paso, si lo es. */
export const eventoDe = (paso: PasoMostrado): DomainEvent | null =>
  "evento" in paso ? paso.evento : null;

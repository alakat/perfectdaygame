/** Pantalla de fin de partida con el ganador (HU-011). */
import type { Side } from "@perfectday/content";

interface Props {
  readonly winner: Side | null;
  readonly controlledSides: readonly Side[];
  readonly time: number;
  /** Motivo del fin (aniquilacion, abandono…). */
  readonly reason?: string | null;
  /** El rival es la IA (práctica) o una persona (en línea). */
  readonly vsAi?: boolean;
  readonly onExit: () => void;
}

export function EndScreen({ winner, controlledSides, time, reason, vsAi = true, onExit }: Props) {
  const solo = controlledSides.length === 1;
  const title = !winner
    ? "Empate"
    : solo
      ? controlledSides.includes(winner)
        ? "¡Victoria!"
        : "Derrota"
      : `Gana el bando ${winner}`;
  return (
    <div className="fin-fondo">
      <div
        className="fin"
        role="dialog"
        aria-label="Fin de la partida"
        data-testid="fin-partida"
        data-ganador={winner ?? ""}
      >
        <h2>{title}</h2>
        <p data-testid="ganador">
          {winner
            ? `Ganador: bando ${winner}${vsAi && solo && !controlledSides.includes(winner) ? " (IA)" : ""}`
            : "Sin ganador"}{" "}
          · por {reason === "abandono" ? "abandono" : "aniquilación"} · UT {time}
        </p>
        <button type="button" data-testid="nueva-partida" onClick={onExit}>
          Volver al inicio
        </button>
      </div>
    </div>
  );
}

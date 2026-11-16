/** Pantalla de fin de partida con el ganador (HU-011). */
import type { Side } from "@perfectday/content";

interface Props {
  readonly winner: Side | null;
  readonly controlledSides: readonly Side[];
  readonly time: number;
  readonly onExit: () => void;
}

export function EndScreen({ winner, controlledSides, time, onExit }: Props) {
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
            ? `Ganador: bando ${winner}${solo && !controlledSides.includes(winner) ? " (IA)" : ""}`
            : "Sin ganador"}{" "}
          · por aniquilación · UT {time}
        </p>
        <button type="button" data-testid="nueva-partida" onClick={onExit}>
          Volver al inicio
        </button>
      </div>
    </div>
  );
}

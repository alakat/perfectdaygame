/** Pantalla de fin de partida con el ganador (HU-011) y el informe de batalla (DEC-044). */
import { nombreBando } from "../game/textosCombate"; // A-14 (ola 6)
import type { ReactNode } from "react";
import type { Side } from "@perfectday/content";
import type { BattleReport } from "../game/battleReport";
import { BattleReportTable } from "./BattleReportTable";

interface Props {
  readonly winner: Side | null;
  readonly controlledSides: readonly Side[];
  readonly time: number;
  /** Motivo del fin (aniquilacion, abandono…). */
  readonly reason?: string | null;
  /** El rival es la IA (práctica) o una persona (en línea). */
  readonly vsAi?: boolean;
  readonly onExit: () => void;
  /** Informe de batalla (DEC-044); sin él no se muestra la tabla. */
  readonly report?: BattleReport;
  /** Contenido propio del modo (resultado del reto diario, DEC-043). */
  readonly children?: ReactNode;
  /** Texto del botón final; por defecto «Volver al inicio» (DEC-054). */
  readonly exitLabel?: string;
}

export function EndScreen({
  winner,
  controlledSides,
  time,
  reason,
  vsAi = true,
  onExit,
  report,
  children,
  exitLabel = "Volver al inicio",
}: Props) {
  const solo = controlledSides.length === 1;
  const title = !winner
    ? "Empate"
    : solo
      ? controlledSides.includes(winner)
        ? "¡Victoria!"
        : "Derrota"
      : `Gana el ${nombreBando(winner)}`; // A-14 (ola 6)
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
            ? `Ganador: ${nombreBando(winner)}${vsAi && solo && !controlledSides.includes(winner) ? " (IA)" : ""}`
            : "Sin ganador"}{" "}
          · por {reason === "abandono" ? "abandono" : "aniquilación"} · UT {time}
        </p>
        {children}
        {report && <BattleReportTable report={report} controlledSides={controlledSides} />}
        <button type="button" data-testid="nueva-partida" onClick={onExit}>
          {exitLabel}
        </button>
      </div>
    </div>
  );
}

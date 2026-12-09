/**
 * Puzles tácticos «gana en N activaciones» (DEC-050): lista con estado, partida sobre MatchScreen con el
 * enunciado y las activaciones restantes, resultado («Resuelto en N» / «No era por ahí») y «Ver solución».
 */
import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import {
  playerActivations,
  puzzleFailure,
  puzzleStatus,
  type FalloPuzle,
  type PuzzleStatus,
} from "@perfectday/ai";
import type { Puzzle } from "@perfectday/content";
import { browserStorage } from "../game/dailyChallenge";
import {
  bundledPuzzles,
  loadProgress,
  markSolved,
  objectiveText,
  puzzleById,
  nextPuzzle,
  puzzleConnectionOptions,
  puzzleStars,
  storedSolution,
  textoFallo,
  type SolvedPuzzle,
} from "../game/puzzles";
import type { MatchOptions } from "../game/setup";
import { LocalConnection } from "../net/LocalConnection";
import "./ola4-reto-puzles.css";

const MatchScreen = lazy(() => import("./MatchScreen").then((m) => ({ default: m.MatchScreen })));

const activaciones = (n: number) => (n === 1 ? "1 activación" : `${n} activaciones`);

/** Dificultad en estrellas (DEC-050): tamaño del árbol de búsqueda del solucionador. */
function Estrellas({ puzzle }: { puzzle: Puzzle }) {
  const n = puzzleStars(puzzle);
  return (
    <span
      className="puzle-dificultad"
      data-testid={`puzle-dificultad-${puzzle.id}`}
      data-estrellas={n}
      title={`Dificultad: ${n} de 3`}
      aria-label={`Dificultad: ${n} de 3`}
    >
      {"★".repeat(n)}
      {"☆".repeat(3 - n)}
    </span>
  );
}

interface ScreenProps {
  readonly options: MatchOptions;
  readonly onExit: () => void;
}

export function PuzlesScreen({ options, onExit }: ScreenProps) {
  const pedido = options.puzleId ?? null;
  const [current, setCurrent] = useState<Puzzle | null>(() => puzzleById(pedido));
  const [unknown, setUnknown] = useState(() => pedido !== null && puzzleById(pedido) === null);
  if (current) {
    return (
      <PuzzlePlay
        key={current.id}
        puzzle={current}
        options={options}
        onBack={() => setCurrent(null)}
        onNext={setCurrent}
      />
    );
  }
  return (
    <PuzzleList
      unknownId={unknown ? pedido : null}
      onPick={(p) => {
        setUnknown(false);
        setCurrent(p);
      }}
      onExit={onExit}
    />
  );
}

function PuzzleList({
  unknownId,
  onPick,
  onExit,
}: {
  unknownId: string | null;
  onPick: (p: Puzzle) => void;
  onExit: () => void;
}) {
  const { puzzles } = bundledPuzzles();
  const progress = useMemo(() => loadProgress(browserStorage()), []);
  return (
    <main className="puzles" data-testid="puzles-lista">
      <h2>Puzles tácticos</h2>
      <p>Posiciones fijas con solución comprobada: gana dentro del límite de activaciones.</p>
      {unknownId !== null && (
        <p className="aviso-error" role="alert" data-testid="puzle-desconocido">
          No existe el puzle «{unknownId}»: elige uno de la lista.
        </p>
      )}
      <ol className="puzles-lista">
        {puzzles.map((p) => {
          const best = progress[p.id];
          return (
            <li
              key={p.id}
              data-testid={`puzle-${p.id}`}
              data-estado={best ? "resuelto" : "pendiente"}
            >
              <div>
                <strong>{p.title}</strong> · {activaciones(p.limit)} · <Estrellas puzzle={p} />
                <br />
                <small>{p.lesson}</small>
              </div>
              <span className="puzle-estado" data-testid={`puzle-estado-${p.id}`}>
                {best ? `Resuelto en ${best}` : "Pendiente"}
              </span>
              <button type="button" data-testid={`jugar-${p.id}`} onClick={() => onPick(p)}>
                {best ? "Volver a jugar" : "Jugar"}
              </button>
            </li>
          );
        })}
      </ol>
      <button type="button" data-testid="puzles-salir" onClick={onExit}>
        Volver al inicio
      </button>
    </main>
  );
}

interface Progress {
  readonly status: PuzzleStatus;
  /** Activaciones propias empezadas. */
  readonly used: number;
  /** Ola 4, A-23: por qué se falló (del núcleo); null si no está fallado. */
  readonly fallo: FalloPuzle | null;
}

function PuzzlePlay({
  puzzle,
  options,
  onBack,
  onNext,
}: {
  puzzle: Puzzle;
  options: MatchOptions;
  onBack: () => void;
  onNext: (p: Puzzle) => void;
}) {
  const next = nextPuzzle(puzzle);
  const [attempt, setAttempt] = useState(0);
  const [conn, setConn] = useState<{ c: LocalConnection; id: number } | null>(null);
  const [progress, setProgress] = useState<Progress>({
    status: "en-curso",
    used: 0,
    fallo: null,
  });
  // «Ver solución» muestra la solución precalculada en los datos (DEC-050): no busca en el navegador.
  const [solved, setSolved] = useState<SolvedPuzzle | "sin-datos" | null>(null);
  // null = aún no se ha intentado guardar; false = no se pudo (almacenamiento no disponible).
  const [saved, setSaved] = useState<boolean | null>(null);

  useEffect(() => {
    const c = new LocalConnection(puzzleConnectionOptions(puzzle, options));
    const read = () => {
      const state = c.getState();
      const used = playerActivations(c.eventLog(), state);
      setProgress({
        status: puzzleStatus(puzzle, state, used),
        used,
        fallo: puzzleFailure(puzzle, state, used),
      });
    };
    read();
    const off = c.subscribe(read);
    setConn({ c, id: attempt });
    return () => {
      off();
      c.close();
    };
  }, [puzzle, options, attempt]);

  const { status, used, fallo } = progress;
  useEffect(() => {
    if (status === "resuelto") setSaved(markSolved(browserStorage(), puzzle.id, used));
  }, [status, used, puzzle.id]);

  const retry = () => {
    setProgress({ status: "en-curso", used: 0, fallo: null });
    setSaved(null);
    setAttempt((n) => n + 1);
  };
  const showSolution = () => setSolved(storedSolution(puzzle) ?? "sin-datos");
  const left = Math.max(0, puzzle.limit - used);
  const matchOptions: MatchOptions = { ...options, modo: "puzle", seed: puzzle.seed };

  const solution = solved && (
    <div className="puzle-solucion" data-testid="puzle-solucion">
      {solved === "sin-datos" || solved.steps.length === 0 ? (
        <p>Este puzle no trae solución guardada.</p>
      ) : (
        <>
          <p>
            Una solución (el solucionador encuentra{" "}
            <span data-testid="puzle-soluciones">{solved.solutions}</span> en total):
          </p>
          <ol>
            {solved.steps.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
        </>
      )}
    </div>
  );

  return (
    <div className="puzle" data-testid="puzle" data-id={puzzle.id} data-estado={status}>
      <section className="puzle-cabecera" data-testid="puzle-cabecera">
        <h2>
          {puzzle.title} <Estrellas puzzle={puzzle} />
        </h2>
        <p data-testid="puzle-enunciado">{puzzle.statement}</p>
        <p>
          <strong>{objectiveText(puzzle)}</strong>{" "}
          <span data-testid="puzle-restantes" data-restantes={left} data-usadas={used}>
            Activaciones restantes: {left} de {puzzle.limit}
          </span>
        </p>
        <div className="botones">
          <button type="button" data-testid="puzle-reintentar" onClick={retry}>
            Reintentar
          </button>
          <button type="button" data-testid="puzle-ver-solucion" onClick={showSolution}>
            Ver solución
          </button>
          <button type="button" data-testid="puzle-volver" onClick={onBack}>
            Volver a los puzles
          </button>
        </div>
        {status === "en-curso" && solution}
      </section>
      {conn && (
        <Suspense fallback={<p>Cargando tablero…</p>}>
          <MatchScreen key={conn.id} connection={conn.c} options={matchOptions} onExit={onBack} />
        </Suspense>
      )}
      {status !== "en-curso" && (
        <div className="puzle-fondo">
          <div
            className="puzle-resultado"
            role="dialog"
            aria-label="Resultado del puzle"
            data-testid="puzle-resultado"
            data-resultado={status}
            data-activaciones={used}
          >
            <h2 data-testid="puzle-veredicto">
              {status === "resuelto" ? `Resuelto en ${used}` : "No era por ahí"}
            </h2>
            <p>
              {status === "resuelto"
                ? `Objetivo cumplido con ${activaciones(used)} (límite: ${puzzle.limit}).`
                : `El objetivo no se cumplió dentro de ${activaciones(puzzle.limit)}.`}
            </p>
            {status === "fallado" && fallo && (
              <p className="puzle-motivo" data-testid="puzle-motivo" data-causa={fallo.causa}>
                {textoFallo(puzzle, fallo)}
              </p>
            )}
            {status === "resuelto" && saved === false && (
              <p className="aviso-error" role="alert" data-testid="puzle-sin-almacenamiento">
                No se pudo guardar el progreso en este navegador (almacenamiento no disponible).
              </p>
            )}
            {solution}
            <div className="botones">
              <button type="button" data-testid="puzle-reintentar-fin" onClick={retry}>
                Reintentar
              </button>
              <button type="button" data-testid="puzle-ver-solucion-fin" onClick={showSolution}>
                Ver solución
              </button>
              {status === "resuelto" && next && (
                <button type="button" data-testid="puzle-siguiente" onClick={() => onNext(next)}>
                  Puzle siguiente
                </button>
              )}
              <button type="button" data-testid="puzle-volver-fin" onClick={onBack}>
                Volver a los puzles
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

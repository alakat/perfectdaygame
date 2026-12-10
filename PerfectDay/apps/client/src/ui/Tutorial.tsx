/**
 * Tutorial jugable (O2-1, DEC-052): menú de lecciones de la portada y panel de guía de la partida.
 * El panel solo pinta el progreso que calcula el motor de pasos (game/tutorial.ts) sobre el registro
 * de eventos de la conexión; avanza cuando el jugador cumple la condición del paso, no con botones.
 */
import { useEffect, useMemo, useState } from "react";
import type { Cell, DomainEvent } from "@perfectday/rules-core";
import { browserStorage } from "../game/dailyChallenge";
import {
  guideCells,
  lessonByNumber,
  LESSONS,
  loadCompleted,
  saveCompleted,
  tutorialProgress,
} from "../game/tutorial";
import type { GameConnection } from "../net/GameConnection";

/** Dirección de una lección conservando el resto de opciones de la URL (animación, IA…). */
function lessonHref(n: number): string {
  const q = new URLSearchParams(window.location.search);
  q.set("modo", "tutorial");
  q.set("leccion", String(n));
  return `?${q.toString()}`;
}

/** Dirección de otro modo (puzles, reto diario) conservando animación e IA; sin lección. DEC-052 */
function modeHref(modo: string): string {
  const q = new URLSearchParams(window.location.search);
  q.delete("leccion");
  q.set("modo", modo);
  return `?${q.toString()}`;
}

/** Registro de eventos de la conexión, releído en cada actualización aceptada. */
function useEventLog(connection: GameConnection): readonly DomainEvent[] {
  const [events, setEvents] = useState<readonly DomainEvent[]>(() => connection.eventLog?.() ?? []);
  useEffect(() => {
    const read = () => setEvents([...(connection.eventLog?.() ?? [])]);
    read();
    return connection.subscribe((u) => {
      if (u.kind !== "rejected") read();
    });
  }, [connection]);
  return events;
}

const NO_CELLS: readonly Cell[] = [];

/**
 * DEC-052: casillas objetivo del paso en curso para el tablero (vacío fuera del tutorial o con la
 * lección completa). Lo usa MatchScreen; el cálculo es el mismo motor de pasos que el panel de guía.
 */
export function useGuideCells(
  connection: GameConnection,
  leccion: number | null | undefined,
): readonly Cell[] {
  const lesson = lessonByNumber(leccion ?? 0);
  const events = useEventLog(connection);
  return useMemo(
    () =>
      lesson
        ? guideCells(lesson, tutorialProgress(lesson, events).paso, connection.getState())
        : NO_CELLS,
    [lesson, events, connection],
  );
}

export function TutorialMenu({
  desconocida,
  onStart,
  onExit,
}: {
  /** La URL pedía una lección que no existe. */
  readonly desconocida: boolean;
  readonly onStart: (n: number) => void;
  readonly onExit: () => void;
}) {
  const done = useMemo(() => loadCompleted(browserStorage()), []);
  return (
    <main className="tutorial-menu" data-testid="tutorial-menu" data-completadas={done.join(",")}>
      <h2>Tutorial</h2>
      {desconocida && (
        <p className="aviso-error" role="alert" data-testid="tutorial-leccion-desconocida">
          La lección indicada en la dirección no existe. Elige una de la lista.
        </p>
      )}
      <p>Lecciones cortas que se juegan sobre el juego real, con una guía que avanza contigo.</p>
      <ol className="tutorial-lecciones">
        {LESSONS.map((l) => {
          const hecha = done.includes(l.n);
          return (
            <li key={l.n}>
              <button
                type="button"
                data-testid={`tutorial-leccion-${l.n}`}
                data-completada={hecha ? "true" : "false"}
                onClick={() => onStart(l.n)}
              >
                Lección {l.n}: {l.titulo}
              </button>{" "}
              <span className="tutorial-estado">
                {hecha ? "completada" : `${l.pasos.length} pasos`}
              </span>
              <p>{l.texto}</p>
            </li>
          );
        })}
      </ol>
      <button type="button" data-testid="tutorial-volver" onClick={onExit}>
        Volver a la portada
      </button>
    </main>
  );
}

/** Panel de guía de la lección en curso (columna lateral de la partida). */
export function GuiaTutorial({
  connection,
  leccion,
  onExit,
}: {
  readonly connection: GameConnection;
  readonly leccion: number | null | undefined;
  readonly onExit: () => void;
}) {
  const lesson = lessonByNumber(leccion ?? 0);
  const events = useEventLog(connection);
  const progress = useMemo(
    () => (lesson ? tutorialProgress(lesson, events) : null),
    [lesson, events],
  );
  const completa = progress?.completa ?? false;
  // null = aún no se ha intentado guardar; false = no hay almacenamiento.
  const [saved, setSaved] = useState<boolean | null>(null);
  useEffect(() => {
    if (completa && lesson) setSaved(saveCompleted(browserStorage(), lesson.n));
  }, [completa, lesson]);

  if (!lesson || !progress) return null;
  const step = lesson.pasos[progress.paso];
  const next = lessonByNumber(lesson.n + 1);
  return (
    <section
      className="panel guia-tutorial"
      data-testid="guia-tutorial"
      data-leccion={lesson.n}
      data-paso={Math.min(progress.paso + 1, lesson.pasos.length)}
      data-pasos={lesson.pasos.length}
      data-completa={completa ? "true" : "false"}
    >
      <h2>
        Lección {lesson.n}: {lesson.titulo}
      </h2>
      <p className="guia-intro">{lesson.texto}</p>
      <ol className="guia-pasos">
        {lesson.pasos.map((p, i) => (
          <li
            key={p.titulo}
            className={i < progress.paso ? "hecho" : i === progress.paso ? "actual" : "pendiente"}
            data-testid="guia-paso-lista"
            data-estado={i < progress.paso ? "hecho" : i === progress.paso ? "actual" : "pendiente"}
          >
            {p.titulo}
          </li>
        ))}
      </ol>
      {step ? (
        <p className="guia-paso" data-testid="guia-paso" aria-live="polite">
          <strong>
            Paso {progress.paso + 1} de {lesson.pasos.length}: {step.titulo}.
          </strong>{" "}
          {step.texto}
        </p>
      ) : (
        <div className="guia-fin" data-testid="guia-completada" aria-live="polite">
          <p>
            <strong>Lección completada.</strong> {lesson.cierre}
          </p>
          {saved === false && (
            <p className="aviso" data-testid="tutorial-sin-almacenamiento">
              No se pudo guardar el progreso en este navegador.
            </p>
          )}
          {!next && (
            // DEC-052: tras la última lección, el tutorial entero está completado.
            <div className="tutorial-completado" data-testid="tutorial-completado">
              <p>
                {/* Ola 6 (A-11): con el vocabulario nuevo y las lecciones 6 a 8. */}
                <strong>Tutorial completado.</strong> Ya conoces lo esencial: mover y atacar, el
                tiempo, la cola de turnos, los apoyos, los hechizos, la intención y el peligro, los
                estados y «¡A por ellos!». Ponlo a prueba:
              </p>
              <p className="botones">
                <a className="boton" data-testid="tutorial-ir-puzles" href={modeHref("puzle")}>
                  Puzles tácticos
                </a>
                <a className="boton" data-testid="tutorial-ir-reto" href={modeHref("reto")}>
                  Reto diario
                </a>
              </p>
            </div>
          )}
          <p className="botones">
            {next && (
              <a className="boton" data-testid="guia-siguiente" href={lessonHref(next.n)}>
                Lección {next.n}: {next.titulo}
              </a>
            )}
            <button type="button" data-testid="guia-salir" onClick={onExit}>
              Salir del tutorial
            </button>
          </p>
        </div>
      )}
    </section>
  );
}

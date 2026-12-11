/**
 * Reto diario (DEC-043): bloque de la portada (estado de hoy y racha), aviso en la partida (rival del día)
 * y resultado en la pantalla de fin (puntuación, mejor marca, racha y texto para compartir).
 */
import { useMemo, useState } from "react";
import { profileById, type ProfileId } from "@perfectday/ai";
import type { Army } from "@perfectday/protocol";
import type { MatchState } from "@perfectday/rules-core";
import {
  applyResult,
  browserStorage,
  currentStreak,
  desglosePuntuacion,
  loadRecord,
  reglasPuntuacion,
  resultFromState,
  saveRecord,
  shareText,
  utcDay,
} from "../game/dailyChallenge";
import { challengeFor, loadContent } from "../game/setup";
import "./ola4-reto-puzles.css";

/** Ola 4, A-21 (DEC-114 propuesta): cómo se puntúa, a la vista y con las cifras de PUNTOS. */
function ComoSePuntua() {
  return (
    <div className="reto-reglas" data-testid="reto-reglas">
      <h3>Cómo se puntúa</h3>
      <ul>
        {reglasPuntuacion().map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </div>
  );
}

function armyText(army: Army): string {
  const { catalog } = loadContent();
  return army.units
    .map((u) => `${catalog.units[u.unitId]?.name ?? u.unitId} (rango ${u.rank})`)
    .join(", ");
}

const dias = (n: number) => (n === 1 ? "1 día" : `${n} días`);

function InvalidDay() {
  return (
    <p className="aviso-error" role="alert" data-testid="reto-dia-invalido">
      El día indicado en la dirección no es válido: se juega el reto de hoy.
    </p>
  );
}

/** Bloque de la portada: estado de hoy (pendiente o superado con su marca) y racha. */
export function RetoPortada({ dia, onStart }: { dia: string | null; onStart: () => void }) {
  const { challenge, invalidDay } = useMemo(() => challengeFor(dia), [dia]);
  const record = useMemo(() => loadRecord(browserStorage()), []);
  const today = record.days[challenge.day];
  const estado = !today ? "pendiente" : today.won ? "superado" : "fallado";
  const rival = profileById(challenge.rivalProfile);
  // Con ?dia= (pruebas) la racha se mira desde ese día; sin él, desde hoy.
  const racha = currentStreak(record, dia && !invalidDay ? challenge.day : utcDay(new Date()));
  return (
    <section
      className="reto-portada"
      data-testid="reto-portada"
      data-estado={estado}
      data-dia={challenge.day}
      data-numero={challenge.number}
    >
      <h2>
        Reto diario #{challenge.number} <small>{challenge.day}</small>
      </h2>
      {invalidDay && <InvalidDay />}
      <p>
        El mismo reto para todo el mundo: mapa <strong>{challenge.mapName}</strong>, rival del día{" "}
        <strong data-testid="reto-rival">{rival.name}</strong>.
      </p>
      <p className="reto-ejercito">Tu ejército: {armyText(challenge.player)}.</p>
      <p data-testid="reto-estado">
        {estado === "pendiente" && "Pendiente: todavía no lo has jugado."}
        {estado === "superado" && `Superado · mejor marca ${today?.score ?? 0} puntos.`}
        {estado === "fallado" && `Sin superar · mejor marca ${today?.score ?? 0} puntos.`}
      </p>
      <ComoSePuntua />
      <p data-testid="reto-racha" data-racha={racha}>
        Racha: {dias(racha)}
        {record.bestStreak > racha ? ` (mejor racha: ${dias(record.bestStreak)})` : ""}
      </p>
      <div className="botones">
        <button type="button" data-testid="reto-diario" onClick={onStart}>
          {estado === "pendiente" ? "Jugar el reto diario" : "Volver a jugar el reto diario"}
        </button>
      </div>
    </section>
  );
}

/** Aviso sobre el tablero: contra quién se juega (reto diario, o práctica con ?rival=). */
export function RivalBanner({
  modo,
  dia,
  rival,
}: {
  modo: string;
  dia: string | null;
  rival: ProfileId | null;
}) {
  if (modo === "reto") {
    const { challenge, invalidDay } = challengeFor(dia);
    const p = profileById(challenge.rivalProfile);
    return (
      <div className="reto-cabecera" data-testid="reto-cabecera" data-dia={challenge.day}>
        {invalidDay && <InvalidDay />}
        <p>
          <strong>Reto diario #{challenge.number}</strong> · {challenge.day} · mapa{" "}
          {challenge.mapName} · rival del día:{" "}
          <strong data-testid="rival-actual" data-perfil={p.id}>
            {p.name}
          </strong>{" "}
          — {p.description}
        </p>
      </div>
    );
  }
  if (modo !== "practica" || !rival) return null;
  const p = profileById(rival);
  return (
    <div className="reto-cabecera">
      <p>
        Rival:{" "}
        <strong data-testid="rival-actual" data-perfil={p.id}>
          {p.name}
        </strong>{" "}
        — {p.description}
      </p>
    </div>
  );
}

type Copia = "no" | "copiado" | "error";

/** Resultado del reto en la pantalla de fin: lo apunta (una sola vez por día y resultado) y lo muestra. */
export function RetoResultado({
  dia,
  state,
}: {
  dia: string | null | undefined;
  state: MatchState;
}) {
  // Apuntar es idempotente (applyResult): el doble montaje de React en desarrollo no altera la racha.
  const [view] = useState(() => {
    const { challenge } = challengeFor(dia);
    const result = resultFromState(challenge, state);
    const storage = browserStorage();
    const record = applyResult(loadRecord(storage), result);
    const saved = saveRecord(storage, record);
    const streak = currentStreak(record, challenge.day);
    return {
      result,
      saved,
      streak,
      best: record.days[challenge.day]?.score ?? result.score,
      text: shareText(result, streak),
    };
  });
  const [copia, setCopia] = useState<Copia>("no");
  const { result, saved, streak, best, text } = view;

  const copiar = () => {
    void (async () => {
      try {
        await navigator.clipboard.writeText(text);
        setCopia("copiado");
      } catch {
        setCopia("error");
      }
    })();
  };

  return (
    <section
      className="reto-resultado"
      data-testid="reto-resultado"
      data-victoria={result.won ? "true" : "false"}
      data-puntos={result.score}
      data-racha={streak}
    >
      <h3>Reto diario #{result.number}</h3>
      <p>
        <strong data-testid="reto-puntos">{result.score} puntos</strong> · mejor marca del día:{" "}
        <span data-testid="reto-mejor">{best}</span> · racha:{" "}
        <span data-testid="reto-racha-fin">{dias(streak)}</span>
      </p>
      {/* Ola 4, A-21: de dónde salen los puntos de este intento (las líneas suman el total). */}
      <table className="reto-desglose" data-testid="reto-desglose">
        <tbody>
          {desglosePuntuacion(result).map((l) => (
            <tr key={l.texto}>
              <th scope="row">{l.texto}</th>
              <td>{l.puntos > 0 ? `+${l.puntos}` : l.puntos}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">Total</th>
            <td>{result.score}</td>
          </tr>
        </tfoot>
      </table>
      <p className="reto-compartir">
        <input
          type="text"
          readOnly
          value={text}
          aria-label="Texto para compartir"
          data-testid="texto-reto"
          onFocus={(e) => e.currentTarget.select()}
        />
        <button type="button" data-testid="copiar-reto" onClick={copiar}>
          Copiar
        </button>
      </p>
      {copia === "copiado" && (
        <p role="status" data-testid="reto-copiado">
          Copiado al portapapeles.
        </p>
      )}
      {copia === "error" && (
        <p role="alert" data-testid="reto-copia-error">
          No se pudo copiar: selecciona el texto y cópialo a mano.
        </p>
      )}
      {!saved && (
        <p className="aviso-error" role="alert" data-testid="reto-sin-almacenamiento">
          No se pudo guardar la marca ni la racha en este navegador (almacenamiento no disponible).
        </p>
      )}
    </section>
  );
}

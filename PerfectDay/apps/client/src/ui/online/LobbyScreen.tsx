/**
 * Lobby (HU-025, HU-029): salas públicas en tiempo real, jugadores conectados, crear partida
 * (pública, privada o contra la IA, con presupuesto), unirse por lista o por código y chat del lobby.
 */
import { useEffect, useState } from "react";
import {
  DEFAULT_ARMY_RULES,
  type ChatMessage,
  type LobbyState,
  type Me,
} from "@perfectday/protocol";
import type {
  LobbyConnection,
  OnlineBackend,
  PrepConnection,
  RoomRejection,
} from "../../net/LobbyConnection";
import { JoinError } from "../../net/LobbyConnection";
import { ChatPanel } from "./ChatPanel";
import { PopularUnits } from "./PopularUnits";
import { PublicationHistory } from "./PublicationHistory";
import { RankingPanel } from "./RankingPanel";

interface Props {
  readonly backend: OnlineBackend;
  readonly me: Me;
  readonly onEnterRoom: (prep: PrepConnection) => void;
  readonly onExit: () => void;
  /** F4: abre el editor de unidades. */
  readonly onOpenEditor?: () => void;
  /** Aviso con el que se vuelve al lobby (preparación cancelada, partida terminada…). */
  readonly notice: string | null;
}

type Mode = "publica" | "privada" | "ia";

export function LobbyScreen({ backend, me, onEnterRoom, onExit, onOpenEditor, notice }: Props) {
  const [lobby, setLobby] = useState<LobbyConnection | null>(null);
  const [state, setState] = useState<LobbyState | null>(null);
  const [chat, setChat] = useState<readonly ChatMessage[]>([]);
  const [chatRejection, setChatRejection] = useState<RoomRejection | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [joinError, setJoinError] = useState<JoinError | null>(null);
  const [mode, setMode] = useState<Mode>("publica");
  const [budget, setBudget] = useState(DEFAULT_ARMY_RULES.budget);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [connected, setConnected] = useState(true);

  useEffect(() => {
    let alive = true;
    let conn: LobbyConnection | null = null;
    let off = () => {};
    backend
      .openLobby()
      .then((c) => {
        if (!alive) {
          c.close();
          return;
        }
        conn = c;
        setLobby(c);
        setState(c.getState());
        setChat([...c.getChat()]);
        off = c.subscribe((u) => {
          switch (u.kind) {
            case "lobby":
              setState(u.state);
              break;
            case "chat":
              setChat([...c.getChat()]);
              setChatRejection(null);
              break;
            case "rejected":
              if (u.rejection.type === "chat") setChatRejection(u.rejection);
              else setError(`${u.rejection.code}: ${u.rejection.message}`);
              break;
            case "connection":
              setConnected(u.connected);
              break;
          }
        });
      })
      .catch((e: unknown) => {
        if (alive) setError(e instanceof Error ? e.message : String(e));
      });
    return () => {
      alive = false;
      off();
      conn?.close();
    };
  }, [backend]);

  const enter = (p: Promise<PrepConnection>) => {
    setBusy(true);
    setJoinError(null);
    p.then(onEnterRoom)
      .catch((e: unknown) =>
        setJoinError(e instanceof JoinError ? e : new JoinError("ERROR", String(e))),
      )
      .finally(() => setBusy(false));
  };

  const create = () => {
    if (!lobby) return;
    enter(
      lobby.createMatch({
        visibility: mode === "privada" ? "privada" : "publica",
        vsAi: mode === "ia",
        budget,
      }),
    );
  };

  return (
    <main className="lobby" data-testid="lobby" data-conectado={connected ? "true" : "false"}>
      <div className="lobby-cabecera">
        <h2>Lobby</h2>
        <span>
          Jugando como <strong data-testid="lobby-alias">{me.alias}</strong>
        </span>
        {onOpenEditor && (
          <button type="button" data-testid="lobby-editor" onClick={onOpenEditor}>
            Editor de unidades
          </button>
        )}
        <button type="button" data-testid="salir-lobby" onClick={onExit}>
          Volver a la portada
        </button>
      </div>
      {notice && (
        <p className="aviso" role="status" data-testid="aviso-lobby">
          {notice}
        </p>
      )}
      {!connected && (
        <p className="aviso" data-testid="lobby-desconectado">
          Conexión perdida con el lobby: reconectando…
        </p>
      )}
      {error && (
        <p className="aviso-error" role="alert" data-testid="lobby-error">
          {error}
        </p>
      )}
      <div className="lobby-columnas">
        <section className="panel">
          <h2>Crear partida</h2>
          <fieldset className="opciones" disabled={busy || !lobby}>
            <label>
              <input
                type="radio"
                name="modo"
                data-testid="crear-publica"
                checked={mode === "publica"}
                onChange={() => setMode("publica")}
              />{" "}
              Pública (aparece en la lista)
            </label>
            <label>
              <input
                type="radio"
                name="modo"
                data-testid="crear-privada"
                checked={mode === "privada"}
                onChange={() => setMode("privada")}
              />{" "}
              Privada (con código de invitación)
            </label>
            <label>
              <input
                type="radio"
                name="modo"
                data-testid="crear-ia"
                checked={mode === "ia"}
                onChange={() => setMode("ia")}
              />{" "}
              Contra la IA
            </label>
            <label>
              Presupuesto{" "}
              <input
                type="number"
                data-testid="crear-presupuesto"
                min={10}
                max={1000}
                step={10}
                value={budget}
                onChange={(e) =>
                  setBudget(Math.max(10, Math.min(1000, Number(e.target.value) || 10)))
                }
              />{" "}
              puntos
            </label>
            <button type="button" data-testid="crear-partida" onClick={create}>
              Crear partida
            </button>
          </fieldset>
          <h2>Unirse con código</h2>
          <form
            className="botones"
            onSubmit={(e) => {
              e.preventDefault();
              if (lobby) enter(lobby.joinMatch(code));
            }}
          >
            <input
              data-testid="codigo-sala"
              placeholder="código de la partida"
              value={code}
              onChange={(e) => setCode(e.target.value.trim())}
            />
            <button type="submit" data-testid="unirse-codigo" disabled={busy || !lobby || !code}>
              Unirse
            </button>
          </form>
          {joinError && (
            <p
              className="aviso-error"
              role="alert"
              data-testid="error-unirse"
              data-motivo={joinError.code}
            >
              No se pudo entrar ({joinError.code}): {joinError.message}
            </p>
          )}
        </section>
        <section className="panel">
          <h2>Salas públicas</h2>
          <table className="salas" data-testid="salas">
            <thead>
              <tr>
                <th>Anfitrión</th>
                <th>Jugadores</th>
                <th>Presupuesto</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {(state?.rooms ?? []).map((r) => (
                <tr key={r.roomId} data-testid="sala-lista" data-sala={r.roomId}>
                  <td>{r.host}</td>
                  <td>{r.players}/2</td>
                  <td>{r.budget}</td>
                  <td>
                    <button
                      type="button"
                      data-testid={`unirse-${r.roomId}`}
                      disabled={busy || !lobby || r.host === me.alias}
                      onClick={() => lobby && enter(lobby.joinMatch(r.roomId))}
                    >
                      Unirse
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {state && state.rooms.length === 0 && <p>No hay salas esperando rival.</p>}
          {!state && <p data-testid="lobby-cargando">Cargando salas…</p>}
          <h2>Jugadores conectados</h2>
          <ul className="conectados" data-testid="conectados">
            {(state?.online ?? []).map((p) => (
              <li key={p.alias} data-testid="conectado">
                {p.alias}
                {p.inMatch && <span className="en-partida"> · en partida</span>}
              </li>
            ))}
          </ul>
        </section>
        <ChatPanel
          channel="lobby"
          messages={chat}
          rejection={chatRejection}
          onSend={(t) => lobby?.sendChat(t)}
        />
      </div>
      {/* Ola 1, carril C: clasificación (DEC-046) y unidades más usadas junto al historial (DEC-047). */}
      <RankingPanel api={backend.api} me={me} />
      <div className="lobby-creadores">
        <PublicationHistory api={backend.api} />
        <PopularUnits api={backend.api} />
      </div>
    </main>
  );
}

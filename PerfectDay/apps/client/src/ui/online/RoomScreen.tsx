/**
 * Sala de partida en línea (HU-026..HU-029): preparación por fases (aceptar/rechazar, ejército, mapa,
 * despliegue, listos) con tiempo límite, chat de partida y, desde EN_PARTIDA, la partida de F2 sobre
 * la misma sala. Cancelación o tiempo agotado: vuelta al lobby con aviso.
 */
import { useEffect, useMemo, useState } from "react";
import type { Catalog } from "@perfectday/content";
import { cellKey, type Cell } from "@perfectday/rules-core";
import type { ChatMessage, PrepState } from "@perfectday/protocol";
import { ARMY_ERROR_TEXT } from "../../game/armyPreview";
import {
  deploymentProblem,
  previewState,
  toggleCell,
  zoneCells,
  type Placement,
} from "../../game/deploy";
import { mapById } from "../../game/maps";
import { parseOptions, type MatchOptions } from "../../game/setup";
import type { GameConnection } from "../../net/GameConnection";
import type { CatalogProvider } from "../../game/catalogProvider";
import type { PrepConnection, RoomRejection } from "../../net/LobbyConnection";
import { useCatalog } from "../useCatalog";
import { MatchScreen } from "../MatchScreen";
import { ArmyBuilder } from "./ArmyBuilder";
import { ChatPanel } from "./ChatPanel";
import { DeployBoard } from "./DeployBoard";

const PHASE_TEXT: Record<PrepState["phase"], string> = {
  LOBBY: "Esperando rival",
  INVITADO: "Invitación",
  ACEPTADO: "Aceptada",
  EJERCITOS: "Ejércitos",
  MAPA: "Mapa",
  DESPLIEGUE: "Despliegue",
  LISTOS: "Listos",
  EN_PARTIDA: "En partida",
  TERMINADA: "Terminada",
};
const STEPS: readonly PrepState["phase"][] = [
  "LOBBY",
  "INVITADO",
  "EJERCITOS",
  "MAPA",
  "DESPLIEGUE",
  "LISTOS",
  "EN_PARTIDA",
];

interface Props {
  readonly prep: PrepConnection;
  /** Catálogo vigente; se recarga si la preparación anuncia otro `catalogHash` (DEC-036). */
  readonly catalogs: CatalogProvider;
  /** Vuelve al lobby con un aviso (cancelación, fin de partida…). */
  readonly onExit: (notice: string | null) => void;
}

/** Texto del aviso de cancelación según quién canceló (o el tiempo límite). */
export function cancelText(state: PrepState): string {
  const c = state.cancelled;
  if (!c) return "";
  if (c.by === "tiempo") return `Preparación cancelada: se agotó el tiempo (${c.reason}).`;
  if (c.by === state.me.side) return `Has cancelado la preparación (${c.reason}).`;
  return `${state.rival?.alias ?? "El rival"} canceló la preparación: ${c.reason}.`;
}

function Countdown({ deadline }: { readonly deadline: string | null }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!deadline) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [deadline]);
  if (!deadline) return null;
  const s = Math.max(0, Math.ceil((Date.parse(deadline) - now) / 1000));
  return (
    <span className={`plazo${s <= 10 ? " urgente" : ""}`} data-testid="plazo" data-segundos={s}>
      Tiempo restante: {Math.floor(s / 60)}:{String(s % 60).padStart(2, "0")}
    </span>
  );
}

export function RoomScreen({ prep, catalogs, onExit }: Props) {
  const [state, setState] = useState<PrepState | null>(() => prep.getState());
  // ESP-006: el catálogo de la instantánea de catálogo de la preparación (recarga si cambia el hash).
  const {
    catalog,
    hash: catalogHashNow,
    error: catalogError,
  } = useCatalog(catalogs, state?.catalogHash);
  const [chat, setChat] = useState<readonly ChatMessage[]>(() => [...prep.getChat()]);
  const [chatRejection, setChatRejection] = useState<RoomRejection | null>(null);
  const [rejection, setRejection] = useState<RoomRejection | null>(null);
  const [game, setGame] = useState<GameConnection | null>(() => prep.getGame());
  const [connected, setConnected] = useState(true);

  useEffect(() => {
    const off = prep.subscribe((u) => {
      switch (u.kind) {
        case "prep":
          setState(u.state);
          setRejection(null);
          break;
        case "chat":
          setChat([...prep.getChat()]);
          setChatRejection(null);
          break;
        case "rejected":
          if (u.rejection.type === "chat") setChatRejection(u.rejection);
          else setRejection(u.rejection);
          break;
        case "game":
          setGame(prep.getGame());
          break;
        case "connection":
          setConnected(u.connected);
          break;
      }
    });
    // Lo que llegó entre el primer render y la suscripción (p. ej. el saludo del rival) no se pierde: se relee
    // al suscribirse (TC-158; con la máquina cargada el mensaje caía en ese hueco).
    setState(prep.getState());
    setChat([...prep.getChat()]);
    setGame(prep.getGame());
    return off;
  }, [prep]);

  // Cancelación o tiempo agotado: ambos vuelven al lobby con el aviso (REQ-032).
  useEffect(() => {
    if (state?.cancelled && !game) {
      prep.leave();
      onExit(cancelText(state));
    }
  }, [state, game, prep, onExit]);

  const chatPanel = (
    <ChatPanel
      channel="partida"
      messages={chat}
      rejection={chatRejection}
      onSend={(text) => prep.send("chat", { text })}
    />
  );

  if (game) {
    const options: MatchOptions = { ...parseOptions(window.location.search), modo: "online" };
    return (
      <MatchScreen
        connection={game}
        options={options}
        vsAi={state?.rival?.isAi ?? false}
        extraPanel={chatPanel}
        onExit={() => {
          prep.leave();
          onExit("Partida terminada. ¿Otra?");
        }}
      />
    );
  }

  if (!state) return <p data-testid="sala-cargando">Entrando en la sala…</p>;

  const leaveNow = () => {
    prep.leave();
    onExit(null);
  };
  const cancel = () => {
    if (state.phase === "LOBBY" && !state.rival) leaveNow();
    else prep.send("cancel", {});
  };
  const stepIndex = STEPS.indexOf(state.phase === "ACEPTADO" ? "INVITADO" : state.phase);

  return (
    <main
      className="sala"
      data-testid="sala"
      data-fase={state.phase}
      data-codigo={state.code}
      data-catalogo={catalogHashNow}
    >
      <div className="sala-cabecera">
        <h2>
          Preparación · <span data-testid="fase">{PHASE_TEXT[state.phase]}</span>
        </h2>
        <Countdown deadline={state.deadline} />
        <button type="button" data-testid="cancelar-sala" onClick={cancel}>
          Cancelar partida
        </button>
      </div>
      <ol className="fases" data-testid="fases">
        {STEPS.map((p, i) => (
          <li
            key={p}
            className={i < stepIndex ? "hecha" : i === stepIndex ? "actual" : undefined}
            aria-current={i === stepIndex ? "step" : undefined}
          >
            {PHASE_TEXT[p]}
          </li>
        ))}
      </ol>
      {!connected && (
        <p className="aviso" data-testid="sala-desconectada">
          Conexión perdida: reconectando…
        </p>
      )}
      <Players state={state} />
      {catalogError && (
        <p className="aviso-error" role="alert" data-testid="error-catalogo">
          {catalogError}
        </p>
      )}
      {rejection && (
        <div
          className="aviso-rechazo"
          role="alert"
          data-testid="aviso-rechazo-sala"
          data-motivo={rejection.code}
        >
          <strong>
            Rechazado por el servidor (
            {rejection.code in ARMY_ERROR_TEXT
              ? ARMY_ERROR_TEXT[rejection.code as keyof typeof ARMY_ERROR_TEXT]
              : rejection.code}
            )
          </strong>
          : {rejection.message}
          <button type="button" onClick={() => setRejection(null)} aria-label="Cerrar aviso">
            ×
          </button>
        </div>
      )}
      <div className="sala-columnas">
        <div className="sala-fase">
          <PhasePanel state={state} prep={prep} catalog={catalog} />
        </div>
        <aside className="columna-paneles">{chatPanel}</aside>
      </div>
    </main>
  );
}

function Players({ state }: { readonly state: PrepState }) {
  const r = state.rival;
  const tick = (b: boolean) => (b ? "✔" : "…");
  return (
    <div className="jugadores" data-testid="jugadores">
      <p className={`bando-${state.me.side}`} data-testid="yo">
        <strong>{state.me.alias}</strong> (tú, bando {state.me.side}
        {state.me.isHost ? ", anfitrión" : ""}) · aceptado {tick(state.me.accepted)} · ejército{" "}
        {tick(state.me.army !== null)} · desplegado {tick(state.me.deployed)} · listo{" "}
        {tick(state.me.ready)}
      </p>
      {r ? (
        <p
          className={`bando-${state.me.side === "A" ? "B" : "A"}`}
          data-testid="rival"
          data-ia={r.isAi ? "true" : "false"}
        >
          <strong>{r.alias}</strong> {r.isAi ? "(IA)" : ""}
          {!r.connected && (
            <span className="aviso" data-testid="rival-desconectado">
              {" "}
              desconectado
            </span>
          )}{" "}
          · aceptado {tick(r.accepted)} · ejército {tick(r.armyReady)} · desplegado{" "}
          {tick(r.deployed)} · listo {tick(r.ready)}
        </p>
      ) : (
        <p data-testid="sin-rival">Todavía no hay rival.</p>
      )}
    </div>
  );
}

function PhasePanel({
  state,
  prep,
  catalog,
}: {
  readonly state: PrepState;
  readonly prep: PrepConnection;
  readonly catalog: Catalog;
}) {
  switch (state.phase) {
    case "LOBBY":
      return (
        <section className="panel" data-testid="esperando-rival">
          <h2>Esperando a un rival</h2>
          <p>
            {state.visibility === "privada"
              ? "Partida privada: comparte este código con tu rival."
              : "Partida pública: aparece en la lista del lobby. También puedes compartir el código."}
          </p>
          <code className="codigo" data-testid="codigo-partida">
            {state.code}
          </code>
        </section>
      );
    case "INVITADO":
    case "ACEPTADO":
      return (
        <section className="panel" data-testid="invitacion">
          <h2>{state.me.isHost ? "Un rival quiere jugar" : "Te has unido a la partida"}</h2>
          <p>
            Rival: <strong>{state.rival?.alias ?? "?"}</strong>. Presupuesto de ejército{" "}
            {state.rules.budget} puntos.
          </p>
          {state.me.accepted ? (
            <p data-testid="aceptado">Has aceptado: esperando al rival…</p>
          ) : (
            <div className="botones">
              <button type="button" data-testid="aceptar" onClick={() => prep.send("accept", {})}>
                Aceptar
              </button>
              <button type="button" data-testid="rechazar" onClick={() => prep.send("decline", {})}>
                Rechazar
              </button>
            </div>
          )}
        </section>
      );
    case "EJERCITOS":
      return (
        <ArmyBuilder
          catalog={catalog}
          rules={state.rules}
          submitted={state.me.army}
          submittedCost={state.me.armyCost}
          onSubmit={(army) => prep.send("submitArmy", { army })}
        />
      );
    case "MAPA":
      return <MapPicker state={state} prep={prep} />;
    case "DESPLIEGUE":
      return <DeployPanel state={state} prep={prep} catalog={catalog} />;
    case "LISTOS":
      return (
        <section className="panel" data-testid="listos">
          <h2>Todo preparado</h2>
          <p>
            Ejércitos y despliegues confirmados. La partida empieza cuando los dos estéis listos.
          </p>
          {state.me.ready ? (
            <p data-testid="esperando-listo">Listo: esperando al rival…</p>
          ) : (
            <button type="button" data-testid="listo" onClick={() => prep.send("ready", {})}>
              ¡Listo!
            </button>
          )}
        </section>
      );
    case "EN_PARTIDA":
      return <p data-testid="empezando">Empieza la partida…</p>;
    case "TERMINADA":
      return <p data-testid="terminada">La partida ha terminado.</p>;
  }
}

function MapPicker({ state, prep }: { readonly state: PrepState; readonly prep: PrepConnection }) {
  return (
    <section className="panel" data-testid="mapa">
      <h2>Mapa</h2>
      {state.me.isHost ? (
        <>
          <p>Como anfitrión, elige el campo de batalla:</p>
          <ul className="mapas">
            {state.availableMaps.map((m) => {
              const map = mapById(m.id);
              return (
                <li key={m.id}>
                  <button
                    type="button"
                    data-testid={`mapa-${m.id}`}
                    onClick={() => prep.send("chooseMap", { mapId: m.id })}
                  >
                    {m.name}
                  </button>{" "}
                  {map ? `${map.width}×${map.height}` : "(sin vista previa en este cliente)"}
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        <p data-testid="esperando-mapa">El anfitrión está eligiendo el mapa…</p>
      )}
    </section>
  );
}

function DeployPanel({
  state,
  prep,
  catalog,
}: {
  readonly state: PrepState;
  readonly prep: PrepConnection;
  readonly catalog: Catalog;
}) {
  const map = mapById(state.mapId);
  const army = state.me.army;
  const side = state.me.side;
  const [placement, setPlacement] = useState<Placement>(() => (army?.units ?? []).map(() => null));
  const zone = useMemo(() => (map ? zoneCells(map, catalog, side) : []), [map, catalog, side]);
  const taken = new Set(placement.filter((c): c is Cell => c !== null).map(cellKey));
  const free = zone.filter((c) => !taken.has(cellKey(c)));
  const vista = parseOptions(window.location.search).vista;
  if (!map || !army) {
    return (
      <section className="panel" data-testid="despliegue">
        <p>Falta el mapa ({state.mapId ?? "?"}) o el ejército para desplegar.</p>
        <button
          type="button"
          data-testid="despliegue-auto"
          onClick={() => prep.send("autoDeploy", {})}
        >
          Despliegue automático
        </button>
      </section>
    );
  }
  const problem = deploymentProblem(map, catalog, side, placement);
  const next = placement.findIndex((c) => c === null);
  const nextUnit = next >= 0 ? army.units[next] : undefined;
  return (
    <section
      className="panel"
      data-testid="despliegue"
      data-colocadas={placement.filter(Boolean).length}
    >
      <h2>Despliegue en {map.name}</h2>
      {state.me.deployed ? (
        <p data-testid="desplegado">
          Despliegue confirmado. El rival no lo verá hasta que los dos confirméis; esperando al
          rival…
        </p>
      ) : (
        <p>
          Haz clic en las casillas azules de tu zona (bando {side}) para colocar las unidades en
          orden; clic en una unidad colocada para retirarla.{" "}
          {nextUnit ? (
            <strong data-testid="siguiente-unidad">
              Siguiente: {catalog.units[nextUnit.unitId]?.name ?? nextUnit.unitId} ({next + 1}/
              {army.units.length})
            </strong>
          ) : (
            <strong>Todas colocadas.</strong>
          )}
        </p>
      )}
      <DeployBoard
        catalog={catalog}
        state={previewState(map, catalog, side, army, placement)}
        free={state.me.deployed ? [] : free}
        zone={zone}
        vista={vista}
        onCellClick={(c) => {
          if (!state.me.deployed) setPlacement((p) => toggleCell(map, catalog, side, p, c));
        }}
      />
      {!state.me.deployed && (
        <div className="botones">
          <button
            type="button"
            data-testid="confirmar-despliegue"
            disabled={problem !== null}
            title={problem ?? undefined}
            onClick={() =>
              prep.send("submitDeployment", {
                positions: placement
                  .filter((c): c is Cell => c !== null)
                  .map((c) => [c[0], c[1]] as [number, number]),
              })
            }
          >
            Confirmar despliegue
          </button>
          <button
            type="button"
            data-testid="despliegue-auto"
            onClick={() => prep.send("autoDeploy", {})}
          >
            Despliegue automático
          </button>
          <button
            type="button"
            data-testid="despliegue-limpiar"
            onClick={() => setPlacement(army.units.map(() => null))}
          >
            Quitar todas
          </button>
        </div>
      )}
    </section>
  );
}

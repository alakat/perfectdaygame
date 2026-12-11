import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import type { Me } from "@perfectday/protocol";
import {
  connectionOptions,
  loadContent,
  parseOptions,
  type MatchOptions,
  type Modo,
  withChallengeSeed,
} from "../game/setup";
import { detectOnline, type OnlineSetup } from "../net/backend";
import type { GameConnection } from "../net/GameConnection";
import type { PrepConnection } from "../net/LobbyConnection";
import { LocalConnection } from "../net/LocalConnection";
import { RemoteConnection, savedReconnectionToken, type RemoteJoin } from "../net/RemoteConnection";
import { AccountPanel } from "./online/AccountPanel";
import { OnlineLobby, type OnlineChoice } from "./OnlineLobby";
import { RetoPortada, RivalBanner } from "./RetoDiario"; // DEC-043, DEC-045
import { learnScreenFromSearch, type LearnScreen } from "../game/learn"; // DEC-051
import { GuiaTutorial, TutorialMenu } from "./Tutorial"; // DEC-052
import { PuzlesScreen } from "./Puzles"; // DEC-050
import { SendaScreen } from "./senda/SendaScreen"; // DEC-054
import { ServerHealth } from "./ServerHealth";
import { Portada } from "./Portada"; // EXP-CARTUCHO carril C

// Phaser solo se descarga al empezar una partida o el despliegue: la portada carga ligera.
const MatchScreen = lazy(() => import("./MatchScreen").then((m) => ({ default: m.MatchScreen })));
const LobbyScreen = lazy(() =>
  import("./online/LobbyScreen").then((m) => ({ default: m.LobbyScreen })),
);
const RoomScreen = lazy(() =>
  import("./online/RoomScreen").then((m) => ({ default: m.RoomScreen })),
);
const UnitEditorScreen = lazy(() =>
  import("./editor/UnitEditorScreen").then((m) => ({ default: m.UnitEditorScreen })),
);
const Enciclopedia = lazy(() =>
  import("./Enciclopedia").then((m) => ({ default: m.Enciclopedia })),
); // DEC-051
// ESP-012 §4.5, punto 4: página de pruebas de los componentes base, sin enlace desde la portada.
const PruebasUi = lazy(() => import("./base/PruebasUi").then((m) => ({ default: m.PruebasUi })));
const PRUEBAS_UI = new URLSearchParams(window.location.search).get("modo") === "pruebas-ui";

/** Pantalla en línea de F3 (con cuenta); F4 añade el editor de unidades. */
type OnlineScreen =
  // DEC-094: al volver del lobby o del editor (se llega a ellos desde la ventana «En línea»), esa ventana se reabre.
  | { readonly kind: "portada"; readonly enLinea?: boolean }
  | { readonly kind: "editor"; readonly from: "portada" | "lobby" }
  | { readonly kind: "lobby"; readonly notice: string | null }
  | { readonly kind: "sala"; readonly prep: PrepConnection };

type Account =
  | { readonly kind: "cargando" }
  | { readonly kind: "listo"; readonly setup: OnlineSetup; readonly me: Me | null };

export function App() {
  const [options, setOptions] = useState<MatchOptions | null>(() => {
    const q = new URLSearchParams(window.location.search);
    // DEC-051: ?modo=enciclopedia no es una partida, es una pantalla de «aprender».
    if (learnScreenFromSearch(window.location.search) || PRUEBAS_UI) return null;
    return q.has("modo") ? withChallengeSeed(parseOptions(window.location.search)) : null;
  });
  const [learn, setLearn] = useState<LearnScreen | null>(() =>
    learnScreenFromSearch(window.location.search),
  );
  const [account, setAccount] = useState<Account>({ kind: "cargando" });
  const [screen, setScreen] = useState<OnlineScreen>({ kind: "portada" });
  // Entrada en línea sin cuenta (servidor de F2): se conserva hasta integrar el carril S.
  const [legacy, setLegacy] = useState<RemoteJoin | null>(null);
  // EXP-CARTUCHO carril C: «Continuar senda» de la portada entra directamente en la senda guardada.
  const [continuarSenda, setContinuarSenda] = useState(false);

  useEffect(() => {
    let alive = true;
    void (async () => {
      const setup = await detectOnline(window.location.search);
      let me: Me | null = null;
      if (setup.kind === "f3") {
        try {
          me = await setup.backend.api.me();
        } catch {
          me = null;
        }
        // Tras recargar la pestaña se vuelve a la sala (preparación o partida) con el token guardado.
        const prep = me ? await setup.backend.resume() : null;
        if (alive && prep) setScreen({ kind: "sala", prep });
      } else if (setup.kind === "f2") {
        const token = savedReconnectionToken();
        if (alive && token) setLegacy({ kind: "reconnect", token });
      }
      if (alive) setAccount({ kind: "listo", setup, me });
    })();
    return () => {
      alive = false;
    };
  }, []);

  const start = (modo: Modo) =>
    setOptions(withChallengeSeed({ ...parseOptions(window.location.search), modo }));
  const startLegacy = (c: OnlineChoice) =>
    setLegacy(
      c.kind === "create"
        ? { kind: "create", playerName: c.playerName }
        : { kind: "join", playerName: c.playerName, roomId: c.roomId ?? "" },
    );
  const backToLobby = useCallback(
    (notice: string | null) => setScreen({ kind: "lobby", notice }),
    [],
  );

  const setup = account.kind === "listo" ? account.setup : null;
  const me = account.kind === "listo" ? account.me : null;

  let body;
  if (PRUEBAS_UI) {
    body = (
      <Suspense fallback={<p>Cargando pruebas…</p>}>
        <PruebasUi />
      </Suspense>
    );
  } else if (legacy) {
    body = <OnlineHost join={legacy} onExit={() => setLegacy(null)} />;
  } else if (options?.modo === "puzle") {
    body = <PuzlesScreen options={options} onExit={() => setOptions(null)} />; // DEC-050
  } else if (options?.modo === "senda") {
    body = (
      <SendaScreen
        options={options}
        continuar={continuarSenda}
        onExit={() => {
          setOptions(null);
          setContinuarSenda(false);
        }}
      />
    ); // DEC-054
  } else if (options) {
    body = <LocalHost options={options} onExit={() => setOptions(null)} />;
  } else if (learn?.kind === "tutorial") {
    // DEC-052: menú de lecciones; cada lección es una partida local guiada.
    body = (
      <TutorialMenu
        desconocida={learn.desconocida}
        onStart={(leccion) =>
          setOptions(
            withChallengeSeed({
              ...parseOptions(window.location.search),
              modo: "tutorial",
              leccion,
            }),
          )
        }
        onExit={() => setLearn(null)}
      />
    );
  } else if (learn?.kind === "enciclopedia") {
    // DEC-051: sin sesión; con servidor usa el catálogo vigente y, sin él, el embebido.
    body = (
      <Suspense fallback={<p>Cargando enciclopedia…</p>}>
        <Enciclopedia
          catalogs={setup?.kind === "f3" ? setup.catalogs : null}
          onExit={() => setLearn(null)}
        />
      </Suspense>
    );
  } else if (setup?.kind === "f3" && me && screen.kind === "lobby") {
    body = (
      <Suspense fallback={<p>Cargando lobby…</p>}>
        <LobbyScreen
          backend={setup.backend}
          me={me}
          notice={screen.notice}
          onEnterRoom={(prep) => setScreen({ kind: "sala", prep })}
          onExit={() => setScreen({ kind: "portada", enLinea: true })}
          onOpenEditor={() => setScreen({ kind: "editor", from: "lobby" })}
        />
      </Suspense>
    );
  } else if (setup?.kind === "f3" && me && screen.kind === "editor") {
    const from = screen.from;
    body = (
      <Suspense fallback={<p>Cargando editor…</p>}>
        <UnitEditorScreen
          api={setup.backend.api}
          catalogs={setup.catalogs}
          me={me}
          exitLabel={from === "lobby" ? "Volver al lobby" : "Volver a la portada"}
          onExit={() =>
            setScreen(
              from === "lobby"
                ? { kind: "lobby", notice: null }
                : { kind: "portada", enLinea: true },
            )
          }
        />
      </Suspense>
    );
  } else if (setup?.kind === "f3" && screen.kind === "sala") {
    body = (
      <Suspense fallback={<p>Cargando sala…</p>}>
        <RoomScreen prep={screen.prep} catalogs={setup.catalogs} onExit={backToLobby} />
      </Suspense>
    );
  } else {
    // DEC-094: pantalla de título «mesa de guerra» (antes, portada del carril C de DEC-086).
    const enLinea =
      account.kind === "cargando" ||
      setup?.kind === "f3" ||
      setup?.kind === "f2" ||
      setup?.kind === "error" ? (
        <>
          {account.kind === "cargando" && (
            <p data-testid="cuenta-cargando">Comprobando la cuenta…</p>
          )}
          {setup?.kind === "f3" && (
            <AccountPanel
              api={setup.backend.api}
              providers={setup.providers}
              me={me}
              onMe={(m) => setAccount({ kind: "listo", setup, me: m })}
              onEnterLobby={() => setScreen({ kind: "lobby", notice: null })}
              onOpenEditor={() => setScreen({ kind: "editor", from: "portada" })}
            />
          )}
          {setup?.kind === "f2" && <OnlineLobby onStart={startLegacy} />}
          {setup?.kind === "error" && (
            <p className="aviso-error" data-testid="online-no-disponible">
              Juego en línea no disponible: {setup.message}
            </p>
          )}
        </>
      ) : null;
    body = (
      <Portada
        onSenda={() => start("senda")}
        onContinuarSenda={() => {
          setContinuarSenda(true);
          start("senda");
        }}
        onPractica={() => start("practica")}
        onHotseat={() => start("hotseat")}
        onReto={() => start("reto")}
        onPuzles={() => start("puzle")}
        onTutorial={() => setLearn({ kind: "tutorial", desconocida: false })}
        onEnciclopedia={() => setLearn({ kind: "enciclopedia" })}
        reto={
          <RetoPortada
            dia={new URLSearchParams(window.location.search).get("dia")}
            onStart={() => start("reto")}
          />
        }
        enLinea={enLinea}
        abrirEnLinea={screen.kind === "portada" && screen.enLinea === true}
      />
    );
  }

  return (
    <div className="app">
      <header className="cabecera">
        {/* P-16: el logotipo en texto conserva la fuente pixelada (`--pd-fuente-logo`). */}
        <h1 className="logotipo">PerfectDay</h1>
        <ServerHealth />
      </header>
      {body}
    </div>
  );
}

function Board({
  conn,
  options,
  onExit,
}: {
  conn: GameConnection;
  options: MatchOptions;
  onExit: () => void;
}) {
  return (
    <Suspense fallback={<p>Cargando tablero…</p>}>
      <RivalBanner modo={options.modo} dia={options.dia ?? null} rival={options.rival ?? null} />
      <MatchScreen
        connection={conn}
        options={options}
        onExit={onExit}
        guide={
          options.modo === "tutorial" ? (
            <GuiaTutorial connection={conn} leccion={options.leccion} onExit={onExit} />
          ) : undefined
        }
      />
    </Suspense>
  );
}

/** Partida local (práctica u hot-seat): rules-core en el navegador. */
function LocalHost({ options, onExit }: { options: MatchOptions; onExit: () => void }) {
  const [conn, setConn] = useState<GameConnection | null>(null);
  useEffect(() => {
    const c = new LocalConnection(connectionOptions(options));
    setConn(c);
    return () => c.close();
  }, [options]);
  return conn ? <Board conn={conn} options={options} onExit={onExit} /> : null;
}

const connections = new WeakMap<RemoteJoin, { promise: Promise<RemoteConnection>; refs: number }>();

function acquire(join: RemoteJoin) {
  let e = connections.get(join);
  if (!e) {
    e = { promise: RemoteConnection.connect(loadContent().catalog, join), refs: 0 };
    connections.set(join, e);
  }
  e.refs += 1;
  return e;
}

function release(join: RemoteJoin) {
  const e = connections.get(join);
  if (!e) return;
  e.refs -= 1;
  setTimeout(() => {
    if (e.refs > 0) return; // StrictMode volvió a montar: se reutiliza
    connections.delete(join);
    void e.promise.then((c) => c.close()).catch(() => undefined);
  }, 0);
}

type OnlineStage =
  | { stage: "conectando" }
  | { stage: "esperando"; conn: RemoteConnection }
  | { stage: "jugando"; conn: RemoteConnection }
  | { stage: "error"; message: string };

/**
 * Partida en línea SIN cuenta contra un servidor de F2 (DEC-003, DEC-029). TEMPORAL: solo se ofrece
 * si el servidor no tiene la API de cuentas; desaparece al integrar el carril S (DEC-017).
 */
function OnlineHost({ join, onExit }: { join: RemoteJoin; onExit: () => void }) {
  const [s, setS] = useState<OnlineStage>({ stage: "conectando" });
  useEffect(() => {
    // Una sola conexión por entrada aunque StrictMode monte el efecto dos veces (si no, la segunda
    // choca con la sala ya llena: "room is locked"); se cierra solo si el desmontaje es real.
    let cancelled = false;
    const entry = acquire(join);
    entry.promise
      .then((c) => {
        if (cancelled) return;
        setS({ stage: "esperando", conn: c });
        return c.ready.then(() => {
          if (!cancelled) setS({ stage: "jugando", conn: c });
        });
      })
      .catch((e: unknown) => {
        if (!cancelled)
          setS({ stage: "error", message: e instanceof Error ? e.message : String(e) });
      });
    return () => {
      cancelled = true;
      release(join);
    };
  }, [join]);

  const options: MatchOptions = { ...parseOptions(window.location.search), modo: "online" };
  switch (s.stage) {
    case "conectando":
      return <p data-testid="conectando">Conectando con el servidor…</p>;
    case "error":
      return (
        <div className="error-online" role="alert" data-testid="error-online">
          <p>No se pudo entrar en la partida: {s.message}</p>
          <button type="button" onClick={onExit}>
            Volver
          </button>
        </div>
      );
    case "esperando":
      return (
        <div className="esperando" data-testid="esperando-rival">
          <p>Esperando a un rival. Comparte este código:</p>
          <code data-testid="codigo-partida">{s.conn.roomId}</code>
          <button type="button" onClick={onExit}>
            Cancelar
          </button>
        </div>
      );
    case "jugando":
      return <Board conn={s.conn} options={options} onExit={onExit} />;
  }
}

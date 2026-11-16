import { lazy, Suspense, useEffect, useState } from "react";
import { connectionOptions, parseOptions, type MatchOptions, type Modo } from "../game/setup";
import type { GameConnection } from "../net/GameConnection";
import { LocalConnection } from "../net/LocalConnection";
import { ServerHealth } from "./ServerHealth";

// Phaser solo se descarga al empezar una partida: la portada carga ligera.
const MatchScreen = lazy(() => import("./MatchScreen").then((m) => ({ default: m.MatchScreen })));

export function App() {
  const [options, setOptions] = useState<MatchOptions | null>(() => {
    const q = new URLSearchParams(window.location.search);
    return q.has("modo") ? parseOptions(window.location.search) : null;
  });

  const start = (modo: Modo) => setOptions({ ...parseOptions(window.location.search), modo });

  return (
    <div className="app">
      <header className="cabecera">
        <h1>PerfectDay</h1>
        <ServerHealth />
      </header>
      {options ? (
        <MatchHost options={options} onExit={() => setOptions(null)} />
      ) : (
        <main className="inicio" data-testid="inicio">
          <p>Remake táctico con línea de tiempo. Elige un modo de juego local:</p>
          <div className="botones">
            <button type="button" data-testid="iniciar-practica" onClick={() => start("practica")}>
              Práctica contra la IA
            </button>
            <button type="button" data-testid="iniciar-hotseat" onClick={() => start("hotseat")}>
              Hot-seat (dos jugadores en este navegador)
            </button>
          </div>
        </main>
      )}
    </div>
  );
}

/** Crea la conexión (local por ahora; remota en T2.2) y la cierra al salir. */
function MatchHost({ options, onExit }: { options: MatchOptions; onExit: () => void }) {
  const [conn, setConn] = useState<GameConnection | null>(null);
  useEffect(() => {
    const c = new LocalConnection(connectionOptions(options));
    setConn(c);
    return () => c.close();
  }, [options]);
  return conn ? (
    <Suspense fallback={<p>Cargando tablero…</p>}>
      <MatchScreen connection={conn} options={options} onExit={onExit} />
    </Suspense>
  ) : null;
}

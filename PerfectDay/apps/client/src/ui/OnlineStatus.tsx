import { useEffect, useReducer } from "react";
import type { RemoteConnection } from "../net/RemoteConnection";
import { nombreBando } from "../game/textosCombate"; // A-14 (ola 6)

/** Estado de la partida en línea: nombres, bando propio y aviso de desconexión (HU-023). */
export function OnlineStatus({ connection }: { connection: RemoteConnection }) {
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  useEffect(() => connection.onMeta(refresh), [connection]);
  const rival = connection.side === "A" ? "B" : "A";
  const p = connection.presence.get(rival);
  return (
    <div className="estado-online" data-testid="estado-online">
      <span data-testid="mi-bando">
        {connection.playerName} · {connection.side ? nombreBando(connection.side) : "sin bando"}
      </span>
      {!connection.connected && (
        <span className="aviso" data-testid="yo-desconectado">
          Conexión perdida: reconectando…
        </span>
      )}
      {p && !p.connected && (
        <span className="aviso" data-testid="rival-desconectado">
          {p.playerName ?? "El rival"} se ha desconectado: esperando a que vuelva
        </span>
      )}
      {p?.connected && <span data-testid="rival">rival: {p.playerName ?? rival}</span>}
    </div>
  );
}

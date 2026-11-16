import { useState } from "react";

export interface OnlineChoice {
  readonly kind: "create" | "join";
  readonly playerName: string;
  readonly roomId?: string;
}

/** Entrada a partida en línea sin cuentas (OAuth llega en F3, DEC-017): nombre + crear o unirse con código. */
export function OnlineLobby({ onStart }: { onStart: (c: OnlineChoice) => void }) {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const nameOk = name.trim().length > 0;
  return (
    <section className="online" data-testid="online">
      <h2>En línea (1 contra 1)</h2>
      <label>
        Tu nombre{" "}
        <input
          data-testid="nombre"
          value={name}
          maxLength={24}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <div className="botones">
        <button
          type="button"
          data-testid="crear-online"
          disabled={!nameOk}
          onClick={() => onStart({ kind: "create", playerName: name.trim() })}
        >
          Crear partida
        </button>
        <input
          data-testid="codigo-sala"
          placeholder="código de la partida"
          value={code}
          onChange={(e) => setCode(e.target.value.trim())}
        />
        <button
          type="button"
          data-testid="unirse-online"
          disabled={!nameOk || code.length === 0}
          onClick={() => onStart({ kind: "join", playerName: name.trim(), roomId: code })}
        >
          Unirse
        </button>
      </div>
    </section>
  );
}

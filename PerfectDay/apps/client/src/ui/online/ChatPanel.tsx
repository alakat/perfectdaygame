/** Chat de lobby o de partida (HU-029): mensajes en orden, envío y aviso de rechazo al emisor. */
import { useEffect, useRef, useState } from "react";
import type { ChatMessage } from "@perfectday/protocol";

interface Props {
  readonly channel: ChatMessage["channel"];
  readonly messages: readonly ChatMessage[];
  readonly onSend: (text: string) => void;
  /** Último rechazo de un mensaje propio (longitud, frecuencia…). */
  readonly rejection: { readonly code: string; readonly message: string } | null;
}

const MAX = 200;

export function ChatPanel({ channel, messages, onSend, rejection }: Props) {
  const [text, setText] = useState("");
  const box = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = box.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);
  const send = () => {
    onSend(text);
    setText("");
  };
  return (
    <section className="panel chat" data-testid={`chat-${channel}`}>
      <h2>{channel === "lobby" ? "Chat del lobby" : "Chat de la partida"}</h2>
      <ol className="chat-lista" ref={box} aria-live="polite">
        {messages.map((m, i) => (
          <li key={i} data-testid="chat-mensaje">
            <span className="chat-hora">{m.at.slice(11, 16)}</span> <strong>{m.from}:</strong>{" "}
            {m.text}
          </li>
        ))}
        {messages.length === 0 && <li className="chat-vacio">Sin mensajes todavía.</li>}
      </ol>
      <form
        className="chat-form"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <input
          data-testid={`chat-${channel}-texto`}
          aria-label="Mensaje"
          placeholder="Escribe un mensaje…"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button type="submit" data-testid={`chat-${channel}-enviar`}>
          Enviar
        </button>
      </form>
      {text.length > MAX && (
        <p className="chat-aviso">
          {text.length}/{MAX} caracteres: demasiado largo
        </p>
      )}
      {rejection && (
        <p
          className="chat-aviso"
          role="alert"
          data-testid="chat-rechazo"
          data-motivo={rejection.code}
        >
          Mensaje no enviado ({rejection.code}): {rejection.message}
        </p>
      )}
    </section>
  );
}

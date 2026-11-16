/**
 * Notificaciones breves de combate (HU-037, REQ-064): aparecen sobre el tablero y se van solas.
 * No son modales: no capturan el ratón ni detienen la partida.
 */
import { useEffect, useRef, useState } from "react";
import type { LogLine } from "../game/combatLog";

interface Toast {
  readonly id: number;
  readonly line: LogLine;
}

const VISIBLE_MS = 3000;
const MAX_TOASTS = 3;

export function Notifications({ lines }: { readonly lines: readonly LogLine[] }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const seen = useRef<LogLine | undefined>(lines.at(-1));
  const nextId = useRef(0);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const all = timers.current;
    return () => {
      for (const t of all) clearTimeout(t);
      all.clear();
    };
  }, []);

  useEffect(() => {
    // El registro se recorta a sus últimas líneas: lo nuevo es lo posterior a la última línea vista.
    const at = seen.current ? lines.lastIndexOf(seen.current) : -1;
    const fresh = at >= 0 ? lines.slice(at + 1) : lines.slice(-MAX_TOASTS);
    seen.current = lines.at(-1);
    const shown = fresh.filter((l) => l.tone === "combate" || l.tone === "muerte");
    if (shown.length === 0) return;
    const added = shown.map((line) => ({ id: nextId.current++, line }));
    setToasts((t) => [...t, ...added].slice(-MAX_TOASTS));
    const ids = new Set(added.map((a) => a.id));
    const timer = setTimeout(() => {
      timers.current.delete(timer);
      setToasts((t) => t.filter((x) => !ids.has(x.id)));
    }, VISIBLE_MS);
    timers.current.add(timer);
  }, [lines]);

  return (
    <div className="notificaciones" aria-live="polite" data-testid="notificaciones">
      {toasts.map((t) => (
        <p key={t.id} className={`notificacion tono-${t.line.tone}`} data-testid="notificacion">
          {t.line.text}
        </p>
      ))}
    </div>
  );
}

/** Registro de combate textual no bloqueante (HU-037): se desplaza solo, sin modales; detalle de tiradas. */
import { useEffect, useRef } from "react";
import type { LogLine } from "../game/combatLog";

export function CombatLog({ lines }: { readonly lines: readonly LogLine[] }) {
  const box = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = box.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines]);
  return (
    <section className="panel">
      <h2>Registro de combate</h2>
      <ol className="registro" data-testid="registro-combate" ref={box} aria-live="polite">
        {lines.map((l, i) => (
          <li key={i} className={`tono-${l.tone}`} data-testid="registro-linea" data-tono={l.tone}>
            {l.text}
            {l.detail && (
              <span className="registro-detalle" data-testid="registro-detalle">
                {l.detail}
              </span>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}

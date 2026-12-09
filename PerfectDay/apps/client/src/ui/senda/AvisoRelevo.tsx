/**
 * Ola 4, A-19 (DEC-113 propuesta): aviso del relevo entre asaltos, anclado a la ventana del rival del despliegue:
 * la parada sigue, qué se arrastra y cuándo se cobra el premio. Textos de `game/senda/relevo.ts`.
 */
import type { RunState, SendaCtx } from "@perfectday/senda";
import { textosRelevo } from "../../game/senda/relevo";
import { Icono } from "../base/Icono";
import "./ola4-senda.css";

export function AvisoRelevo({ ctx, run }: { readonly ctx: SendaCtx; readonly run: RunState }) {
  const p = run.pendiente;
  if (p?.fase !== "despliegue") return null;
  const t = textosRelevo(ctx, run, p);
  if (!t) return null;
  return (
    <section className="o4-relevo" data-testid="senda-relevo" data-asalto={p.asalto}>
      <h3>
        <Icono id="ui.senda.asalto" size={18} /> {t.titulo}
      </h3>
      <p data-testid="senda-relevo-sigue">{t.sigue}</p>
      <p className="o4-relevo-rotulo">Se arrastra al siguiente asalto:</p>
      <ul>
        {t.arrastra.map((a) => (
          <li key={a.id} data-testid={`senda-relevo-${a.id}`}>
            {a.texto}
          </li>
        ))}
      </ul>
      <p className="o4-relevo-premio" data-testid="senda-relevo-premio">
        {t.premio}
      </p>
    </section>
  );
}

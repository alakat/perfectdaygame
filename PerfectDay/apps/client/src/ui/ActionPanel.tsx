/** Unidad activa y botones de acción (armas/hechizos, Mover, Esperar, Terminar, «¡A por ellos!»). */
import type { Catalog } from "@perfectday/content";
import type { Intent, MatchState } from "@perfectday/rules-core";
import { chargeHint } from "../game/chargeHint";
import type { CostAction } from "../game/costBar";
import { activeUnit, unitActions, type Selection } from "../game/selection";

interface Props {
  readonly state: MatchState;
  readonly catalog: Catalog;
  readonly myTurn: boolean;
  readonly busy: boolean;
  readonly selection: Selection;
  readonly onSelect: (s: Selection) => void;
  readonly onSend: (i: Intent) => void;
  /** Acciones del jugador y de la IA desde esta pantalla (un movimiento en borrador cuenta al hacerlo). */
  readonly sent: number;
  /** DEC-053: intenciones enviadas de verdad a la conexión (el borrador cuenta al confirmarse). */
  readonly confirmed?: number;
  /** DEC-053: hay un movimiento en borrador pendiente de confirmar. */
  readonly draft?: boolean;
  readonly onUndo?: () => void;
  readonly autoplay: boolean;
  readonly onAutoplay: (v: boolean) => void;
  readonly onAiStep: () => void;
  /** Acción señalada con el ratón o el foco (previsualización en la barra de coste, HU-034). */
  readonly onPreview?: (a: CostAction | null) => void;
}

const isSel = (a: Selection, b: Selection) =>
  a.kind === b.kind &&
  (a.kind !== "arma" || (b.kind === "arma" && a.actionId === b.actionId)) &&
  (a.kind !== "hechizo" || (b.kind === "hechizo" && a.spellId === b.spellId));

export function ActionPanel(p: Props) {
  const u = activeUnit(p.state);
  const disabled = !p.myTurn || p.busy || !u;
  const actions = u ? unitActions(p.catalog, u) : [];
  const a = p.state.active;
  const pick = (s: Selection) => p.onSelect(isSel(p.selection, s) ? { kind: "ninguna" } : s);
  const hover = (a: CostAction) => ({
    onMouseEnter: () => p.onPreview?.(a),
    onMouseLeave: () => p.onPreview?.(null),
    onFocus: () => p.onPreview?.(a),
    onBlur: () => p.onPreview?.(null),
  });

  return (
    <section
      className="panel"
      data-testid="panel-acciones"
      data-intenciones-enviadas={p.sent}
      data-intenciones-confirmadas={p.confirmed ?? p.sent}
      data-borrador={p.draft ? "true" : "false"}
    >
      <h2>Unidad activa</h2>
      {u ? (
        <p
          className={`unidad-activa bando-${u.side}`}
          data-testid="unidad-activa"
          data-unidad={u.id}
          data-pos={`${u.pos[0]},${u.pos[1]}`}
        >
          <strong>
            {u.name} {u.id}
          </strong>{" "}
          · bando {u.side} · PV {u.maxPv - u.damage}/{u.maxPv} · PM {u.pm} · ({u.pos[0]},{u.pos[1]})
          {a && a.turnTime > 0 && <> · {a.turnTime} UT acumuladas</>}
        </p>
      ) : (
        <p data-testid="unidad-activa">Sin activación en curso</p>
      )}
      <div className="botones">
        <button
          type="button"
          data-testid="accion-mover"
          aria-pressed={p.selection.kind === "mover"}
          disabled={disabled || (a?.moved === true && a.chargeSteps === 0)}
          onClick={() => pick({ kind: "mover" })}
          {...hover({ kind: "mover" })}
        >
          Mover
        </button>
        {p.draft && (
          <button
            type="button"
            data-testid="deshacer"
            className="deshacer"
            disabled={p.busy}
            title="Devuelve la unidad a donde estaba: el movimiento aún no se ha enviado"
            onClick={p.onUndo}
          >
            Deshacer
          </button>
        )}
        {actions.map((act) => {
          const sel: Selection =
            act.kind === "arma"
              ? { kind: "arma", actionId: act.id }
              : { kind: "hechizo", spellId: act.id };
          return (
            <button
              key={act.id}
              type="button"
              data-testid={`accion-${act.id}`}
              aria-pressed={isSel(p.selection, sel)}
              disabled={disabled}
              onClick={() => pick(sel)}
              {...hover(
                act.kind === "arma"
                  ? { kind: "arma", actionId: act.id }
                  : { kind: "hechizo", spellId: act.id },
              )}
              title={
                act.prepared ? "Ataque preparado: se resuelve más tarde en la pila" : undefined
              }
            >
              {act.name}
              {act.prepared && " ⏳"}
              {act.kind === "hechizo" && ` (${act.pmCost} PM)`}
            </button>
          );
        })}
        <button
          type="button"
          data-testid="accion-esperar"
          disabled={disabled}
          onClick={() => u && p.onSend({ type: "Wait", unitId: u.id })}
          {...hover({ kind: "esperar" })}
        >
          Esperar
        </button>
        <button
          type="button"
          data-testid="accion-terminar"
          disabled={disabled}
          onClick={() => u && p.onSend({ type: "EndActivation", unitId: u.id })}
          {...hover({ kind: "terminar" })}
        >
          Terminar
        </button>
        <button
          type="button"
          data-testid="accion-cargar"
          disabled={disabled}
          onClick={() => u && p.onSend({ type: "Charge", unitId: u.id })}
          {...hover({ kind: "cargar" })}
          title={chargeHint(p.catalog, a?.chargeTries ?? 0)}
        >
          ¡A por ellos!
        </button>
      </div>
      <div className="botones dev">
        <button type="button" data-testid="ia-paso" disabled={disabled} onClick={p.onAiStep}>
          Jugada de la IA
        </button>
        <label>
          <input
            type="checkbox"
            data-testid="ia-por-mi"
            checked={p.autoplay}
            onChange={(e) => p.onAutoplay(e.target.checked)}
          />{" "}
          IA juega por mí
        </label>
      </div>
    </section>
  );
}

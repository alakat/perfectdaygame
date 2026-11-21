/**
 * Barra de acciones bajo el tablero (DEC-077; ESP-011 §5.1): un botón por acción con icono, nombre,
 * coste en UT y una línea de detalle; la que no está disponible se ve apagada con el motivo debajo,
 * nunca oculta. Conmutadores de zona de peligro (DEC-042), deshacer (DEC-053) e «IA juega por mí».
 * Un arma sin objetivo al alcance se puede elegir igualmente para ver su alcance en el tablero.
 */
import type { Catalog } from "@perfectday/content";
import type { Intent, MatchState } from "@perfectday/rules-core";
import { chargeHint } from "../game/chargeHint";
import type { CostAction } from "../game/costBar";
import { activeUnit, type Selection } from "../game/selection";
import { accionesDe, type AccionVista } from "./combate/acciones";
import { Ayuda } from "./base/Ayuda";
import { Icono } from "./base/Icono";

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
  /** DEC-042: zona de peligro (conmutador y número de casillas pintadas). */
  readonly threatOn?: boolean;
  readonly threatCells?: number;
  readonly onThreat?: () => void;
}

const isSel = (a: Selection, b: Selection) =>
  a.kind === b.kind &&
  (a.kind !== "arma" || (b.kind === "arma" && a.actionId === b.actionId)) &&
  (a.kind !== "hechizo" || (b.kind === "hechizo" && a.spellId === b.spellId));

const costOf = (v: AccionVista): CostAction => {
  switch (v.kind) {
    case "arma":
      return { kind: "arma", actionId: v.id };
    case "hechizo":
      return { kind: "hechizo", spellId: v.id };
    default:
      return { kind: v.kind };
  }
};

export function ActionPanel(p: Props) {
  const u = activeUnit(p.state);
  const disabled = !p.myTurn || p.busy || !u;
  const a = p.state.active;
  const pick = (s: Selection) => p.onSelect(isSel(p.selection, s) ? { kind: "ninguna" } : s);
  const hover = (c: CostAction) => ({
    onMouseEnter: () => p.onPreview?.(c),
    onMouseLeave: () => p.onPreview?.(null),
    onFocus: () => p.onPreview?.(c),
    onBlur: () => p.onPreview?.(null),
  });
  const vistas = u ? accionesDe(p.state, p.catalog, u) : [];
  const general = !u ? "Sin activación en curso" : !p.myTurn ? "No es tu turno" : null;

  const boton = (v: AccionVista) => {
    const sel: Selection | null =
      v.kind === "arma"
        ? { kind: "arma", actionId: v.id }
        : v.kind === "hechizo"
          ? { kind: "hechizo", spellId: v.id }
          : v.kind === "mover"
            ? { kind: "mover" }
            : null;
    const onClick = () => {
      if (sel) return pick(sel);
      if (!u) return;
      if (v.kind === "esperar") p.onSend({ type: "Wait", unitId: u.id });
      else if (v.kind === "terminar") p.onSend({ type: "EndActivation", unitId: u.id });
      else if (v.kind === "cargar") p.onSend({ type: "Charge", unitId: u.id });
    };
    // Mover sin poder moverse se desactiva (como siempre); las demás no disponibles se apagan con su
    // motivo (asociado con `aria-describedby`), pero se pueden elegir: un arma sin objetivo enseña su
    // alcance y el núcleo decide.
    const off = disabled || (v.kind === "mover" && a?.moved === true && a.chargeSteps === 0);
    const motivo = v.motivo ?? (disabled ? general : null);
    const prepared = v.kind === "arma" && /preparación/.test(v.detalle);
    return (
      <div
        key={v.id}
        className={`accion${motivo ? " accion--apagada" : ""}`}
        data-accion={v.id}
        data-disponible={motivo ? "false" : "true"}
      >
        <button
          type="button"
          data-testid={`accion-${v.id}`}
          aria-pressed={sel ? isSel(p.selection, sel) : undefined}
          aria-describedby={motivo ? `motivo-${v.id}` : undefined}
          disabled={off}
          onClick={onClick}
          {...hover(costOf(v))}
          title={
            v.kind === "cargar"
              ? chargeHint(p.catalog, a?.chargeTries ?? 0)
              : prepared
                ? "Ataque preparado: se resuelve más tarde en la pila"
                : undefined
          }
        >
          <Icono id={v.icono} size={22} />
          <span className="accion-nombre">{v.nombre}</span>
          <span className="accion-ut">
            <Icono id="ui.tiempo.ut" size={12} />
            {v.ut} UT
          </span>
          <span className="accion-detalle">
            {prepared && <Icono id="ui.tiempo.carga" size={12} />}
            {v.detalle}
          </span>
        </button>
        {motivo && (
          <span
            className="accion-motivo"
            id={`motivo-${v.id}`}
            data-testid={`accion-motivo-${v.id}`}
          >
            {motivo}
          </span>
        )}
      </div>
    );
  };

  return (
    <section
      className="panel barra-acciones"
      data-testid="panel-acciones"
      data-intenciones-enviadas={p.sent}
      data-intenciones-confirmadas={p.confirmed ?? p.sent}
      data-borrador={p.draft ? "true" : "false"}
    >
      <div className="barra-acciones-cabecera">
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
            · bando {u.side} · PV {u.maxPv - u.damage}/{u.maxPv} · PM {u.pm} · ({u.pos[0]},
            {u.pos[1]}){a && a.turnTime > 0 && <> · {a.turnTime} UT acumuladas</>}
          </p>
        ) : (
          <p data-testid="unidad-activa">Sin activación en curso</p>
        )}
        <div className="conmutadores">
          {p.onThreat && (
            <Ayuda id="ui.combate.peligro">
              <button
                type="button"
                className="conmutador"
                data-testid="zona-peligro"
                aria-pressed={p.threatOn === true}
                aria-keyshortcuts="P"
                title="Casillas que el enemigo puede atacar (tecla P)"
                data-casillas={p.threatCells ?? 0}
                onClick={p.onThreat}
              >
                <Icono id="ui.combate.peligro" size={16} /> Zona de peligro (P)
              </button>
            </Ayuda>
          )}
          <button type="button" data-testid="ia-paso" disabled={disabled} onClick={p.onAiStep}>
            Jugada de la IA
          </button>
          <label className="conmutador-ia">
            <input
              type="checkbox"
              data-testid="ia-por-mi"
              checked={p.autoplay}
              onChange={(e) => p.onAutoplay(e.target.checked)}
            />{" "}
            IA juega por mí
          </label>
        </div>
      </div>
      <div className="acciones">
        {vistas.slice(0, 1).map(boton)}
        {p.draft && (
          <div className="accion">
            <button
              type="button"
              data-testid="deshacer"
              className="deshacer"
              disabled={p.busy}
              title="Devuelve la unidad a donde estaba: el movimiento aún no se ha enviado"
              onClick={p.onUndo}
            >
              <Icono id="ui.accion.flecha" size={22} />
              <span className="accion-nombre">Deshacer</span>
              <span className="accion-detalle">el movimiento</span>
            </button>
          </div>
        )}
        {vistas.slice(1).map(boton)}
      </div>
    </section>
  );
}

/**
 * Barra de acciones bajo el tablero (DEC-077; ESP-011 §5.1): un botón por acción con icono, nombre,
 * coste en UT y una línea de detalle; la que no está disponible se ve apagada con el motivo debajo,
 * nunca oculta. Conmutadores de zona de peligro (DEC-042), deshacer (DEC-053) e «IA juega por mí».
 * Un arma sin objetivo al alcance se puede elegir igualmente para ver su alcance en el tablero.
 * DEC-077 (U3-01; ESP-011 §7): atajos 1 a 6 (acciones, en su orden), Intro (terminar) y Z (deshacer);
 * ninguno actúa escribiendo en un campo de texto.
 * EXP-CARTUCHO (DEC-086, regla 5): `partes="acciones"` pinta solo el menú contextual (quién juega y la lista de
 * acciones: icono, nombre y coste en UT, apagadas con su motivo) y registra los atajos; `partes="conmutadores"`
 * pinta solo los conmutadores (zona de peligro, jugada de la IA, IA juega por mí) para la barra superior.
 */
import { useEffect, useRef } from "react";
import type { Catalog } from "@perfectday/content";
import type { Intent, MatchState, PreviewSources } from "@perfectday/rules-core";
import { chargeHint } from "../game/chargeHint";
import type { CostAction } from "../game/costBar";
import { activeUnit, type Selection } from "../game/selection";
import { accionesDe, type AccionVista } from "./combate/acciones";
import { nombreBando } from "../game/textosCombate"; // A-14 (ola 6)
import { atajoLibre, controlConIntro } from "./combate/atajos";
import { Ayuda } from "./base/Ayuda";
import { Icono } from "./base/Icono";
import { ICONO_DANO } from "../game/prevision"; // D-8
import { estadosDeUnidad } from "../game/estados"; // P-17
import { EstadosUnidad } from "./combate/EstadosUnidad"; // P-17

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
  /**
   * U3-01: Intro con el cursor de casilla del tablero activo; devuelve true si lo ha consumido (elige la
   * casilla) y entonces Intro no termina la activación.
   */
  readonly onIntro?: () => boolean;
  /** D-8: unidad señalada: cada arma o hechizo enseña su daño contra ella (sin ella, el de referencia). */
  readonly objetivoId?: string | null;
  /** D-8: orígenes de La Senda para la previsión (DEC-095). */
  readonly fuentes?: PreviewSources | undefined;
  /** EXP-CARTUCHO: qué parte pintar (por defecto, todo como antes). */
  readonly partes?: "todo" | "acciones" | "conmutadores";
}

/** Atajos numéricos: las seis primeras acciones de la barra, en su orden. */
const TECLAS = 6;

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
  const vistas = u ? accionesDe(p.state, p.catalog, u, p.objetivoId ?? null, p.fuentes) : [];
  const general = !u ? "Sin activación en curso" : !p.myTurn ? "No es tu turno" : null;

  const seleccionDe = (v: AccionVista): Selection | null =>
    v.kind === "arma"
      ? { kind: "arma", actionId: v.id }
      : v.kind === "hechizo"
        ? { kind: "hechizo", spellId: v.id }
        : v.kind === "mover"
          ? { kind: "mover" }
          : null;
  const ejecutar = (v: AccionVista) => {
    const sel = seleccionDe(v);
    if (sel) return pick(sel);
    if (!u) return;
    if (v.kind === "esperar") p.onSend({ type: "Wait", unitId: u.id });
    else if (v.kind === "terminar") p.onSend({ type: "EndActivation", unitId: u.id });
    else if (v.kind === "cargar") p.onSend({ type: "Charge", unitId: u.id });
  };
  // Mover sin poder moverse se desactiva (como siempre); las demás no disponibles se apagan con su
  // motivo (asociado con `aria-describedby`), pero se pueden elegir: un arma sin objetivo enseña su
  // alcance y el núcleo decide.
  const desactivada = (v: AccionVista) =>
    disabled || (v.kind === "mover" && a?.moved === true && a.chargeSteps === 0);

  // U3-01: atajos de teclado. El manejador se renueva en cada render (lee la barra vigente); el
  // listener de la ventana se registra una sola vez.
  const atajos = useRef<(ev: KeyboardEvent) => void>(() => undefined);
  atajos.current = (ev: KeyboardEvent) => {
    if (!atajoLibre(ev)) return;
    if (/^[1-6]$/.test(ev.key)) {
      const v = vistas[Number(ev.key) - 1];
      if (!v || desactivada(v)) return;
      ev.preventDefault();
      ejecutar(v);
    } else if (ev.key === "Enter") {
      // Con el foco en un botón, Intro lo pulsa a él.
      if (controlConIntro(ev.target)) return;
      if (p.onIntro?.()) {
        ev.preventDefault();
        return;
      }
      const t = vistas.find((x) => x.kind === "terminar");
      if (!t || desactivada(t)) return;
      ev.preventDefault();
      ejecutar(t);
    } else if (ev.key === "z" || ev.key === "Z") {
      if (!p.draft || p.busy || !p.onUndo) return;
      ev.preventDefault();
      p.onUndo();
    }
  };
  const partes = p.partes ?? "todo";
  useEffect(() => {
    if (partes === "conmutadores") return; // los atajos los registra la parte de las acciones
    const onKey = (ev: KeyboardEvent) => atajos.current(ev);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [partes]);

  const boton = (v: AccionVista, i: number) => {
    const sel = seleccionDe(v);
    const onClick = () => ejecutar(v);
    const off = desactivada(v);
    const teclas = [
      ...(i < TECLAS ? [String(i + 1)] : []),
      ...(v.kind === "terminar" ? ["Enter"] : []),
    ].join(" ");
    const motivo = v.motivo ?? (disabled ? general : null);
    const prepared = v.kind === "arma" && /preparación/.test(v.detalle);
    return (
      <div
        key={v.id}
        className={`accion${motivo ? " accion--apagada" : ""}`}
        data-accion={v.id}
        data-tipo={v.kind}
        data-disponible={motivo ? "false" : "true"}
      >
        <button
          type="button"
          data-testid={`accion-${v.id}`}
          aria-pressed={sel ? isSel(p.selection, sel) : undefined}
          aria-describedby={motivo ? `motivo-${v.id}` : undefined}
          aria-keyshortcuts={teclas || undefined}
          disabled={off}
          onClick={onClick}
          {...hover(costOf(v))}
          title={
            // A-13 (ola 6): Esperar, Terminar y «¡A por ellos!» explican su diferencia y lo que se juega.
            v.ayuda ??
            (v.kind === "cargar"
              ? chargeHint(p.catalog, a?.chargeTries ?? 0)
              : prepared
                ? "Ataque preparado: se resuelve más tarde en la pila"
                : undefined)
          }
        >
          {i < TECLAS && (
            <span className="accion-tecla" aria-hidden="true">
              {i + 1}
            </span>
          )}
          <Icono id={v.icono} size={22} />
          <span className="accion-nombre">{v.nombre}</span>
          <span className="accion-ut">
            <Icono id="ui.tiempo.ut" size={12} />
            {v.ut} UT
          </span>
          <span className="accion-detalle">
            {/* D-8: el arma se describe por su daño (icono de físico o mágico), no por su «fuerza». */}
            {v.dano && (
              <span
                className={`accion-dano accion-dano--${v.dano.tipo}`}
                data-testid={`accion-dano-${v.id}`}
                data-tipo={v.dano.tipo}
                data-contra={v.dano.contraId}
                data-referencia={v.dano.referencia ? "true" : "false"}
                title={v.dano.frase}
              >
                <Icono id={ICONO_DANO[v.dano.tipo]} size={14} />
                <strong>{v.dano.texto}</strong>
                <span className="accion-dano-contra">
                  {v.dano.tipo === "cura" ? "a" : "vs"} {v.dano.contra}
                </span>
                <span className="pd-sr">. {v.dano.frase}. </span>
              </span>
            )}
            {/* Con el daño a la vista, «inmediato» sobra: solo se dice la preparación o el coste en PM. */}
            {!(v.dano && v.detalle === "inmediato") && (
              <span className="accion-cuando" data-testid={`accion-cuando-${v.id}`}>
                {prepared && <Icono id="ui.tiempo.carga" size={12} />}
                {v.detalle}
              </span>
            )}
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

  const cabeceraUnidad = u ? (
    <p
      className={`unidad-activa bando-${u.side}`}
      data-testid="unidad-activa"
      data-unidad={u.id}
      data-pos={`${u.pos[0]},${u.pos[1]}`}
    >
      {/* P-08: sin el código de la partida (el id queda en data-unidad). */}
      <strong>{u.name}</strong>
      {/* P-17: los estados de la activa, siempre a la vista en lo alto del menú, junto al nombre (con su popup). */}
      <EstadosUnidad
        unitId={u.id}
        estados={estadosDeUnidad(p.state, p.catalog, u.id)}
        max={4}
        size={16}
        lado="derecha"
        className="unidad-activa-estados"
      />{" "}
      {/* A-14 (ola 6): el bando por su color y sin coordenadas. */}· {nombreBando(u.side)} · PV{" "}
      {u.maxPv - u.damage}/{u.maxPv} · PM {u.pm}
      {a && a.turnTime > 0 && <> · {a.turnTime} UT acumuladas</>}
    </p>
  ) : (
    <p data-testid="unidad-activa">Sin activación en curso</p>
  );
  const conmutadores = (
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
  );
  const acciones = (
    <div className="acciones">
      {vistas.slice(0, 1).map((v) => boton(v, 0))}
      {p.draft && (
        <div className="accion">
          <button
            type="button"
            data-testid="deshacer"
            className="deshacer"
            disabled={p.busy}
            aria-keyshortcuts="Z"
            title="Devuelve la unidad a donde estaba: el movimiento aún no se ha enviado"
            onClick={p.onUndo}
          >
            <Icono id="ui.accion.flecha" size={22} />
            <span className="accion-tecla" aria-hidden="true">
              Z
            </span>
            <span className="accion-nombre">Deshacer</span>
            <span className="accion-detalle">el movimiento</span>
          </button>
        </div>
      )}
      {vistas.slice(1).map((v, k) => boton(v, k + 1))}
    </div>
  );
  if (partes === "conmutadores")
    return (
      <section className="barra-conmutadores" data-testid="panel-conmutadores">
        {conmutadores}
      </section>
    );

  return (
    <section
      className={`panel barra-acciones${partes === "acciones" ? " barra-acciones--menu" : ""}`}
      data-testid="panel-acciones"
      data-intenciones-enviadas={p.sent}
      data-intenciones-confirmadas={p.confirmed ?? p.sent}
      data-borrador={p.draft ? "true" : "false"}
      aria-label="Acciones de la unidad activa"
    >
      <div className="barra-acciones-cabecera">
        {cabeceraUnidad}
        {partes === "todo" && conmutadores}
      </div>
      {acciones}
    </section>
  );
}

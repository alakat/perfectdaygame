/**
 * Línea de tiempo del combate como COLA DE TURNOS (P-14, ola 3.1; DEC-102 propuesta, sustituye en parte a DEC-086
 * regla 5 y a la presentación de DEC-077/DEC-084). Miki (2026-12-09): «todo es pequeño y confuso; se nota que hay
 * información pero no se aprecia… debe ser sencillo». La regla vertical de +0 a +30 con fichas de 38 px a los lados
 * obligaba a leer posiciones en un eje; ahora es una lista de arriba abajo, en orden de actuación, una fila por suceso:
 *
 *   [nº] [sprite] Nombre                 en 9 UT
 *                 ▓▓▓▓▓░░ 45/90 PV
 *                 → Asesino −6 ☠          (intención del rival, DEC-098; mismo texto que la pastilla del tablero)
 *
 * - Quien actúa ahora va la primera, más grande y con marco dorado («AHORA»).
 * - Aliado y rival se separan por color (borde y fondo azul / rojo), no por columna.
 * - UT de cada fila como cifra clara («en 9 UT»); las que comparten UT llevan «a la vez» (antes, corchete).
 * - Ataque preparado: «Golpe preparado → objetivo», su barra de carga (inicio → impacto) e «impacta en N UT».
 * - Efectos y fin de estados: filas compactas.
 * - DEC-048/053: con una acción señalada, una fila discontinua «Tu acción te pondrá aquí» en su puesto.
 * - Lo que cae más allá de +30 UT va tras el separador «más tarde».
 * - Se puede plegar a una tira de sprites (se recuerda en este navegador).
 * Mismo modelo puro (`timelineModel`, la pila del núcleo; DEC-079) y mismos `data-testid` que la versión anterior
 * (`pila`, `pila-activa`, `pila-entrada`, `pila-fantasma`, `tl-banda`, `tl-grupo`, `tl-mas-tarde`, `tl-intencion`,
 * `tl-lista-entrada`). La lista ordenada accesible (U3-01) se conserva tal cual.
 */
import { useLayoutEffect, useRef, useState } from "react";
import type { Catalog, Side } from "@perfectday/content";
import type { MatchState } from "@perfectday/rules-core";
import {
  ANULA_PREPARADO,
  dentroDe,
  filasCola,
  listaAccesibleTL,
  modeloCola,
  textoCuando,
  textoIntencionFila,
  type BandaTL,
  type FantasmaEntrada,
  type FantasmaTL,
  type FichaTL,
  type TimelineModel,
} from "../../game/timeline";
import { unitLabel } from "../../game/combatLog";
import { nombreDistinto, type IntencionVista, type MarcaRival } from "../../game/intenciones"; // D-5, DEC-098
import { Ayuda } from "../base/Ayuda";
import { Icono } from "../base/Icono";
import { Retrato } from "../base/Retrato";
import { ICONO_AVISO, type AvisoUnidad } from "./avisos";
import { textoParticipa } from "../../game/senda/textosBatalla"; // A-15 (ola 6)

interface Props {
  readonly state: MatchState;
  readonly catalog: Catalog;
  /** Bando del jugador local (en hot-seat, el A): sus filas van en azul y las del otro, en rojo. */
  readonly ladoArriba: Side;
  readonly onHover: (unitId: string | null) => void;
  /** DEC-048: puesto previsto de la unidad activa tras la acción previsualizada. */
  readonly ghost?: FantasmaEntrada | null;
  readonly ghostLabel?: string | null;
  /** DEC-077 (U2-01): unidades marcadas con su aviso (ya filtradas con `avisosVisibles`). */
  readonly avisos?: readonly AvisoUnidad[];
  /** D-5 (DEC-098): intención de cada rival de la IA (por id de unidad); vacío contra personas. */
  readonly intenciones?: ReadonlyMap<string, IntencionVista>;
  /** D-5 (DEC-098): pastillas del tablero (daño recortado a la vida restante), para decir lo mismo en la fila. */
  readonly marcas?: ReadonlyMap<string, MarcaRival>;
  /** A-15 (ola 6): La Senda; ids que ya han participado y la regla de qué cuenta como participar. */
  readonly participacion?: { readonly ids: readonly string[]; readonly regla: string };
}

const TIPO_TEXTO = {
  activa: "Actúa ahora",
  activacion: "Activación",
  "ataque-preparado": "Ataque preparado",
  tick: "Efecto de estado",
  "fin-estado": "Fin de estado",
} as const;

const CLAVE_PLEGADA = "perfectday.combate.cola.plegada";

function leerPlegada(): boolean {
  try {
    return typeof window !== "undefined" && window.localStorage.getItem(CLAVE_PLEGADA) === "1";
  } catch {
    return false;
  }
}

const bandoDe = (lado: Side, arriba: Side) => (lado === arriba ? "compania" : "rival");

export function Timeline({
  state,
  catalog,
  ladoArriba,
  onHover,
  ghost,
  ghostLabel,
  avisos,
  intenciones,
  marcas,
  participacion,
}: Props) {
  const [plegada, setPlegada] = useState(leerPlegada);
  const plegar = () => {
    setPlegada((p) => {
      try {
        window.localStorage.setItem(CLAVE_PLEGADA, p ? "0" : "1");
      } catch {
        /* sin almacenamiento: solo en esta pantalla */
      }
      return !p;
    });
  };
  const m = modeloCola(state, catalog, ghost ?? null, ladoArriba);
  const avisoDe = new Map((avisos ?? []).map((a) => [a.unitId, a.texto]));
  const textoDe = new Map(listaAccesibleTL(m, state, avisoDe).map((e) => [e.id, e.texto]));
  const filas = filasCola(m);
  const grupoDe = new Map<string, { readonly n: number; readonly primera: boolean }>();
  for (const g of m.grupos)
    g.fichas.forEach((id, k) => grupoDe.set(id, { n: g.fichas.length, primera: k === 0 }));
  const unidadesPendientes = JSON.stringify([...new Set(state.stack.map((a) => a.unitId))]);
  const tarde = filas.filter((f) => f.tarde);
  const fantasmaTarde = filas.some((f) => f.tipo === "fantasma" && f.tarde);

  const fila = (f: FichaTL) => (
    <li
      key={f.id}
      className={`tl-pos${f.x === null ? " tl-tarde" : ""}`}
      data-testid="tl-lista-entrada"
      data-orden={f.orden}
      data-ficha={f.id}
      data-unidad={f.unitId} // P-08: el nombre ya no lleva el código; el id va aquí
      onMouseEnter={() => onHover(f.unitId)}
      onMouseLeave={() => onHover(null)}
    >
      <Ficha
        f={f}
        m={m}
        intencion={
          f.tipo === "activa" || f.tipo === "activacion" ? intenciones?.get(f.unitId) : undefined
        }
        marca={marcas?.get(f.unitId)}
        texto={textoDe.get(f.id) ?? f.etiqueta}
        arriba={ladoArriba}
        catalog={catalog}
        state={state}
        aviso={avisoDe.get(f.unitId)}
        grupo={grupoDe.get(f.id)}
        participa={
          participacion && state.units[f.unitId]?.side === "A"
            ? participacion.ids.includes(f.unitId)
            : undefined
        }
        plegada={plegada}
      />
    </li>
  );
  const fantasma = (g: FantasmaTL) => (
    <li key="fantasma" className="tl-pos tl-pos--fantasma" role="presentation">
      <Fantasma
        g={g}
        m={m}
        catalog={catalog}
        state={state}
        arriba={ladoArriba}
        label={ghostLabel}
        plegada={plegada}
      />
    </li>
  );

  return (
    <section
      className={`tl tl--cola${plegada ? " tl--plegada" : ""}`}
      data-testid="pila"
      data-unidades-pendientes={unidadesPendientes}
      data-ahora={m.ahora}
      data-terminada={m.terminada ? "true" : "false"}
      data-orientacion="vertical"
      data-plegada={plegada ? "true" : "false"}
      aria-label={`Orden de turnos: ahora es la UT ${m.ahora}`}
    >
      <header className="tl-cabecera">
        <span className="tl-titulo">{plegada ? "Turnos" : "Orden de turnos"}</span>
        <button
          type="button"
          className="tl-plegar"
          data-testid="tl-plegar"
          aria-expanded={!plegada}
          title={plegada ? "Desplegar el orden de turnos" : "Plegar el orden de turnos"}
          onClick={plegar}
        >
          {plegada ? "»" : "«"}
          <span className="pd-sr">{plegada ? "Desplegar" : "Plegar"}</span>
        </button>
      </header>
      {/* U3-01: todas las filas en una sola lista ordenada, en orden de actuación (el tabulador la recorre así). */}
      <ol className="tl-lista" aria-label="Orden de actuación" data-testid="tl-lista">
        {filas.map((x) => {
          if (x.tarde) return null;
          return x.tipo === "fantasma" ? fantasma(x.g) : fila(x.f);
        })}
        {(tarde.length > 0 || fantasmaTarde) && (
          <li
            className="tl-mas-tarde"
            data-testid="tl-mas-tarde"
            data-fichas={m.masTarde.length}
            role="presentation"
          >
            <span className="tl-mas-tarde-titulo">más tarde (más de {m.escala} UT)</span>
            {fantasmaTarde && m.fantasma && (
              <Fantasma
                g={m.fantasma}
                m={m}
                catalog={catalog}
                state={state}
                arriba={ladoArriba}
                label={ghostLabel}
                plegada={plegada}
              />
            )}
          </li>
        )}
        {tarde.map((x) => (x.tipo === "ficha" ? fila(x.f) : null))}
      </ol>
      {m.terminada && (
        <p className="tl-aviso-vacio" data-testid="tl-vacia">
          Partida terminada.
        </p>
      )}
      {!m.terminada && m.fichas.length + m.masTarde.length === 0 && (
        <p className="tl-aviso-vacio" data-testid="tl-vacia">
          No hay sucesos pendientes.
        </p>
      )}
    </section>
  );
}

/** Barra de vida de la fila: PV que le quedan sobre los máximos (del estado mostrado, DEC-099). */
function VidaFila({ state, unitId }: { readonly state: MatchState; readonly unitId: string }) {
  const u = state.units[unitId];
  if (!u) return null;
  const pv = Math.max(0, u.maxPv - u.damage);
  const pct = u.maxPv > 0 ? Math.round((pv / u.maxPv) * 100) : 0;
  return (
    <span className="tl-pv" data-pv={pv} data-max={u.maxPv}>
      <span className="tl-pv-barra" aria-hidden="true">
        <span className="tl-pv-relleno" style={{ width: `${pct}%` }} />
      </span>
      <span className="tl-pv-cifra">
        {pv}/{u.maxPv}
      </span>
    </span>
  );
}

function Ficha({
  f,
  m,
  texto,
  arriba,
  catalog,
  state,
  aviso,
  intencion,
  marca,
  grupo,
  plegada,
  participa,
}: {
  readonly f: FichaTL;
  readonly m: TimelineModel;
  /** Frase de la lista accesible (U3-01): título del tooltip y nombre accesible de la ficha. */
  readonly texto: string;
  readonly arriba: Side;
  readonly catalog: Catalog;
  readonly state: MatchState;
  readonly aviso?: string | undefined;
  /** D-5 (DEC-098): lo que hará esta unidad de la IA en la activación de la fila. */
  readonly intencion?: IntencionVista | undefined;
  readonly marca?: MarcaRival | undefined;
  readonly grupo?: { readonly n: number; readonly primera: boolean } | undefined;
  readonly plegada: boolean;
  /** A-15 (ola 6): la unidad propia ya ha participado (true), aún no (false) o no aplica (undefined). */
  readonly participa?: boolean | undefined;
}) {
  const def = catalog.units[f.catalogId] ?? { classId: "" };
  const objetivo = f.objetivoCatalogId ? catalog.units[f.objetivoCatalogId] : undefined;
  const banda =
    f.tipo === "ataque-preparado" ? m.bandas.find((b) => b.id === `banda-${f.id}`) : undefined;
  const cuando = f.tipo === "activa" ? "ahora (+0)" : dentroDe(f.rel);
  // D-5: solo la PRÓXIMA activación de la unidad lleva su intención (es la que se ha planificado).
  const proxima =
    !!intencion &&
    (f.tipo === "activa" ||
      !m.fichas
        .concat(m.masTarde)
        .some((o) => o.unitId === f.unitId && o.tipo === "activacion" && o.orden < f.orden));
  const int = proxima ? intencion : undefined;
  const lineaInt = int ? textoIntencionFila(int, marca) : null;
  const unidad = f.tipo === "activa" || f.tipo === "activacion";
  const compacta = f.tipo === "tick" || f.tipo === "fin-estado";
  const nombre = nombreDistinto(state, f.unitId);
  const objetivoNombre = f.objetivoId ? nombreDistinto(state, f.objetivoId) : null;
  return (
    <Ayuda
      titulo={int ? `${texto}. Intención: ${int.texto}` : texto}
      lado="izquierda"
      contenido={
        <span className="tl-ayuda">
          <span>
            Orden {f.orden} · {TIPO_TEXTO[f.tipo]} · {cuando}
          </span>
          {f.tipo !== "activa" && f.tipo !== "activacion" && <span>{f.detalle}</span>}
          {aviso && <span className="tl-ayuda-aviso">Aviso: {aviso}</span>}
          {participa !== undefined && (f.tipo === "activa" || f.tipo === "activacion") && (
            <span className="tl-ayuda-participa">{textoParticipa(participa)}</span>
          )}
          {int && (
            <span className="tl-ayuda-intencion" data-testid="tl-ayuda-intencion">
              Intención: {int.texto}
            </span>
          )}
          {grupo && <span>Actúa a la vez que otras {grupo.n - 1} (misma UT)</span>}
          {banda && (
            <>
              <span>
                Empezó a prepararse en la UT {banda.inicio}
                {banda.naceAntes ? ` (hace ${m.ahora - banda.inicio} UT)` : ""}; impacta en la UT{" "}
                {banda.impacto} ({dentroDe(banda.impacto - m.ahora)})
                {f.objetivoId ? ` sobre ${unitLabel(state, f.objetivoId)}` : ""}.
              </span>
              <span>{ANULA_PREPARADO}</span>
            </>
          )}
        </span>
      }
    >
      <div
        className={`tl-ficha tl-fila tl-ficha--${f.tipo} bando-${f.lado} tl-fila--${bandoDe(f.lado, arriba)}${compacta ? " tl-fila--compacta" : ""}${f.x === null ? " tl-ficha--mini" : ""}`}
        data-testid={f.tipo === "activa" ? "pila-activa" : "pila-entrada"}
        data-tipo={f.tipo}
        data-unidad={f.unitId}
        data-orden={f.orden}
        data-indice={f.indice}
        data-ut={f.ut}
        data-rel={f.rel}
        data-carril={f.carril}
        data-objetivo={f.objetivoId ?? undefined}
      >
        <span className="tl-orden" aria-hidden="true">
          {f.orden}
        </span>
        <span className="tl-sprite">
          <Retrato
            unit={def}
            unitId={f.catalogId}
            bando={bandoDe(f.lado, arriba)}
            size={compacta ? 22 : f.tipo === "activa" ? 40 : 32}
          />
          {compacta && (
            <span className="tl-insignia" aria-hidden="true">
              <Icono id="ui.recurso.afliccion" size={12} />
            </span>
          )}
          {/* A-15 (ola 6): marca de quien ya ha participado (ganará Experiencia). */}
          {unidad && participa !== undefined && (
            <span
              className={`tl-participa${participa ? "" : " tl-participa--no"}`}
              data-testid="tl-participa"
              data-unidad={f.unitId}
              data-participa={participa ? "true" : "false"}
              aria-hidden="true"
            >
              {participa && <Icono id="ui.recurso.exp" size={12} />}
            </span>
          )}
        </span>
        {!plegada && (
          <span className="tl-fila-cuerpo">
            <span className="tl-nombre" title={nombre}>
              {nombre}
            </span>
            <span className="tl-fila-cabeza">
              <span className="tl-cuando" data-testid="tl-cuando">
                {textoCuando(f)}
              </span>
              {unidad && <VidaFila state={state} unitId={f.unitId} />}
            </span>
            {compacta && <span className="tl-detalle">{f.detalle}</span>}
            {f.tipo === "ataque-preparado" && (
              <span className="tl-preparado">
                <Icono id="ui.tiempo.carga" size={14} /> Golpe preparado
                {objetivoNombre && <> → {objetivoNombre}</>}
                {objetivo && f.objetivoCatalogId && f.objetivoId && (
                  <span className="tl-objetivo" aria-hidden="true">
                    <Retrato
                      unit={objetivo}
                      unitId={f.objetivoCatalogId}
                      bando={bandoDe(state.units[f.objetivoId]?.side ?? "A", arriba)}
                      size={18}
                    />
                  </span>
                )}
              </span>
            )}
            {banda && <Banda b={banda} state={state} />}
            {int && lineaInt && (
              // D-5 (DEC-098): a quién irá y cuánto le quitará, con el mismo texto que la pastilla del tablero.
              <span
                className={`tl-intencion tl-intencion--${int.tipo}${int.letal !== "no" ? ` tl-intencion--letal-${int.letal}` : ""}`}
                // Solo lo que afecta a otra unidad (golpe, cura, hechizo) cuenta como intención con objetivo.
                data-testid={
                  int.tipo === "golpe" || int.tipo === "cura" || int.tipo === "hechizo"
                    ? "tl-intencion"
                    : "tl-intencion-otra"
                }
                data-unidad={f.unitId}
                data-objetivo={int.objetivoId ?? ""}
                data-cifra={marca?.cifra ?? int.cifra ?? ""}
                data-letal={marca?.letal ?? int.letal}
              >
                {lineaInt}
                {(marca?.letal ?? int.letal) !== "no" && <Icono id="ui.recurso.muerte" size={14} />}
              </span>
            )}
            {grupo?.primera && (
              <span
                className="tl-grupo"
                data-testid="tl-grupo"
                data-ut={f.ut}
                data-rel={f.rel}
                data-carril={f.carril}
                data-fichas={grupo.n}
              >
                a la vez ×{grupo.n}
              </span>
            )}
          </span>
        )}
        {plegada && (
          <span className="tl-cuando tl-cuando--plegada" aria-hidden="true">
            {f.tipo === "activa" ? "ya" : `+${f.rel}`}
          </span>
        )}
        {aviso && (
          <span
            className="tl-aviso"
            data-testid="tl-aviso"
            data-unidad={f.unitId}
            aria-hidden="true"
          >
            <Icono id={ICONO_AVISO} size={14} />
          </span>
        )}
        {/* Texto de la ficha (oculto a la vista): los mismos datos que la pila del núcleo. */}
        <span className="tl-texto">
          <span className="pila-icono" aria-hidden="true">
            {f.glifo}
          </span>
          <span className="pila-nombre">{f.etiqueta}</span>
          <span className="pila-detalle">{f.detalle}</span>
          <span className="pila-ut">UT {f.ut}</span>
        </span>
      </div>
    </Ayuda>
  );
}

function Fantasma({
  g,
  m,
  catalog,
  state,
  arriba,
  label,
  plegada,
}: {
  readonly g: FantasmaTL;
  readonly m: TimelineModel;
  readonly catalog: Catalog;
  readonly state: MatchState;
  readonly arriba: Side;
  readonly label?: string | null | undefined;
  readonly plegada: boolean;
}) {
  const def = catalog.units[g.catalogId] ?? { classId: "" };
  const banda = m.bandas.find((b) => b.fantasma);
  // Con muchos turnos la lista hace scroll: la sombra se trae a la vista dentro de la lista (sin mover la página).
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const lista = el?.closest<HTMLElement>(".tl-lista");
    if (!el || !lista) return;
    const r = el.getBoundingClientRect();
    const l = lista.getBoundingClientRect();
    if (r.bottom > l.bottom) lista.scrollTop += r.bottom - l.bottom + 4;
    else if (r.top < l.top) lista.scrollTop -= l.top - r.top + 4;
  }, [g.indice, g.rel]);
  return (
    <div
      ref={ref}
      className={`tl-ficha tl-fila tl-fantasma bando-${g.lado} tl-fila--${bandoDe(g.lado, arriba)}`}
      data-testid="pila-fantasma"
      data-unidad={g.unitId}
      data-ut={g.ut}
      data-rel={g.rel}
      data-indice={g.indice}
      data-puesto={g.puesto}
      data-de={g.de}
      data-fuera-de-vista={g.x === null ? "true" : "false"}
      title={`${label ? `Tras ${label}` : "Previsto"}: ${unitLabel(state, g.unitId)} actuará ${dentroDe(g.rel)}, puesto ${g.puesto} de ${g.de}`}
    >
      <span className="tl-orden tl-orden--fantasma" aria-hidden="true">
        ↳
      </span>
      <span className="tl-sprite">
        <Retrato
          unit={def}
          unitId={g.catalogId}
          bando={bandoDe(g.lado, arriba)}
          size={32}
          apagado
        />
      </span>
      {!plegada && (
        <span className="tl-fila-cuerpo">
          <span className="tl-nombre">Tu acción te pondrá aquí</span>
          <span className="tl-fila-cabeza">
            <span className="tl-cuando">en {g.rel} UT</span>
          </span>
          <span className="tl-detalle">
            {label ? `${label}: ` : ""}
            {nombreDistinto(state, g.unitId)} volverá en {g.rel} UT · puesto {g.puesto} de {g.de}
          </span>
          {banda && <Banda b={banda} state={state} />}
        </span>
      )}
      {plegada && <span className="tl-cuando tl-cuando--plegada">+{g.rel}</span>}
    </div>
  );
}

/**
 * Barra de carga de un ataque preparado dentro de su fila: del inicio de la preparación al impacto, con lo que ya
 * ha pasado relleno (rayado) y el icono del impacto al final.
 */
function Banda({ b, state }: { readonly b: BandaTL; readonly state: MatchState }) {
  const total = Math.max(1, b.impacto - b.inicio);
  const hecho = Math.min(1, Math.max(0, (state.time - b.inicio) / total));
  return (
    <span
      className={`tl-banda${b.fantasma ? " tl-banda--fantasma" : ""}${b.naceAntes ? " tl-banda--antes" : ""}`}
      data-testid={b.fantasma ? "tl-banda-fantasma" : "tl-banda"}
      data-unidad={b.unitId}
      data-inicio={b.inicio}
      data-impacto={b.impacto}
      data-objetivo={b.objetivoId ?? undefined}
      title={
        b.fantasma
          ? `Preparación prevista: impactaría en la UT ${b.impacto}`
          : `${unitLabel(state, b.unitId)} prepara ${b.arma}: impacta en la UT ${b.impacto}`
      }
    >
      <span className="tl-banda-carga" style={{ width: `${Math.round(hecho * 100)}%` }} />
      <span className="tl-banda-texto">impacta en {Math.max(0, b.impacto - state.time)} UT</span>
      <span className="tl-banda-impacto">
        <Icono id="ui.tiempo.impacto" size={14} />
      </span>
    </span>
  );
}

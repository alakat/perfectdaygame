/**
 * Ola 4, P-13: «Elige tu compañía» con el mockup D «selección» que aprobó Miki (DEC-110 propuesta). A la izquierda,
 * el diorama flotante con las minis de la compañía seleccionada a tamaño grande y sus provisiones; a la derecha, la
 * lista de compañías (cada nombre es la cabecera de SU fila, con sus sprites; la elegida con flecha; las bloqueadas
 * con candado y lo que piden), que crece con scroll si hay muchas; abajo, la barra con el modo de muerte
 * permanente, la semilla, la ascensión (◀ ▶), Volver y Empezar. Teclado: ↑/↓ compañía, ←/→ ascensión, Intro
 * empieza, Esc vuelve. Todo lo decide el núcleo (`createRun`): la interfaz solo pinta (DEC-079).
 */
import { useEffect, useMemo, useState } from "react";
import {
  createRun,
  deadline,
  unitAffinity,
  unitMaxPv,
  type RunState,
  type SendaCtx,
} from "@perfectday/senda";
import { ATTRS } from "@perfectday/content";
import { ATTR_TEXTO, descripcionDesbloqueo, formatMomento } from "../../game/senda/format";
import { Icono } from "../base/Icono";
import { SpriteUnidad } from "../cartucho";
import { Lapida } from "../cartucho/EscenaIso";
import type { Arranque } from "./Inicio";
import { Diorama } from "./Diorama";
import "./ola4-nueva-senda.css";

const AFINIDAD_TEXTO = {
  diurna: "diurna",
  nocturna: "nocturna",
  crepuscular: "crepuscular",
  neutra: "neutra",
} as const;

/** Icono de la afinidad de luz de una unidad (ESP-011 §4 y §5.10). */
const AFINIDAD_ICONO = {
  diurna: "ui.tiempo.dia",
  nocturna: "ui.tiempo.noche",
  crepuscular: "ui.tiempo.ocaso",
  neutra: "ui.tiempo.neutra",
} as const;

interface CompaniaProps {
  readonly ctx: SendaCtx;
  readonly arranque: Arranque;
  /** Desbloqueos de la crónica: abren compañías y ascensiones (ESP-008 §10.2). */
  readonly desbloqueos: readonly string[];
  readonly onElegir: (run: RunState) => void;
  readonly onVolver: () => void;
}

/** ¿El evento de teclado viene de un control que ya usa esas teclas (campo de texto, conmutador…)? */
const enControl = (t: EventTarget | null) =>
  t instanceof HTMLElement &&
  (t.tagName === "INPUT" || t.tagName === "SELECT" || t.tagName === "TEXTAREA");

export function ElegirCompania({ ctx, arranque, desbloqueos, onElegir, onVolver }: CompaniaProps) {
  const [ascension, setAscension] = useState(0);
  // DEC-080: el modo se elige al empezar y no cambia; por defecto, el de la configuración.
  const [muertePermanente, setMuertePermanente] = useState(
    ctx.config.modos.porDefecto === "permanente",
  );
  const { seed, dia } = arranque;
  const previas = useMemo(
    () =>
      ctx.config.companias.map((c) => ({
        c,
        r: createRun(ctx, {
          seed,
          companyId: c.id,
          ascension,
          dia,
          desbloqueos,
          muertePermanente,
        }),
      })),
    [ctx, seed, dia, ascension, desbloqueos, muertePermanente],
  );
  const disponibles = previas.filter((p) => p.r.ok);
  const [elegidaId, setElegidaId] = useState<string>(() => disponibles[0]?.c.id ?? "");
  const elegida = previas.find((p) => p.c.id === elegidaId && p.r.ok) ?? disponibles[0];
  const mult = String(ctx.config.modos.muertePermanente.multPuntuacion).replace(".", ",");
  // Una compañía siempre disponible sirve para preguntar al núcleo por cada ascensión.
  const libre = ctx.config.companias.find((c) => !c.desbloqueo)?.id ?? "";
  const ascensiones = useMemo(
    () =>
      [...ctx.config.ascensiones]
        .sort((a, b) => a.nivel - b.nivel)
        .map((a) => {
          const r = createRun(ctx, {
            seed,
            companyId: libre,
            ascension: a.nivel,
            dia,
            desbloqueos,
            muertePermanente,
          });
          const abierta = r.ok || r.code !== "ASCENSION_BLOQUEADA";
          const requisito = ctx.config.desbloqueos.find(
            (d) => d.otorga.kind === "ascension" && d.otorga.nivel === a.nivel,
          );
          return { a, abierta, requisito, plazo: r.ok ? deadline(ctx, r.run) : null };
        }),
    [ctx, seed, dia, desbloqueos, muertePermanente, libre],
  );
  // Niveles que se pueden elegir con ◀ ▶: sin ascensión y las abiertas; la primera cerrada se anuncia.
  const niveles = [0, ...ascensiones.filter((x) => x.abierta).map((x) => x.a.nivel)];
  const iNivel = Math.max(0, niveles.indexOf(ascension));
  const actual = ascensiones.find((x) => x.a.nivel === ascension);
  const siguienteCerrada = ascensiones.find((x) => !x.abierta && x.a.nivel > ascension);
  const seedMostrada = elegida?.r.ok ? elegida.r.run.seed : seed;
  const modoTexto = muertePermanente ? "con muerte permanente" : "sin muerte permanente";

  const empezar = () => {
    if (elegida?.r.ok) onElegir(elegida.r.run);
  };
  const moverCompania = (d: number) => {
    if (disponibles.length === 0) return;
    const i = disponibles.findIndex((p) => p.c.id === elegida?.c.id);
    const n = disponibles[(i + d + disponibles.length) % disponibles.length];
    if (n) setElegidaId(n.c.id);
  };
  const moverAscension = (d: number) => {
    const n = niveles[iNivel + d];
    if (n !== undefined) setAscension(n);
  };

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || enControl(e.target)) return;
      const enBoton = e.target instanceof HTMLButtonElement;
      if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
        moverCompania(e.key === "ArrowUp" ? -1 : 1);
      } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        moverAscension(e.key === "ArrowLeft" ? -1 : 1);
      } else if (e.key === "Enter" && !enBoton) {
        e.preventDefault();
        empezar();
      } else if (e.key === "Escape") {
        e.preventDefault();
        onVolver();
      }
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  });

  const unidadesElegida = elegida?.r.ok ? elegida.r.run.compania : [];
  return (
    <main
      className="senda-companias n4-companias"
      data-testid="senda-companias"
      data-semilla={seedMostrada}
      data-dia={dia ?? ""}
      data-ascension={ascension}
      data-elegida={elegida?.c.id ?? ""}
    >
      <header className="n4-titulo">
        <h2>Elige tu compañía</h2>
      </header>

      <section
        className="n4-escaparate"
        aria-label={elegida ? `Compañía: ${elegida.c.name}` : "Compañía"}
      >
        <Diorama
          testId="senda-compania-diorama"
          className="n4-escaparate-diorama"
          actores={unidadesElegida.map((u) => {
            const def = ctx.catalog.units[u.unitId];
            const af = unitAffinity(ctx, u.unitId);
            const ficha = elegida?.r.ok
              ? `${u.nombre}, ${def?.name ?? u.unitId} · rango ${u.rank} · PV ${unitMaxPv(ctx, elegida.r.run, u.key)} · luz ${AFINIDAD_TEXTO[af.afinidad]}${af.attr ? ` (${ATTR_TEXTO[af.attr]})` : ""} · ${ATTRS.filter(
                  (a) => a !== "VIT",
                )
                  .map((a) => `${a} ${u.attrs[a]}`)
                  .join(" · ")}`
              : u.nombre;
            return {
              key: u.key,
              nodo: (lado: number) => (
                <figure
                  className="n4-mini"
                  title={ficha}
                  data-testid={`senda-diorama-unidad-${u.key}`}
                  data-unidad={u.unitId}
                >
                  {def && (
                    <SpriteUnidad
                      unit={def}
                      unitId={u.unitId}
                      bando="compania"
                      size={lado} // DEC-091: Soldado 96 = escala real; el diorama pide doble escala con pocas minis
                      proporcional
                      rango={u.rank} // DEC-090
                      etiqueta={`${u.nombre}, ${def.name}`}
                    />
                  )}
                  <figcaption className="n4-mini-nombre">
                    <Icono id={AFINIDAD_ICONO[af.afinidad]} size={14} />
                    {def?.name ?? u.unitId}
                  </figcaption>
                </figure>
              ),
            };
          })}
        />
        {elegida?.r.ok && (
          <div className="n4-escaparate-pie">
            <p
              className="n4-oro"
              data-testid="senda-compania-oro"
              data-valor={elegida.r.run.provisiones}
              title="Provisiones iniciales"
            >
              <Icono id="ui.recurso.prov" size={28} />
              <strong>{elegida.r.run.provisiones}</strong>
              <span className="pd-sr"> provisiones iniciales</span>
            </p>
            <p className="n4-descripcion" data-testid="senda-compania-descripcion">
              <strong>{elegida.c.name}.</strong> {elegida.c.description}
            </p>
          </div>
        )}
      </section>

      <section className="n4-lista-marco" aria-label="Compañías">
        <ul className="n4-lista" role="radiogroup" aria-label="Compañía">
          {previas.map(({ c, r }) => {
            const requisito = c.desbloqueo
              ? ctx.config.desbloqueos.find((d) => d.id === c.desbloqueo)
              : undefined;
            const bloqueada = !r.ok && r.code === "COMPANIA_BLOQUEADA";
            const sel = r.ok && c.id === elegida?.c.id;
            return (
              <li
                key={c.id}
                className={`n4-fila${sel ? " n4-fila--sel" : ""}${bloqueada ? " n4-fila--bloqueada senda-bloqueada" : ""}`}
                data-testid={`senda-compania-ficha-${c.id}`}
                data-bloqueada={bloqueada ? "true" : "false"}
                data-seleccionada={sel ? "true" : "false"}
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={sel}
                  className="n4-fila-boton"
                  data-testid={`senda-compania-${c.id}`}
                  disabled={!r.ok}
                  onClick={() => setElegidaId(c.id)}
                  onDoubleClick={() => r.ok && onElegir(r.run)}
                >
                  {/* Cada nombre es la cabecera de SU fila (el mockup los tenía desplazados). */}
                  <span className="n4-fila-nombre">
                    {bloqueada && <Icono id="ui.accion.candado" size={18} />}
                    {c.name}
                  </span>
                  {r.ok && (
                    // Provisiones iniciales de cada compañía, para compararlas sin tener que elegirlas.
                    <span
                      className="n4-fila-oro"
                      data-testid={`senda-compania-provisiones-${c.id}`}
                      data-valor={r.run.provisiones}
                      title="Provisiones iniciales"
                    >
                      <Icono id="ui.recurso.prov" size={16} />
                      {r.run.provisiones}
                    </span>
                  )}
                  <ul className="n4-fila-sprites" data-testid={`senda-compania-retratos-${c.id}`}>
                    {c.units.map((ref, i) => {
                      const def = ctx.catalog.units[ref.unitId];
                      const af = unitAffinity(ctx, ref.unitId);
                      return (
                        <li
                          key={i}
                          data-testid={`senda-compania-retrato-${c.id}-${i}`}
                          data-unidad={ref.unitId}
                          data-afinidad={af.afinidad}
                          title={`${def?.name ?? "Al azar"} · luz ${AFINIDAD_TEXTO[af.afinidad]}`}
                        >
                          {def ? (
                            <SpriteUnidad
                              unit={def}
                              unitId={ref.unitId}
                              bando="compania"
                              size={48} // DEC-089: media escala exacta
                              proporcional
                              apagado={bloqueada}
                              etiqueta={def.name}
                            />
                          ) : (
                            <span
                              className="n4-azar"
                              role="img"
                              aria-label="Al azar"
                              data-arte="azar"
                            >
                              ?
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                  <span className="pd-sr">{sel ? `Elegida. Empezar ${modoTexto}` : "Elegir"}</span>
                </button>
                {bloqueada && (
                  <p className="n4-fila-requisito" data-testid={`senda-compania-bloqueada-${c.id}`}>
                    Bloqueada.{" "}
                    {requisito ? descripcionDesbloqueo(requisito) : "Se desbloquea en la crónica."}
                  </p>
                )}
                {!r.ok && !bloqueada && <p className="aviso-error">No disponible: {r.message}</p>}
              </li>
            );
          })}
        </ul>
      </section>

      <p className="n4-info" data-testid="senda-ascension-detalle">
        <span
          className="n4-info-modo"
          data-testid="senda-modo-frase"
          data-modo={muertePermanente ? "permanente" : "clasico"}
        >
          {muertePermanente
            ? `Quien cae en combate no vuelve. La puntuación vale × ${mult}`
            : "Las unidades caen y vuelven heridas; pueden quedar con cicatrices"}
        </span>
        <span className="n4-info-asc">
          {actual
            ? `${actual.a.description} Las ascensiones se acumulan: valen también las anteriores.${
                actual.plazo !== null
                  ? ` Plazo: ${formatMomento(ctx.config, actual.plazo).toLowerCase()}.`
                  : ""
              }`
            : "La senda con sus reglas de siempre."}{" "}
          Cada compañía empieza con menos provisiones cuanto más vale.
          {siguienteCerrada && (
            <span
              className="n4-info-bloqueada"
              data-testid={`senda-ascension-bloqueada-${siguienteCerrada.a.nivel}`}
            >
              {" "}
              <Icono id="ui.accion.candado" size={14} /> {siguienteCerrada.a.name}:{" "}
              {siguienteCerrada.requisito
                ? descripcionDesbloqueo(siguienteCerrada.requisito)
                : "bloqueada"}
            </span>
          )}
        </span>
      </p>

      <nav className="n4-barra" aria-label="Opciones de la senda" data-testid="senda-ascensiones">
        <label className="n4-placa n4-modo" data-testid="senda-modo">
          <Lapida size={34} className="n4-modo-lapida" />
          <span className="n4-placa-texto">Muerte permanente</span>
          <input
            type="checkbox"
            role="switch"
            data-testid="modo-muerte-permanente"
            checked={muertePermanente}
            onChange={(e) => setMuertePermanente(e.target.checked)}
          />
          <span className="n4-conmutador" aria-hidden="true">
            <span className="n4-conmutador-boton" />
          </span>
        </label>
        <p className="n4-placa n4-semilla">
          {dia ? (
            <>
              <span className="n4-placa-texto">Senda del día</span>{" "}
              <strong data-testid="senda-dia-elegido">{dia}</strong>
              <span className="pd-sr">
                {" "}
                · semilla <span data-testid="senda-semilla-elegida">{seedMostrada}</span>
              </span>
            </>
          ) : (
            <>
              <span className="n4-placa-texto">Semilla</span>{" "}
              <code data-testid="senda-semilla-elegida">{seed}</code>
            </>
          )}
        </p>
        <div
          className="n4-placa n4-ascension"
          data-testid="senda-ascension"
          data-nivel={ascension}
          role="group"
          aria-label="Ascensión"
        >
          <button
            type="button"
            className="n4-flecha n4-flecha--izq"
            aria-label="Ascensión anterior"
            data-testid="senda-ascension-anterior"
            disabled={iNivel <= 0}
            onClick={() => moverAscension(-1)}
          />
          <span className="n4-placa-texto" data-testid="senda-ascension-nombre" aria-live="polite">
            {actual ? actual.a.name : "Sin ascensión"}
          </span>
          <button
            type="button"
            className="n4-flecha"
            aria-label="Ascensión siguiente"
            data-testid="senda-ascension-siguiente"
            disabled={iNivel >= niveles.length - 1}
            onClick={() => moverAscension(1)}
          />
        </div>
        <button
          type="button"
          className="n4-placa n4-boton"
          data-testid="senda-companias-volver"
          onClick={onVolver}
        >
          Volver
        </button>
        <button
          type="button"
          className="n4-placa n4-boton n4-empezar"
          data-testid="senda-empezar"
          disabled={!elegida?.r.ok}
          onClick={empezar}
        >
          Empezar
          <span className="pd-sr">
            {" "}
            con {elegida?.c.name ?? ""} {modoTexto}
          </span>
        </button>
      </nav>
    </main>
  );
}

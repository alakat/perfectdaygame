/**
 * Ficha de unidad (ESP-011 §5.2; ESP-008 §6.2 y §6.7) y reliquias de la cabecera agrupadas por clase (ESP-008
 * §6.6). Los atributos salen de `unitAttrs()` (con reliquias y aflicciones; por luz, con la afinidad) y la afinidad
 * de `unitAffinity()`: el cliente no suma nada. DEC-059, DEC-061.
 */
import { ATTRS, maxPvFor, type Attrs, type Shape, type Weapon } from "@perfectday/content";
import { PM_PER_AM } from "@perfectday/rules-core";
import {
  attrBreakdown,
  effectiveConfig,
  inVigil,
  lightAt,
  rivalCatalog,
  runCatalog,
  slotAt,
  typicalRival,
  unitAffinity,
  unitAttrs,
  unitMaxPv,
  type AjusteAtributo,
  type ClaseReliquia,
  type RunState,
  type SendaCtx,
} from "@perfectday/senda";
import { GRID_SIZE, shapeGrid } from "../../editor/preview";
import { explicarApoyo } from "../../game/apoyos"; // DEC-084
import { ayudaDe, ICONO_ATRIBUTO, ICONO_FRANJA } from "../../game/ayuda";
import { describirEfectoReliquia, reliquiaDef } from "../../game/senda/efectos";
import {
  accionesDe,
  describirEnsenanza,
  ensenanzasEnBatalla,
  LUCES,
  numerosEntrada,
  unidadEnBatalla,
} from "../../game/senda/ensenanzas";
import {
  numerosArma,
  serAcertada,
  textoAcierto,
  textoAguante,
  utHechizo,
  type FichaAbierta,
} from "../../game/senda/ficha";
import { ATTR_TEXTO, CAUSA_TEXTO, FRANJA_NOMBRE, LUZ_TEXTO } from "../../game/senda/format";
import { Ayuda } from "../base/Ayuda";
import { Icono } from "../base/Icono";
import { Popup } from "../base/Popup";
import { Retrato } from "../base/Retrato";
import { IconoLuz } from "./comun";
import { FichaReliquia } from "./Reliquias";
import { EstadosLista } from "../combate/EstadosUnidad"; // P-17

const AFINIDAD_TEXTO = {
  diurna: "diurna",
  nocturna: "nocturna",
  crepuscular: "crepuscular",
  neutra: "neutra",
} as const;

const COMO_QUITAR: Readonly<Record<ClaseReliquia, string>> = {
  reliquia: "",
  pacto: "Un pacto no se puede quitar: se carga con él toda la senda.",
  maldicion:
    "Se quita pagando en un mercado, al vencer a un jefe o con un encuentro que lo permita.",
};

/** Reliquias, pactos y maldiciones que lleva la compañía, por clase, con su descripción. */
export function ReliquiasCabecera({
  ctx,
  run,
  onDetalle,
}: {
  ctx: SendaCtx;
  run: RunState;
  /** Abre el detalle de una reliquia (C2-09). */
  onDetalle?: (id: string) => void;
}) {
  const config = effectiveConfig(ctx, run.ascension);
  const grupos = (["reliquia", "pacto", "maldicion"] as const).map((clase) => ({
    clase,
    ids: run.reliquias.filter((id) => reliquiaDef(config, id)?.clase === clase),
  }));
  if (run.reliquias.length === 0)
    return (
      <section className="senda-reliquias" data-testid="senda-reliquias" data-cantidad={0}>
        <span className="senda-nota" data-testid="senda-reliquias-vacia">
          Sin reliquias
        </span>
      </section>
    );
  const titulo: Readonly<Record<ClaseReliquia, string>> = {
    reliquia: "Reliquias",
    pacto: "Pactos",
    maldicion: "Maldiciones",
  };
  return (
    <section className="senda-reliquias" data-testid="senda-reliquias">
      {grupos
        .filter((g) => g.ids.length > 0)
        .map((g) => (
          <div
            key={g.clase}
            className={`senda-reliquias-grupo senda-reliquias-${g.clase}`}
            data-testid={`senda-reliquias-${g.clase}`}
            data-cantidad={g.ids.length}
          >
            <strong>
              {titulo[g.clase]}
              {g.clase === "maldicion" && ` (máximo ${config.reliquias.maxMaldiciones})`}:
            </strong>
            <ul>
              {g.ids.map((id) => {
                const def = reliquiaDef(config, id);
                return (
                  <li
                    key={id}
                    data-testid={`senda-reliquia-${id}`}
                    data-clase={g.clase}
                    title={def ? `${def.name}: ${def.description}` : id}
                  >
                    {onDetalle ? (
                      <button
                        type="button"
                        className="senda-enlace senda-reliquia-nombre"
                        data-testid={`senda-reliquia-abrir-${id}`}
                        onClick={() => onDetalle(id)}
                      >
                        {def && <FichaReliquia def={def} estado="llevada" size={18} />}
                        <span className="senda-reliquia-texto">{def?.name ?? id}</span>
                      </button>
                    ) : (
                      <span className="senda-reliquia-nombre">
                        {def && <FichaReliquia def={def} estado="llevada" size={18} />}
                        <span className="senda-reliquia-texto">{def?.name ?? id}</span>
                      </span>
                    )}
                    {def && <span className="senda-nota"> · {def.description}</span>}
                    {COMO_QUITAR[g.clase] && (
                      <span className="senda-nota" data-testid={`senda-reliquia-quitar-${id}`}>
                        {" "}
                        {COMO_QUITAR[g.clase]}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
    </section>
  );
}

/** Detalle de un pacto en una oferta: la ventaja y la contrapartida, efecto a efecto, y el aviso. */
export function DetallePacto({ ctx, id }: { ctx: SendaCtx; id: string }) {
  const def = reliquiaDef(ctx.config, id);
  if (!def) return null;
  return (
    <div className="senda-pacto" data-testid={`senda-pacto-${id}`}>
      <ul>
        {def.efectos.map((e, i) => (
          <li key={i}>{describirEfectoReliquia(ctx, e)}</li>
        ))}
      </ul>
      <p className="senda-aviso" data-testid={`senda-pacto-aviso-${id}`}>
        {COMO_QUITAR.pacto}
      </p>
    </div>
  );
}

interface FichaProps {
  readonly ctx: SendaCtx;
  readonly run: RunState;
  readonly ficha: FichaAbierta;
  readonly onCerrar: () => void;
  /** Pasa a la ficha de otra unidad de la compañía (flechas de anterior y siguiente). */
  readonly onCambiar?: (key: string) => void;
}

const pctTexto = (x: number) => `${Math.round(x * 100)} %`;
const pvTexto = (x: number) => String(Math.round(x));

/** Icono de un arma según su forma: a distancia, preparada o cuerpo a cuerpo. */
function iconoArma(w: Weapon): string {
  if (w.reach.max >= 2) return "ui.combate.arco";
  if (w.preparationUt > 0) return "ui.combate.hacha";
  return "ui.combate.espada";
}

/** Mini rejilla con el alcance de un arma, un hechizo o la influencia de un apoyo (rejilla 9×9 del editor). */
function MiniRejilla({ forma, testid }: { forma: Shape; testid: string }) {
  const g = shapeGrid(forma);
  return (
    <span
      className="senda-mini-rejilla"
      data-testid={testid}
      data-alcance={g.reachCount}
      role="img"
      aria-label={`Alcance: ${g.reachCount} casillas`}
      style={{ gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)` }}
    >
      {g.cells.map((c) => (
        <span
          key={`${c.x},${c.y}`}
          className={`senda-mini-celda${c.center ? " senda-mini-celda--centro" : ""}${c.inReach ? " senda-mini-celda--alcance" : ""}`}
        />
      ))}
    </span>
  );
}

/**
 * Ficha de unidad en un popup (ESP-011 §5.2; BRIEF-C, reglas cerradas 11 y 17): tres columnas con la identidad, los
 * atributos con su desglose (`attrBreakdown`: base, una ficha por ajuste con su origen y el efectivo) y las acciones
 * con daño y acierto contra el rival tipo (`typicalRival`). Sirve para las unidades de la compañía y para las
 * rivales (con `rivalCatalog`, sin Experiencia ni historial). DEC-079.
 */
export function FichaUnidad({ ctx, run, ficha, onCerrar, onCambiar }: FichaProps) {
  const config = effectiveConfig(ctx, run.ascension);
  const rcat = rivalCatalog(ctx);
  const rivalTipo = typicalRival(ctx);
  const propia =
    ficha.kind === "propia" ? run.compania.find((x) => x.key === ficha.key) : undefined;
  if (ficha.kind === "propia" && !propia) return null;
  const unitId = propia ? propia.unitId : ficha.kind === "rival" ? ficha.unitId : "";
  const rank = propia ? propia.rank : ficha.kind === "rival" ? ficha.rank : 1;
  const def = rcat.units[unitId];
  const nombre = propia ? propia.nombre : (def?.name ?? unitId);
  const luzAhora = lightAt(config, run.reloj);
  // Catálogo de la batalla con la luz de ahora: las enseñanzas de la unidad entran como su variante.
  const cat = runCatalog(ctx, run, luzAhora);
  const battleId = propia ? unidadEnBatalla(cat, propia) : unitId;
  const defBatalla = cat.units[battleId] ?? def;
  const desglose = propia ? attrBreakdown(ctx, run, propia.key) : null;
  const attrs: Attrs = propia
    ? unitAttrs(ctx, run, propia.key)
    : ficha.kind === "rival" && ficha.attrs
      ? ficha.attrs
      : (def?.baseAttrs ?? rivalTipo.attrs);
  const afinidad = unitAffinity(ctx, unitId);
  const franjaAhora = slotAt(config, run.reloj);
  const max = propia ? unitMaxPv(ctx, run, propia.key) : maxPvFor(rcat.rules, attrs.VIT); // DEC-096
  const pmMax = Math.round(attrs.AM * PM_PER_AM);
  const siguiente = propia ? config.experiencia.umbrales[String(propia.rank + 1)] : undefined;
  const vigilia = inVigil(ctx, run);
  const agotamiento = config.aflicciones.lista.find((a) => a.id === config.reloj.vigilia.afliccion);
  const indice = propia ? run.compania.findIndex((u) => u.key === propia.key) : -1;
  const vecina = (d: number) =>
    run.compania[(indice + d + run.compania.length) % run.compania.length]?.key;
  const acciones = (defBatalla?.actions ?? []).filter((id, i, xs) => xs.indexOf(id) === i);
  const apoyo = defBatalla?.supportId ? cat.supports[defBatalla.supportId] : undefined;
  const huecos = propia ? Math.max(0, config.ensenanzas.accionesMax - accionesDe(ctx, propia)) : 0;
  const acertada = serAcertada(cat, rivalTipo, attrs);
  const contra = `contra un ${rivalTipo.unit.name} de rango ${rivalTipo.rank}`;
  // Ola 3.1: ¿alguna acción tiene tirada (acierto < 100 %)? Con v2 las armas nunca fallan.
  const conTirada = acciones.some((id) => {
    const w = cat.weapons[id];
    if (w) return textoAcierto(numerosArma(cat, w, attrs, rivalTipo).acierto) !== null;
    const sp = cat.spells[id];
    return !!sp && sp.failChance > 0;
  });
  // Efecto de la luz de cada franja (las cuatro del día; la de ahora, marcada).
  const franjas = config.reloj.franjas.map((f) => ({
    franja: f.id,
    luz: f.luz,
    ajustes: propia
      ? ATTRS.flatMap((a) =>
          (attrBreakdown(ctx, run, propia.key, f.luz)[a]?.ajustes ?? []).filter(
            (x) => x.causa === "afinidad",
          ),
        )
      : [],
  }));
  return (
    <Popup
      titulo={`Ficha de ${nombre}`}
      abierto
      onCerrar={onCerrar}
      ancho={1040}
      testId="senda-ficha"
    >
      <div
        className="senda-ficha"
        data-unidad={propia?.key ?? unitId}
        data-bando={propia ? "compania" : "rival"}
      >
        <section
          className="senda-ficha-col senda-ficha-identidad"
          data-testid="senda-ficha-identidad"
        >
          {def && (
            <Retrato
              unit={def}
              unitId={unitId}
              bando={propia ? "compania" : "rival"}
              size={150} // EXP-CARTUCHO (DEC-087, mockup 06-ficha): sprite grande de cuerpo entero
              etiqueta={def.name}
              {...(propia ? { rango: rank } : {})} // DEC-090: aro de veteranía de la compañía
            />
          )}
          <h3>
            {nombre}
            <span className="senda-nota"> · {def?.name ?? unitId}</span>
          </h3>
          {/* P-17: abierta desde la batalla, los estados alterados que tiene ahora, con lo que hacen. */}
          {ficha.estados && ficha.estados.length > 0 && (
            <EstadosLista
              unitId={propia?.key ?? unitId}
              estados={ficha.estados}
              titulo="Estados en esta batalla"
            />
          )}
          <p className="senda-nota" data-testid="senda-ficha-clase">
            {(def && rcat.classes[def.classId]?.name) ?? def?.classId ?? ""}
          </p>
          <p data-testid="senda-ficha-rango" data-rango={rank} aria-label={`Rango ${rank}`}>
            {Array.from({ length: rank }, (_, i) => (
              <Icono key={i} id="ui.recurso.rango" size={16} />
            ))}{" "}
            Rango {rank}
          </p>
          {propia && (
            <div
              className="senda-ficha-exp"
              data-testid="senda-ficha-exp"
              data-exp={propia.experiencia}
              data-siguiente={siguiente ?? ""}
            >
              <Icono id="ui.recurso.exp" size={16} /> {propia.experiencia} de Experiencia
              {siguiente !== undefined ? (
                <>
                  {" "}
                  · rango {propia.rank + 1} con {siguiente} (faltan{" "}
                  {Math.max(0, siguiente - propia.experiencia)})
                  <span
                    className="senda-barra"
                    role="meter"
                    aria-label="Experiencia hacia el rango siguiente"
                    aria-valuemin={0}
                    aria-valuemax={siguiente}
                    aria-valuenow={Math.min(propia.experiencia, siguiente)}
                  >
                    <span
                      className="senda-barra-relleno"
                      style={{
                        width: `${Math.min(100, Math.round((propia.experiencia / siguiente) * 100))}%`,
                      }}
                    />
                  </span>
                </>
              ) : (
                " · rango máximo"
              )}
            </div>
          )}
          <p data-testid="senda-ficha-pv" data-pv={propia ? propia.pv : max} data-pv-max={max}>
            <Icono id="ui.recurso.pv" size={16} /> PV {propia ? propia.pv : max}/{max} ·{" "}
            <Icono id="ui.recurso.pm" size={16} /> PM {pmMax}
          </p>
          <div
            data-testid="senda-ficha-afinidad"
            data-afinidad={afinidad.afinidad}
            data-attr={afinidad.attr ?? ""}
          >
            <p>
              Afinidad de luz: {AFINIDAD_TEXTO[afinidad.afinidad]}
              {afinidad.attr
                ? ` · atributo de luz: ${ATTR_TEXTO[afinidad.attr]} (${afinidad.attr})`
                : ""}
            </p>
            <ol className="senda-ficha-franjas">
              {franjas.map((f) => (
                <li
                  key={f.franja}
                  className={`senda-ficha-franja${f.franja === franjaAhora ? " senda-ficha-franja--actual" : ""}`}
                  data-testid={`senda-ficha-franja-${f.franja}`}
                  data-actual={f.franja === franjaAhora ? "true" : "false"}
                  data-ajustes={f.ajustes.length}
                  style={{ color: `var(--pd-${f.franja})` }}
                >
                  <Icono id={ICONO_FRANJA[f.franja]} size={18} />
                  <span className="senda-ficha-franja-texto">
                    {FRANJA_NOMBRE[f.franja]}
                    {propia
                      ? `: ${f.ajustes.length === 0 ? "sin cambios" : f.ajustes.map((x) => `${x.attr} ${x.delta > 0 ? "+" : ""}${x.delta}`).join(", ")}`
                      : ""}
                  </span>
                </li>
              ))}
            </ol>
          </div>
          {propia && (
            <>
              <h4>Cicatrices</h4>
              <ul
                className="senda-huecos"
                data-testid={propia.cicatrices.length > 0 ? "senda-ficha-cicatrices" : undefined}
              >
                {Array.from({ length: config.caidas.maxCicatrices }, (_, i) => {
                  const c = propia.cicatrices[i];
                  const dc = c ? config.caidas.cicatrices.find((x) => x.id === c.id) : undefined;
                  return c ? (
                    // P-17: la cicatriz dice qué hace (atributo y valor del catálogo) y que es para siempre.
                    <li
                      key={i}
                      className="senda-hueco senda-hueco--lleno"
                      data-testid={`senda-ficha-cicatriz-${c.id}`}
                    >
                      <Icono id="ui.recurso.cicatriz" size={16} />{" "}
                      <strong>{dc?.name ?? c.id}</strong>
                      {c.attr
                        ? `: ${ayudaDe(ICONO_ATRIBUTO[c.attr]).nombre} ${String(dc?.delta ?? -1).replace("-", "−")} para el resto de la senda (secuela de una caída).`
                        : ": sin efecto (el atributo ya estaba al mínimo)."}
                    </li>
                  ) : (
                    <li key={i} className="senda-hueco" data-testid="senda-ficha-hueco-cicatriz">
                      Hueco libre: sin cicatriz
                    </li>
                  );
                })}
              </ul>
              <h4>Aflicciones</h4>
              {propia.aflicciones.length === 0 && !vigilia && (
                <p className="senda-nota" data-testid="senda-ficha-sin-aflicciones">
                  Ninguna: le quedan {config.aflicciones.maxPorUnidad} huecos libres.
                </p>
              )}
              {(propia.aflicciones.length > 0 || vigilia) && (
                <ul className="senda-huecos" data-testid="senda-ficha-aflicciones">
                  {propia.aflicciones.map((a, i) => {
                    const d = config.aflicciones.lista.find((x) => x.id === a.id);
                    return (
                      <li
                        key={`${a.id}-${i}`}
                        className="senda-hueco senda-hueco--lleno"
                        data-testid={`senda-ficha-afliccion-${a.id}`}
                        data-restantes={a.restantes}
                      >
                        <Icono id="ui.recurso.afliccion" size={16} />{" "}
                        <strong>{d?.name ?? a.id}</strong>
                        {d && `: ${d.description}`} · le quedan {a.restantes}{" "}
                        {a.restantes === 1 ? "batalla ganada" : "batallas ganadas"}. Se quita antes
                        pagando en un mercado o acampando en un campamento.
                      </li>
                    );
                  })}
                  {vigilia && agotamiento && (
                    <li
                      className="senda-hueco senda-hueco--lleno"
                      data-testid="senda-ficha-vigilia"
                    >
                      <strong>{agotamiento.name}</strong> (vigilia): {agotamiento.description} Dura
                      hasta que la compañía acampe.
                    </li>
                  )}
                </ul>
              )}
              <h4>Historial</h4>
              <p
                data-testid="senda-ficha-historial"
                data-batallas={propia.historial.batallas}
                data-bajas={propia.historial.bajas}
              >
                {propia.historial.batallas} batallas · {propia.historial.bajas} bajas causadas · más
                valiosa {propia.historial.masValiosa}{" "}
                {propia.historial.masValiosa === 1 ? "vez" : "veces"} · {propia.historial.caidas}{" "}
                {propia.historial.caidas === 1 ? "caída" : "caídas"}
              </p>
            </>
          )}
        </section>
        <section className="senda-ficha-col" data-testid="senda-ficha-atributos">
          <h4>Atributos</h4>
          <ul className="senda-ficha-attrs">
            {ATTRS.map((a) => {
              const d = desglose?.[a];
              const base = d ? d.base : attrs[a];
              const efectivo = d ? d.efectivo : attrs[a];
              const cambio = efectivo > base ? "mejora" : efectivo < base ? "empeora" : "igual";
              return (
                <li
                  key={a}
                  className="senda-ficha-attr"
                  data-testid={`senda-ficha-attr-${a}`}
                  data-propio={propia ? propia.attrs[a] : attrs[a]}
                  data-ahora={efectivo}
                  data-base={base}
                  data-efectivo={efectivo}
                  data-cambio={cambio}
                >
                  <Ayuda id={ICONO_ATRIBUTO[a]}>
                    <Icono id={ICONO_ATRIBUTO[a]} size={20} etiqueta={ATTR_TEXTO[a]} />
                  </Ayuda>
                  <span className="senda-ficha-attr-nombre">
                    {ATTR_TEXTO[a]} <span className="senda-nota">({a})</span>
                  </span>
                  <span className="senda-ficha-attr-base" data-testid={`senda-ficha-base-${a}`}>
                    {base}
                  </span>
                  <span className="senda-ficha-fichas">
                    {(d?.ajustes ?? []).map((x, i) => (
                      <span
                        key={i}
                        className={`senda-ficha-ajuste senda-ficha-ajuste--${x.delta < 0 ? "empeora" : "mejora"}`}
                        data-testid={`senda-ficha-ajuste-${a}-${i}`}
                        data-causa={x.causa}
                        data-origen={x.origen ?? ""}
                        data-delta={x.delta}
                        title={origenTexto(config, x.causa, x.origen)}
                      >
                        {x.delta > 0 ? "+" : "−"}
                        {Math.abs(x.delta)} {origenTexto(config, x.causa, x.origen)}
                      </span>
                    ))}
                  </span>
                  <strong
                    className={`senda-ficha-attr-efectivo senda-ficha-attr-efectivo--${cambio}`}
                    data-testid={`senda-ficha-efectivo-${a}`}
                  >
                    {efectivo}
                  </strong>
                </li>
              );
            })}
          </ul>
          {!propia && (
            <p className="senda-nota" data-testid="senda-ficha-rival-nota">
              {ficha.kind === "rival" && ficha.attrs
                ? "Atributos con los que combate."
                : `Atributos de su arquetipo; los puntos del rango ${rank} se reparten al empezar la batalla.`}
            </p>
          )}
        </section>
        <section className="senda-ficha-col" data-testid="senda-ficha-columna-acciones">
          <h4>Acciones</h4>
          <p
            className="senda-nota"
            data-testid="senda-ficha-rival-tipo"
            data-unidad={rivalTipo.unitId}
            data-rango={rivalTipo.rank}
          >
            {conTirada ? "Daño y acierto" : "Daño"} {contra}.
          </p>
          <ul
            className="senda-ficha-acciones"
            data-testid="senda-ficha-acciones"
            data-acciones={propia ? accionesDe(ctx, propia) : acciones.length}
            data-max={config.ensenanzas.accionesMax}
          >
            {acciones.map((id) => {
              const w = cat.weapons[id];
              const sp = cat.spells[id];
              if (w) {
                const n = numerosArma(cat, w, attrs, rivalTipo);
                return (
                  <li
                    key={id}
                    className="senda-ficha-accion"
                    data-testid={`senda-ficha-accion-${id}`}
                    data-tipo="arma"
                    data-danio={n.danio.expected.toFixed(2)}
                    data-acierto={n.acierto.toFixed(3)}
                    data-ut={n.ut}
                    data-preparada={n.preparacion > 0 ? "true" : "false"}
                  >
                    <Icono id={iconoArma(w)} size={22} />
                    <span className="senda-ficha-accion-datos">
                      <strong>{w.name}</strong>
                      <span>
                        Daño {pvTexto(n.danio.expected)} PV ({pvTexto(n.danio.min)}–
                        {pvTexto(n.danio.max)})
                        {/* Ola 3.1: sin tirada (v2) no se dice «acierto 100 %». */}
                        {textoAcierto(n.acierto) && ` · ${textoAcierto(n.acierto)}`}
                      </span>
                      <span>
                        <Icono id="ui.tiempo.ut" size={14} /> {n.ut} UT
                        {n.preparacion > 0 && (
                          <span
                            className="senda-etiqueta"
                            data-testid={`senda-ficha-preparada-${id}`}
                          >
                            {" "}
                            <Icono id="ui.tiempo.carga" size={14} /> preparada: golpea{" "}
                            {n.preparacion} UT después
                          </span>
                        )}
                      </span>
                    </span>
                    <MiniRejilla forma={w.reach} testid={`senda-ficha-alcance-${id}`} />
                  </li>
                );
              }
              if (sp)
                return (
                  <li
                    key={id}
                    className="senda-ficha-accion"
                    data-testid={`senda-ficha-accion-${id}`}
                    data-tipo="hechizo"
                    data-ut={utHechizo(cat, sp, attrs)}
                  >
                    <Icono id="ui.combate.hechizo" size={22} />
                    <span className="senda-ficha-accion-datos">
                      <strong>{sp.name}</strong>
                      <span>
                        <Icono id="ui.recurso.pm" size={14} /> {sp.pmCost} PM · acierto{" "}
                        {pctTexto(1 - sp.failChance)}
                      </span>
                      <span>
                        <Icono id="ui.tiempo.ut" size={14} /> {utHechizo(cat, sp, attrs)} UT
                      </span>
                    </span>
                    <MiniRejilla forma={sp.reach} testid={`senda-ficha-alcance-${id}`} />
                  </li>
                );
              return null;
            })}
            {Array.from({ length: huecos }, (_, i) => (
              <li key={`hueco-${i}`} className="senda-hueco" data-testid="senda-ficha-hueco-accion">
                Hueco libre: admite una enseñanza
              </li>
            ))}
          </ul>
          {apoyo && (
            <div className="senda-ficha-apoyo" data-testid="senda-ficha-apoyo">
              <p>
                <Icono id="ui.combate.apoyo" size={20} /> Apoyo: <strong>{apoyo.name}</strong>
                <MiniRejilla forma={apoyo.influence} testid="senda-ficha-influencia" />
              </p>
              {/* DEC-084: qué da el apoyo, a quién y cuándo (antes solo se veía su nombre y su zona). */}
              <p
                className="senda-ficha-apoyo-efecto"
                data-testid="senda-ficha-apoyo-efecto"
                data-orden={explicarApoyo(apoyo).orden}
                data-efecto={explicarApoyo(apoyo).efecto}
              >
                {explicarApoyo(apoyo).texto}
              </p>
            </div>
          )}
          {acertada && (
            // P-05: «Aguante ante un rival tipo»: quién golpea (el rival tipo, `typicalRival`), con qué arma, acierto,
            // daño medio sobre los PV máximos y golpes para derribarla; todo del núcleo (DEC-079).
            <div
              className="senda-ficha-aguante"
              data-testid="senda-ficha-ser-acertada"
              data-acierto={acertada.acierto.toFixed(3)}
              data-danio={acertada.danio.expected.toFixed(2)}
              data-pv-max={max}
              data-golpes={acertada.danio.hitsToKill ?? ""}
            >
              <h4>Aguante ante un rival tipo</h4>
              <p className="senda-nota" data-testid="senda-ficha-aguante-texto">
                {textoAguante(rivalTipo, acertada, max, Boolean(propia))}
              </p>
            </div>
          )}
          {propia && (
            <>
              <h4>Enseñanzas</h4>
              {propia.ensenanzas.length === 0 ? (
                <p className="senda-nota" data-testid="senda-ficha-sin-ensenanzas">
                  No ha aprendido nada todavía.
                </p>
              ) : (
                <ul data-testid="senda-ficha-ensenanzas" data-cantidad={propia.ensenanzas.length}>
                  {propia.ensenanzas.map((e, i) => (
                    <li
                      key={`${e.id}-${i}`}
                      data-testid={`senda-ficha-ensenanza-${i}`}
                      data-id={e.id}
                    >
                      <strong>{describirEnsenanza(ctx, config, e.tipo, e.id)}</strong>
                      <ul>
                        {LUCES.map((l) => {
                          const c = runCatalog(ctx, run, l);
                          const enBatalla =
                            ensenanzasEnBatalla(ctx, c, propia)[i]?.enBatalla ?? e.id;
                          const texto = numerosEntrada(c, enBatalla);
                          return (
                            <li
                              key={l}
                              data-testid={`senda-ficha-ensenanza-${i}-${l}`}
                              data-numeros={texto}
                            >
                              <IconoLuz luz={l} /> {LUZ_TEXTO[l]}: {texto}
                            </li>
                          );
                        })}
                      </ul>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </section>
      </div>
      <div className="botones senda-ficha-pie">
        {propia && onCambiar && run.compania.length > 1 && (
          <>
            <button
              type="button"
              data-testid="senda-ficha-anterior"
              aria-label="Unidad anterior"
              onClick={() => {
                const k = vecina(-1);
                if (k) onCambiar(k);
              }}
            >
              <Icono id="ui.accion.flecha" size={18} className="senda-flecha-atras" /> Anterior
            </button>
            <button
              type="button"
              data-testid="senda-ficha-siguiente"
              aria-label="Unidad siguiente"
              onClick={() => {
                const k = vecina(1);
                if (k) onCambiar(k);
              }}
            >
              Siguiente <Icono id="ui.accion.flecha" size={18} />
            </button>
          </>
        )}
        <button type="button" data-testid="senda-ficha-cerrar" onClick={onCerrar}>
          Cerrar
        </button>
      </div>
    </Popup>
  );
}

/** De dónde sale un ajuste: el nombre de la reliquia, aflicción, modificador o cicatriz, o su causa. */
function origenTexto(
  config: ReturnType<typeof effectiveConfig>,
  causa: AjusteAtributo["causa"],
  origen: string | null,
): string {
  if (origen) {
    const nombre =
      config.reliquias.lista.find((r) => r.id === origen)?.name ??
      config.aflicciones.lista.find((x) => x.id === origen)?.name ??
      config.modificadores.find((m) => m.id === origen)?.name ??
      config.caidas.cicatrices.find((c) => c.id === origen)?.name;
    if (nombre) return nombre;
  }
  return CAUSA_TEXTO[causa];
}

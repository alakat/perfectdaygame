/**
 * Inicio de La Senda y elección de compañía (ESP-008 §6.1 y §11.1): «Continuar» si hay una senda guardada,
 * «Senda nueva» con semilla opcional y validada, confirmación antes de sustituir una senda guardada y avisos
 * de guardado que no se puede cargar. DEC-054.
 */
import { useMemo, useState } from "react";
import {
  createRun,
  deadline,
  unitAffinity,
  unitMaxPv,
  type RunState,
  type SendaCtx,
} from "@perfectday/senda";
import type { LecturaCronica } from "../../game/senda/cronica";
import type { Guardado } from "../../game/senda/storage";
import {
  ATTR_TEXTO,
  descripcionDesbloqueo,
  formatMomento,
  MAX_SEMILLA,
  parseSemilla,
  semillaAlAzar,
} from "../../game/senda/format";
import { ATTRS } from "@perfectday/content";
import { Icono } from "../base/Icono";
import { SpriteUnidad } from "../cartucho";
import { EscenaIso, Lapida } from "../cartucho/EscenaIso";
import { SelloModo } from "./comun";
import { CronicaVista } from "./Cronica";

/** Cómo se empieza una senda: con una semilla o como senda del día (la semilla la pone el núcleo). */
export interface Arranque {
  readonly seed: number;
  readonly dia: string | null;
}

/**
 * ¿Es un día válido para la senda del día? Lo decide el núcleo: `createRun` comprueba el día antes que nada y
 * devuelve DIA_INVALIDO si no tiene la forma AAAA-MM-DD o no es una fecha real (ESP-009 §3.3).
 */
export function diaValido(ctx: SendaCtx, dia: string): boolean {
  const r = createRun(ctx, { seed: 0, companyId: "", dia });
  return r.ok || r.code !== "DIA_INVALIDO";
}

const AVISO_GUARDADO: Readonly<Record<string, string>> = {
  FORMATO: "La senda guardada está dañada y no se puede cargar.",
  VERSION: "La senda guardada es de una versión del guardado que este juego no conoce.",
  // DEC-096: la senda es de otro conjunto de reglas (otra escala de PV y otra fórmula de daño); no se convierte.
  REGLAS_DISTINTAS:
    "Tu senda guardada se jugaba con otras reglas de combate y no se puede continuar. Empieza una senda nueva.",
  CONFIG_DISTINTA: "Esta senda se guardó con otra versión de las reglas y no se puede continuar.",
};

interface InicioProps {
  readonly ctx: SendaCtx;
  readonly guardado: Guardado;
  readonly sinAlmacenamiento: boolean;
  /** Texto crudo de ?semilla= (null si no llegó). */
  readonly semillaUrl: string | null;
  /** Texto crudo de ?dia= (null si no llegó). */
  readonly diaUrl: string | null;
  /** Fecha de hoy (UTC, AAAA-MM-DD). */
  readonly hoy: string;
  readonly cronica: LecturaCronica;
  /** El tutorial jugable tiene lecciones sin completar (R3: se sugiere antes de la senda). */
  readonly tutorialPendiente: boolean;
  readonly onContinuar: (run: RunState) => void;
  readonly onNueva: (arranque: Arranque) => void;
  readonly onSalir: () => void;
}

export function InicioSenda({
  ctx,
  guardado,
  sinAlmacenamiento,
  semillaUrl,
  diaUrl,
  hoy,
  cronica,
  tutorialPendiente,
  onContinuar,
  onNueva,
  onSalir,
}: InicioProps) {
  const urlValida = semillaUrl !== null && parseSemilla(semillaUrl) !== null;
  const [texto, setTexto] = useState(urlValida ? (semillaUrl ?? "") : "");
  const [errorSemilla, setErrorSemilla] = useState<string | null>(
    semillaUrl !== null && !urlValida ? semillaUrl : null,
  );
  const [propuesta, setPropuesta] = useState(semillaAlAzar);
  const [confirmar, setConfirmar] = useState<Arranque | null>(null);
  const enCurso = guardado.kind === "valido" && guardado.run.fase !== "fin";
  // Senda del día: la de ?dia= si es válida; si no, la de hoy, con aviso (como el reto diario).
  const diaInvalido = diaUrl !== null && !diaValido(ctx, diaUrl);
  const delDia = diaUrl !== null && !diaInvalido ? diaUrl : hoy;
  const mejorDelDia = cronica.cronica.mejoresDelDia[delDia];

  const arrancar = (a: Arranque) => (enCurso ? setConfirmar(a) : onNueva(a));

  const nueva = () => {
    const t = texto.trim();
    let seed: number;
    if (t === "") seed = semillaAlAzar();
    else {
      const s = parseSemilla(t);
      if (s === null) {
        setErrorSemilla(t);
        setPropuesta(semillaAlAzar());
        return;
      }
      seed = s;
    }
    setErrorSemilla(null);
    arrancar({ seed, dia: null });
  };

  return (
    <main className="senda-inicio" data-testid="senda-inicio">
      <h2>La Senda</h2>
      <p>
        Lleva a tu compañía de batalla en batalla por La Marca. El reloj de la senda no se para: la
        franja de llegada decide la luz con la que lucharás.
      </p>
      {tutorialPendiente && (
        <p className="senda-aviso" data-testid="senda-tutorial">
          ¿Primera vez? La Senda encadena muchas batallas: te recomendamos completar antes el{" "}
          <a href="?modo=tutorial" data-testid="senda-tutorial-ir">
            tutorial jugable
          </a>
          .
        </p>
      )}
      {guardado.kind === "invalido" && (
        <p
          className="aviso-error"
          role="alert"
          data-testid="senda-guardado-invalido"
          data-code={guardado.code}
        >
          {AVISO_GUARDADO[guardado.code]} Puedes empezar otra senda; la guardada se sustituirá
          cuando lo hagas.
        </p>
      )}
      {sinAlmacenamiento && (
        <p className="senda-aviso" data-testid="senda-sin-guardado">
          Este navegador no deja guardar: podrás jugar, pero la senda no se podrá continuar otro
          día.
        </p>
      )}
      {enCurso && guardado.kind === "valido" && (
        <section className="senda-tarjeta">
          <h3>Senda guardada</h3>
          <p data-testid="senda-guardada-resumen">
            Semilla {guardado.run.seed} · {guardado.run.compania.length} unidades ·{" "}
            {guardado.run.provisiones} provisiones{" "}
            <SelloModo muertePermanente={guardado.run.muertePermanente} />
          </p>
          <button
            type="button"
            className="senda-principal"
            data-testid="senda-continuar"
            onClick={() => onContinuar(guardado.run)}
          >
            Continuar
          </button>
        </section>
      )}
      <section className="senda-tarjeta">
        <h3>Senda nueva</h3>
        <label>
          Semilla (opcional, de 0 a {MAX_SEMILLA.toLocaleString("es-ES")}):{" "}
          <input
            type="text"
            inputMode="numeric"
            data-testid="senda-semilla"
            value={texto}
            placeholder="al azar"
            onChange={(e) => setTexto(e.target.value)}
          />
        </label>{" "}
        <button type="button" data-testid="senda-nueva" onClick={nueva}>
          Senda nueva
        </button>
        {errorSemilla !== null && (
          <p className="aviso-error" role="alert" data-testid="senda-semilla-error">
            «{errorSemilla}» no es una semilla válida: escribe solo cifras, de 0 a{" "}
            {MAX_SEMILLA.toLocaleString("es-ES")}. ¿Probamos con{" "}
            <button
              type="button"
              className="senda-enlace"
              data-testid="senda-semilla-propuesta"
              data-semilla={propuesta}
              onClick={() => {
                setTexto(String(propuesta));
                setErrorSemilla(null);
              }}
            >
              {propuesta}
            </button>
            ?
          </p>
        )}
      </section>
      <section
        className="senda-tarjeta"
        data-testid="senda-dia"
        data-dia={delDia}
        data-mejor={mejorDelDia ?? ""}
      >
        <h3>Senda del día</h3>
        {diaInvalido && (
          <p className="aviso-error" role="alert" data-testid="senda-dia-invalido">
            El día indicado en la dirección no es válido: se juega la senda del día de hoy.
          </p>
        )}
        <p>
          La senda del <strong data-testid="senda-dia-fecha">{delDia}</strong>: la misma para todos
          ese día.{" "}
          <span data-testid="senda-dia-mejor">
            {mejorDelDia === undefined
              ? "Aún no la has terminado."
              : `Tu mejor puntuación: ${mejorDelDia}.`}
          </span>
        </p>
        <button
          type="button"
          data-testid="senda-del-dia"
          onClick={() => arrancar({ seed: 0, dia: delDia })}
        >
          Jugar la senda del día
        </button>
      </section>
      <CronicaVista ctx={ctx} lectura={cronica} />
      {confirmar !== null && (
        <div
          className="senda-dialogo"
          role="dialog"
          aria-label="Sustituir la senda guardada"
          data-testid="senda-confirmar-sustituir"
        >
          <p>
            Ya tienes una senda en curso. Si empiezas otra, la guardada se perderá cuando elijas
            compañía.
          </p>
          <div className="botones">
            <button
              type="button"
              data-testid="senda-confirmar-si"
              onClick={() => {
                const a = confirmar;
                setConfirmar(null);
                onNueva(a);
              }}
            >
              Empezar otra
            </button>
            <button
              type="button"
              data-testid="senda-confirmar-no"
              onClick={() => setConfirmar(null)}
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
      <button type="button" data-testid="senda-salir" onClick={onSalir}>
        Volver al inicio
      </button>
    </main>
  );
}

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

/**
 * Las compañías con su vista previa: `createRun(ctx, { seed, companyId, ascension, dia, desbloqueos })`, sin
 * guardarla. Una compañía bloqueada (COMPANIA_BLOQUEADA) se ve con lo que hay que hacer para conseguirla, y una
 * ascensión no desbloqueada (ASCENSION_BLOQUEADA) no se puede elegir: lo decide el núcleo.
 */
export function ElegirCompania({ ctx, arranque, desbloqueos, onElegir, onVolver }: CompaniaProps) {
  const [ascension, setAscension] = useState(0);
  // DEC-080: el modo se elige al empezar y no cambia; por defecto, el de la configuración.
  const [muertePermanente, setMuertePermanente] = useState(
    ctx.config.modos.porDefecto === "permanente",
  );
  const { seed, dia } = arranque;
  const crear = (companyId: string, asc: number) =>
    createRun(ctx, { seed, companyId, ascension: asc, dia, desbloqueos, muertePermanente });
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
  const mult = String(ctx.config.modos.muertePermanente.multPuntuacion).replace(".", ",");
  // Una compañía siempre disponible sirve para preguntar al núcleo por cada ascensión.
  const libre = ctx.config.companias.find((c) => !c.desbloqueo)?.id ?? "";
  const ascensiones = [...ctx.config.ascensiones]
    .sort((a, b) => a.nivel - b.nivel)
    .map((a) => {
      const r = crear(libre, a.nivel);
      const abierta = r.ok || r.code !== "ASCENSION_BLOQUEADA";
      const requisito = ctx.config.desbloqueos.find(
        (d) => d.otorga.kind === "ascension" && d.otorga.nivel === a.nivel,
      );
      return { a, abierta, requisito, plazo: r.ok ? deadline(ctx, r.run) : null };
    });
  const elegida = ascensiones.find((x) => x.a.nivel === ascension);
  const semillaReal = previas.find((p) => p.r.ok)?.r;
  const seedMostrada = semillaReal?.ok ? semillaReal.run.seed : seed;
  // EXP-CARTUCHO carril C (DEC-086, mockup pixel-A-isometrico/02-compania): compañías lado a lado, cada una con su
  // escena isométrica y los sprites de sus unidades (DEC-087); debajo, el conmutador del modo con su frase y la
  // semilla. Cada compañía lleva su botón «Elegir … y empezar con/sin muerte permanente».
  const modoTexto = muertePermanente ? "con muerte permanente" : "sin muerte permanente";
  return (
    <main
      className="senda-companias cc-companias"
      data-testid="senda-companias"
      data-semilla={seedMostrada}
      data-dia={dia ?? ""}
      data-ascension={ascension}
    >
      <header className="cc-titulo-pantalla">
        <span className="cc-titulo-flecha" aria-hidden="true">
          ➔
        </span>
        <h2>Elige tu compañía</h2>
        <span className="cc-titulo-flecha cc-titulo-flecha--izq" aria-hidden="true">
          ➔
        </span>
      </header>
      <ul className="senda-lista cc-companias-lista">
        {previas.map(({ c, r }, ci) => {
          const requisito = c.desbloqueo
            ? ctx.config.desbloqueos.find((d) => d.id === c.desbloqueo)
            : undefined;
          const bloqueada = !r.ok && r.code === "COMPANIA_BLOQUEADA";
          const luz = luzDeCompania(c.units.map((ref) => unitAffinity(ctx, ref.unitId).afinidad));
          return (
            <li
              key={c.id}
              className={`c-ventana cc-compania${bloqueada ? " senda-bloqueada" : ""}`}
              data-testid={`senda-compania-ficha-${c.id}`}
              data-bloqueada={bloqueada ? "true" : "false"}
            >
              <header className="c-ventana-cabecera cc-compania-cabecera">
                <span
                  className="cc-compania-luz"
                  role="img"
                  aria-label={`Luz ${AFINIDAD_TEXTO[luz]}`}
                  title={`Luz ${AFINIDAD_TEXTO[luz]}`}
                >
                  <Icono id={AFINIDAD_ICONO[luz]} size={24} />
                </span>
                <h3 className="c-ventana-titulo">{c.name}</h3>
                {bloqueada && <Icono id="ui.accion.candado" size={20} />}
              </header>
              <EscenaIso
                cols={6}
                filas={6}
                cortado={28}
                semilla={31 + ci * 7}
                tono={luz === "nocturna" ? "noche" : luz === "crepuscular" ? "ocaso" : "pradera"}
                className="cc-compania-escena"
              >
                <ul
                  className="senda-retratos cc-compania-sprites"
                  data-testid={`senda-compania-retratos-${c.id}`}
                >
                  {c.units.map((ref, i) => {
                    const def = ctx.catalog.units[ref.unitId];
                    const af = unitAffinity(ctx, ref.unitId);
                    return (
                      <li
                        key={i}
                        className="senda-retrato-compania cc-compania-unidad"
                        data-testid={`senda-compania-retrato-${c.id}-${i}`}
                        data-unidad={ref.unitId}
                        data-afinidad={af.afinidad}
                      >
                        {def ? (
                          <SpriteUnidad
                            unit={def}
                            unitId={ref.unitId}
                            bando="compania"
                            size={48} // EXP-ARTE (DEC-089): media escala exacta, proporcionadas
                            proporcional
                            apagado={bloqueada}
                            etiqueta={def.name}
                          />
                        ) : (
                          <span className="cc-compania-azar" role="img" aria-label="Al azar">
                            ?
                          </span>
                        )}
                        <span className="cc-compania-nombre">
                          <span
                            className="senda-afinidad"
                            title={`Luz ${AFINIDAD_TEXTO[af.afinidad]}`}
                            aria-label={`Afinidad de luz ${AFINIDAD_TEXTO[af.afinidad]}`}
                            role="img"
                          >
                            <Icono id={AFINIDAD_ICONO[af.afinidad]} size={14} />
                          </span>
                          {def?.name ?? "Al azar"}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </EscenaIso>
              <div className="c-ventana-cuerpo cc-compania-cuerpo">
                <p className="cc-compania-descripcion">{c.description}</p>
                {r.ok ? (
                  <>
                    <p
                      className="c-etiqueta cc-compania-provisiones"
                      data-testid={`senda-compania-provisiones-${c.id}`}
                      data-valor={r.run.provisiones}
                    >
                      <Icono id="ui.recurso.prov" size={16} /> Provisiones iniciales:{" "}
                      {r.run.provisiones}
                    </p>
                    <details className="cc-compania-detalle">
                      <summary>Unidades</summary>
                      <ul className="senda-unidades">
                        {r.run.compania.map((u) => {
                          const af = unitAffinity(ctx, u.unitId);
                          return (
                            <li key={u.key}>
                              <strong>{u.nombre}</strong>,{" "}
                              {ctx.catalog.units[u.unitId]?.name ?? u.unitId} · rango {u.rank} · PV{" "}
                              {unitMaxPv(ctx, r.run, u.key)} · luz {AFINIDAD_TEXTO[af.afinidad]}
                              {af.attr ? ` (${ATTR_TEXTO[af.attr]})` : ""}
                              <br />
                              <small>
                                {ATTRS.filter((a) => a !== "VIT")
                                  .map((a) => `${a} ${u.attrs[a]}`)
                                  .join(" · ")}
                              </small>
                            </li>
                          );
                        })}
                      </ul>
                    </details>
                    <button
                      type="button"
                      className="senda-principal c-boton c-boton--principal cc-compania-empezar"
                      data-testid={`senda-compania-${c.id}`}
                      onClick={() => onElegir(r.run)}
                    >
                      <span className="pd-sr">Elegir {c.name} y </span>
                      <span className="cc-mayuscula">empezar {modoTexto}</span>
                    </button>
                  </>
                ) : bloqueada ? (
                  <>
                    <p className="senda-aviso" data-testid={`senda-compania-bloqueada-${c.id}`}>
                      Bloqueada.{" "}
                      {requisito
                        ? descripcionDesbloqueo(requisito)
                        : "Se desbloquea en la crónica."}
                    </p>
                    <button type="button" data-testid={`senda-compania-${c.id}`} disabled>
                      Bloqueada
                    </button>
                  </>
                ) : (
                  <p className="aviso-error">No disponible: {r.message}</p>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <section className="c-ventana senda-modo cc-modo" data-testid="senda-modo">
        <Lapida size={72} className="cc-modo-lapida" />
        <div className="cc-modo-texto">
          <h3>Muerte permanente</h3>
          <p
            className="senda-nota"
            data-testid="senda-modo-frase"
            data-modo={muertePermanente ? "permanente" : "clasico"}
          >
            {muertePermanente
              ? `Quien cae en combate no vuelve. La puntuación vale × ${mult}`
              : "Las unidades caen y vuelven heridas; pueden quedar con cicatrices"}
          </p>
        </div>
        <label className="senda-modo-selector cc-conmutador">
          <input
            type="checkbox"
            role="switch"
            data-testid="modo-muerte-permanente"
            checked={muertePermanente}
            onChange={(e) => setMuertePermanente(e.target.checked)}
          />
          <span className="cc-conmutador-pista" aria-hidden="true">
            <span className="cc-conmutador-boton" />
          </span>
          <span className="pd-sr">Muerte permanente</span>
          <span className="cc-conmutador-estado" aria-hidden="true">
            {muertePermanente ? "Activada" : "Desactivada"}
          </span>
        </label>
      </section>
      <section className="c-ventana cc-pie" data-testid="senda-ascensiones">
        <p className="cc-semilla">
          {dia ? (
            <>
              Senda del día <strong data-testid="senda-dia-elegido">{dia}</strong> ·{" "}
            </>
          ) : null}
          <span className="cc-semilla-rotulo">Semilla</span>{" "}
          <code className="cc-semilla-valor" data-testid="senda-semilla-elegida">
            {dia ? seedMostrada : seed}
          </code>
        </p>
        <label className="cc-ascension">
          <span className="cc-semilla-rotulo">Ascensión</span>{" "}
          <select
            data-testid="senda-ascension"
            value={ascension}
            onChange={(e) => setAscension(Number(e.target.value))}
          >
            <option value={0}>Sin ascensión</option>
            {ascensiones.map((x) => (
              <option
                key={x.a.nivel}
                value={x.a.nivel}
                disabled={!x.abierta}
                data-testid={`senda-ascension-${x.a.nivel}`}
              >
                {x.a.name}
                {x.abierta ? "" : " (bloqueada)"}
              </option>
            ))}
          </select>
        </label>
        <p className="senda-nota cc-ascension-detalle" data-testid="senda-ascension-detalle">
          {elegida
            ? `${elegida.a.description} Las ascensiones se acumulan: valen también las anteriores.${
                elegida.plazo !== null
                  ? ` Plazo: ${formatMomento(ctx.config, elegida.plazo).toLowerCase()}.`
                  : ""
              }`
            : "La senda con sus reglas de siempre."}{" "}
          Cada compañía empieza con menos provisiones cuanto más vale.
        </p>
        <details className="cc-ascension-bloqueadas">
          <summary>Ascensiones bloqueadas</summary>
          <ul className="senda-nota" data-testid="senda-ascensiones-bloqueadas">
            {ascensiones
              .filter((x) => !x.abierta)
              .map((x) => (
                <li key={x.a.nivel} data-testid={`senda-ascension-bloqueada-${x.a.nivel}`}>
                  {x.a.name}: {x.requisito ? descripcionDesbloqueo(x.requisito) : "bloqueada"}
                </li>
              ))}
          </ul>
        </details>
        <button type="button" data-testid="senda-companias-volver" onClick={onVolver}>
          Volver
        </button>
      </section>
    </main>
  );
}

/** Luz que domina en una compañía (la afinidad más repetida; empate o ninguna = neutra). */
function luzDeCompania(
  afinidades: readonly (keyof typeof AFINIDAD_TEXTO)[],
): keyof typeof AFINIDAD_TEXTO {
  const cuenta = new Map<keyof typeof AFINIDAD_TEXTO, number>();
  for (const a of afinidades) if (a !== "neutra") cuenta.set(a, (cuenta.get(a) ?? 0) + 1);
  const orden = [...cuenta.entries()].sort((x, y) => y[1] - x[1]);
  const [primera, segunda] = orden;
  if (!primera || (segunda && segunda[1] === primera[1])) return "neutra";
  return primera[0];
}

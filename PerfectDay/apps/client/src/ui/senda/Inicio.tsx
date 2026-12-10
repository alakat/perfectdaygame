/**
 * Inicio de La Senda y elección de compañía (ESP-008 §6.1 y §11.1): «Continuar» si hay una senda guardada,
 * «Senda nueva» con semilla opcional y validada, confirmación antes de sustituir una senda guardada y avisos
 * de guardado que no se puede cargar. DEC-054.
 */
import { useMemo, useState } from "react";
import { createRun, effectiveConfig, type RunState, type SendaCtx } from "@perfectday/senda";
import type { LecturaCronica } from "../../game/senda/cronica";
import type { Guardado } from "../../game/senda/storage";
import { MAX_SEMILLA, parseSemilla, semillaAlAzar } from "../../game/senda/format";
import { EscenaFondo } from "../cartucho/Arte";
import { SelloModo } from "./comun";
import { CronicaVista } from "./Cronica";
import { EnciclopediaSenda } from "./EnciclopediaSenda";
import { reglasSenda } from "../../game/senda/reglasSenda";
import "./ola4-nueva-senda.css";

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
  // DEC-123 (ola 7): los actos han cambiado de longitud; la senda guardada no se convierte ni se borra.
  ACTOS_DISTINTOS:
    "Tu senda guardada tiene actos más cortos que los de ahora y no se puede continuar.",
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
  // Ola 4, A-11: lo esencial de La Senda (de las reglas generadas de la configuración, sin ascensión).
  const [reglas, setReglas] = useState(false);
  const configBase = useMemo(() => effectiveConfig(ctx, 0), [ctx]);
  const comoSeJuega = useMemo(
    () =>
      reglasSenda(configBase).filter((r) =>
        (["senda", "reloj", "luz", "dia-perfecto", "modos"] as const).some((id) => id === r.id),
      ),
    [configBase],
  );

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

  // Ola 4, P-13 (DEC-110 propuesta): pantalla de videojuego sobre la escena de portada, con el menú de placas a la
  // izquierda (como la pantalla de título, DEC-094) y la crónica a la derecha. Mismas funciones y mismos testids.
  return (
    <main className="senda-inicio n4-inicio" data-testid="senda-inicio">
      <EscenaFondo
        id="escena-portada"
        atenuar={0.35}
        ancla={{ x: 0, y: 0.5 }}
        className="n4-inicio-fondo"
      />
      <div className="n4-inicio-menu">
        <header className="n4-titulo n4-titulo--izq">
          <h2>La Senda</h2>
        </header>
        <p className="n4-inicio-lema">
          Lleva a tu compañía de batalla en batalla por La Marca. El reloj de la senda no se para:
          la franja de llegada decide la luz con la que lucharás.
        </p>
        {tutorialPendiente && (
          <p className="senda-aviso n4-aviso" data-testid="senda-tutorial">
            ¿Primera vez? La Senda encadena muchas batallas: te recomendamos completar antes el{" "}
            <a href="?modo=tutorial" data-testid="senda-tutorial-ir">
              tutorial jugable
            </a>
            .
          </p>
        )}
        {guardado.kind === "invalido" && (
          <p
            className="aviso-error n4-aviso"
            role="alert"
            data-testid="senda-guardado-invalido"
            data-code={guardado.code}
          >
            {AVISO_GUARDADO[guardado.code]} Puedes empezar otra senda; la guardada se sustituirá
            cuando lo hagas.
          </p>
        )}
        {sinAlmacenamiento && (
          <p className="senda-aviso n4-aviso" data-testid="senda-sin-guardado">
            Este navegador no deja guardar: podrás jugar, pero la senda no se podrá continuar otro
            día.
          </p>
        )}
        {enCurso && guardado.kind === "valido" && (
          <section className="n4-opcion">
            <h3 className="pd-sr">Senda guardada</h3>
            <button
              type="button"
              className="senda-principal n4-placa n4-placa--menu n4-placa--sel"
              data-testid="senda-continuar"
              onClick={() => onContinuar(guardado.run)}
            >
              Continuar
            </button>
            <p className="n4-opcion-nota" data-testid="senda-guardada-resumen">
              Semilla {guardado.run.seed} · {guardado.run.compania.length} unidades ·{" "}
              {guardado.run.provisiones} provisiones{" "}
              <SelloModo muertePermanente={guardado.run.muertePermanente} />
            </p>
          </section>
        )}
        <section className="n4-opcion">
          <h3 className="pd-sr">Senda nueva</h3>
          <button
            type="button"
            className={`n4-placa n4-placa--menu${enCurso ? "" : " n4-placa--sel"}`}
            data-testid="senda-nueva"
            onClick={nueva}
          >
            Senda nueva
          </button>
          <label className="n4-opcion-nota n4-semilla-campo">
            Semilla (opcional, de 0 a {MAX_SEMILLA.toLocaleString("es-ES")}):{" "}
            <input
              type="text"
              inputMode="numeric"
              data-testid="senda-semilla"
              value={texto}
              placeholder="al azar"
              onChange={(e) => setTexto(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") nueva();
              }}
            />
          </label>
          {errorSemilla !== null && (
            <p className="aviso-error n4-aviso" role="alert" data-testid="senda-semilla-error">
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
          className="n4-opcion"
          data-testid="senda-dia"
          data-dia={delDia}
          data-mejor={mejorDelDia ?? ""}
        >
          <h3 className="pd-sr">Senda del día</h3>
          <button
            type="button"
            className="n4-placa n4-placa--menu"
            data-testid="senda-del-dia"
            onClick={() => arrancar({ seed: 0, dia: delDia })}
          >
            Senda del día
          </button>
          {diaInvalido && (
            <p className="aviso-error n4-aviso" role="alert" data-testid="senda-dia-invalido">
              El día indicado en la dirección no es válido: se juega la senda del día de hoy.
            </p>
          )}
          <p className="n4-opcion-nota">
            La senda del <strong data-testid="senda-dia-fecha">{delDia}</strong>: la misma para
            todos ese día.{" "}
            <span data-testid="senda-dia-mejor">
              {mejorDelDia === undefined
                ? "Aún no la has terminado."
                : `Tu mejor puntuación: ${mejorDelDia}.`}
            </span>
          </p>
        </section>
        <button
          type="button"
          className="n4-placa n4-placa--menu n4-placa--plana"
          data-testid="senda-salir"
          onClick={onSalir}
        >
          Volver al inicio
        </button>
      </div>
      <aside className="n4-inicio-cronica c-ventana">
        {/* Ola 4, A-11 (parte): la senda se explica al empezar, con textos de la configuración (A-22). */}
        <section className="n4-como" data-testid="senda-como-se-juega">
          <h3>Cómo se juega</h3>
          <ul>
            {comoSeJuega.map((r) => (
              <li key={r.id} data-testid={`senda-como-${r.id}`}>
                <strong>{r.titulo}.</strong>{" "}
                {/* Un párrafo que presenta una lista («…lo sube o lo baja:») va con el siguiente. */}
                {r.parrafos[0]?.endsWith(":")
                  ? `${r.parrafos[0]} ${r.parrafos[1] ?? ""}`
                  : r.parrafos[0]}
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="n4-placa n4-boton"
            data-testid="senda-inicio-reglas"
            onClick={() => setReglas(true)}
          >
            Todas las reglas
          </button>
          <EnciclopediaSenda
            config={configBase}
            abierto={reglas}
            onCerrar={() => setReglas(false)}
          />
        </section>
        <CronicaVista ctx={ctx} lectura={cronica} />
      </aside>
      {confirmar !== null && (
        <div className="n4-velo">
          <div
            className="senda-dialogo c-ventana n4-dialogo"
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
                className="n4-placa n4-boton"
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
                className="n4-placa n4-boton"
                data-testid="senda-confirmar-no"
                onClick={() => setConfirmar(null)}
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

// Ola 4, P-13: la elección de compañía vive en su propio módulo (mockup D, DEC-110 propuesta).
export { ElegirCompania } from "./ElegirCompania";

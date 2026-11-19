/**
 * Inicio de La Senda y elección de compañía (ESP-008 §6.1 y §11.1): «Continuar» si hay una senda guardada,
 * «Senda nueva» con semilla opcional y validada, confirmación antes de sustituir una senda guardada y avisos
 * de guardado que no se puede cargar. DEC-054.
 */
import { useMemo, useState } from "react";
import {
  createRun,
  unitAffinity,
  unitMaxPv,
  type RunState,
  type SendaCtx,
} from "@perfectday/senda";
import type { Guardado } from "../../game/senda/storage";
import { ATTR_TEXTO, MAX_SEMILLA, parseSemilla, semillaAlAzar } from "../../game/senda/format";
import { ATTRS } from "@perfectday/content";

const AVISO_GUARDADO: Readonly<Record<string, string>> = {
  FORMATO: "La senda guardada está dañada y no se puede cargar.",
  VERSION: "La senda guardada es de una versión del guardado que este juego no conoce.",
  CONFIG_DISTINTA: "Esta senda se guardó con otra versión de las reglas y no se puede continuar.",
};

interface InicioProps {
  readonly guardado: Guardado;
  readonly sinAlmacenamiento: boolean;
  /** Texto crudo de ?semilla= (null si no llegó). */
  readonly semillaUrl: string | null;
  readonly onContinuar: (run: RunState) => void;
  readonly onNueva: (seed: number) => void;
  readonly onSalir: () => void;
}

export function InicioSenda({
  guardado,
  sinAlmacenamiento,
  semillaUrl,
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
  const [confirmar, setConfirmar] = useState<number | null>(null);
  const enCurso = guardado.kind === "valido" && guardado.run.fase !== "fin";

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
    if (enCurso) setConfirmar(seed);
    else onNueva(seed);
  };

  return (
    <main className="senda-inicio" data-testid="senda-inicio">
      <h2>La Senda</h2>
      <p>
        Lleva a tu compañía de batalla en batalla por La Marca. El reloj de la senda no se para: la
        hora de llegada decide la luz con la que lucharás.
      </p>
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
            {guardado.run.provisiones} provisiones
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
                const s = confirmar;
                setConfirmar(null);
                onNueva(s);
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

interface CompaniaProps {
  readonly ctx: SendaCtx;
  readonly seed: number;
  readonly onElegir: (run: RunState) => void;
  readonly onVolver: () => void;
}

/** Las compañías con su vista previa: `createRun(ctx, { seed, companyId })`, sin guardarla. */
export function ElegirCompania({ ctx, seed, onElegir, onVolver }: CompaniaProps) {
  const previas = useMemo(
    () => ctx.config.companias.map((c) => ({ c, r: createRun(ctx, { seed, companyId: c.id }) })),
    [ctx, seed],
  );
  return (
    <main className="senda-companias" data-testid="senda-companias" data-semilla={seed}>
      <h2>Elige tu compañía</h2>
      <p>
        Semilla <code data-testid="senda-semilla-elegida">{seed}</code>. Cada compañía empieza con
        menos provisiones cuanto más vale.
      </p>
      <ul className="senda-lista">
        {previas.map(({ c, r }) => (
          <li key={c.id} className="senda-tarjeta" data-testid={`senda-compania-ficha-${c.id}`}>
            <h3>{c.name}</h3>
            <p>{c.description}</p>
            {r.ok ? (
              <>
                <p
                  data-testid={`senda-compania-provisiones-${c.id}`}
                  data-valor={r.run.provisiones}
                >
                  Provisiones iniciales: {r.run.provisiones}
                </p>
                <ul className="senda-unidades">
                  {r.run.compania.map((u) => {
                    const af = unitAffinity(ctx, u.unitId);
                    return (
                      <li key={u.key}>
                        <strong>{u.nombre}</strong>, {ctx.catalog.units[u.unitId]?.name ?? u.unitId}{" "}
                        · PV {unitMaxPv(ctx, r.run, u.key)} · luz {AFINIDAD_TEXTO[af.afinidad]}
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
                <button
                  type="button"
                  className="senda-principal"
                  data-testid={`senda-compania-${c.id}`}
                  onClick={() => onElegir(r.run)}
                >
                  Elegir {c.name}
                </button>
              </>
            ) : (
              <p className="aviso-error">No disponible: {r.message}</p>
            )}
          </li>
        ))}
      </ul>
      <button type="button" data-testid="senda-companias-volver" onClick={onVolver}>
        Volver
      </button>
    </main>
  );
}

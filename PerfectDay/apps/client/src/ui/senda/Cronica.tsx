/**
 * Crónica entre sendas (ESP-008 §10.2 y §11.1): mejores puntuaciones, días perfectos, sendas perfectas, epitafios y
 * desbloqueos. Solo pinta lo que guarda `game/senda/cronica.ts`; una crónica dañada o sin almacenamiento no rompe
 * la pantalla. DEC-054.
 */
import type { SendaCtx } from "@perfectday/senda";
import type { LecturaCronica } from "../../game/senda/cronica";
import { formatMomento } from "../../game/senda/format";
import { SelloModo } from "./comun";
import { Retrato } from "../base/Retrato";

const RESULTADO = { victoria: "victoria", derrota: "derrota", abandono: "abandono" } as const;

/** Nombre de un desbloqueo de la configuración. */
export const nombreDesbloqueo = (ctx: SendaCtx, id: string): string =>
  ctx.config.desbloqueos.find((d) => d.id === id)?.name ?? id;

export function CronicaVista({ ctx, lectura }: { ctx: SendaCtx; lectura: LecturaCronica }) {
  const c = lectura.cronica;
  const compania = (id: string) => ctx.config.companias.find((x) => x.id === id)?.name ?? id;
  return (
    <section
      className="senda-tarjeta senda-cronica"
      data-testid="senda-cronica"
      data-estado={lectura.kind}
      data-sendas={c.sendas}
    >
      <h3>Crónica</h3>
      {lectura.kind === "danada" && (
        <p className="senda-aviso" role="status" data-testid="senda-cronica-danada">
          La crónica guardada está dañada y no se puede leer: empieza de nuevo con la próxima senda
          que termines.
        </p>
      )}
      {lectura.kind === "sinAlmacenamiento" && (
        <p className="senda-nota" data-testid="senda-cronica-sin-almacenamiento">
          Este navegador no deja guardar: la crónica no recordará tus sendas.
        </p>
      )}
      {c.sendas === 0 ? (
        <p className="senda-nota" data-testid="senda-cronica-vacia">
          Aún no has terminado ninguna senda.
        </p>
      ) : (
        <>
          <p
            data-testid="senda-cronica-resumen"
            data-victorias={c.victorias}
            data-dias-perfectos={c.diasPerfectos}
            data-sendas-perfectas={c.sendasPerfectas}
          >
            {c.sendas} {c.sendas === 1 ? "senda terminada" : "sendas terminadas"} · {c.victorias}{" "}
            {c.victorias === 1 ? "victoria" : "victorias"} · {c.diasPerfectos}{" "}
            {c.diasPerfectos === 1 ? "día perfecto" : "días perfectos"} · {c.sendasPerfectas}{" "}
            {c.sendasPerfectas === 1 ? "senda perfecta" : "sendas perfectas"}
          </p>
          <h4>Mejores puntuaciones</h4>
          <ol data-testid="senda-cronica-mejores">
            {c.mejores.map((e, i) => (
              <li
                key={i}
                data-testid={`senda-cronica-mejor-${i}`}
                data-puntos={e.puntos}
                data-seed={e.seed}
              >
                <strong>{e.puntos} puntos</strong> · {compania(e.companyId)} ·{" "}
                {RESULTADO[e.resultado]} ·{" "}
                {e.reloj === null
                  ? "de una versión anterior"
                  : formatMomento(ctx.config, e.reloj).toLowerCase()}{" "}
                · {e.dia ? `senda del día ${e.dia}` : `semilla ${e.seed}`}
                {e.ascension > 0 ? ` · ascensión ${e.ascension}` : ""}
                {e.sendaPerfecta ? " · senda perfecta" : ""}{" "}
                <SelloModo
                  muertePermanente={e.modo === "permanente"}
                  testId={`senda-cronica-mejor-${i}-modo`}
                />
              </li>
            ))}
          </ol>
        </>
      )}
      {c.epitafios.length > 0 && (
        <>
          <h4>Epitafios</h4>
          <ul data-testid="senda-cronica-epitafios">
            {c.epitafios.map((e, i) => {
              const def = ctx.catalog.units[e.unitId];
              return (
                <li key={i} className="senda-epitafio" data-testid={`senda-epitafio-${i}`}>
                  {def && (
                    <span className="senda-retrato-gris">
                      <Retrato
                        unit={def}
                        unitId={e.unitId}
                        bando="compania"
                        size={36}
                        etiqueta={e.nombre}
                      />
                    </span>
                  )}{" "}
                  Aquí yace <strong>{e.nombre}</strong>,{" "}
                  {ctx.catalog.units[e.unitId]?.name ?? e.unitId} de rango {e.rank}, de{" "}
                  {compania(e.companyId)} (semilla {e.seed}).{" "}
                  <SelloModo
                    muertePermanente={e.modo === "permanente"}
                    testId={`senda-epitafio-${i}-modo`}
                  />
                </li>
              );
            })}
          </ul>
        </>
      )}
      <h4>Desbloqueos</h4>
      {c.desbloqueos.length === 0 ? (
        <p className="senda-nota" data-testid="senda-cronica-sin-desbloqueos">
          Ninguno todavía.
        </p>
      ) : (
        <ul data-testid="senda-cronica-desbloqueos">
          {c.desbloqueos.map((id) => (
            <li key={id} data-testid={`senda-desbloqueo-${id}`}>
              {nombreDesbloqueo(ctx, id)}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

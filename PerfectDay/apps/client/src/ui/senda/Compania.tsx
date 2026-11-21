/**
 * Ficha de unidad de la compañía (ESP-008 §6.2 y §6.7) y reliquias de la cabecera agrupadas por clase (ESP-008
 * §6.6). Los atributos salen de `unitAttrs()` (con reliquias y aflicciones; por luz, con la afinidad) y la afinidad
 * de `unitAffinity()`: el cliente no suma nada. DEC-059, DEC-061.
 */
import { ATTRS } from "@perfectday/content";
import {
  effectiveConfig,
  inVigil,
  runCatalog,
  unitAffinity,
  unitAttrs,
  unitMaxPv,
  type ClaseReliquia,
  type Luz,
  type RunState,
  type SendaCtx,
} from "@perfectday/senda";
import { describirEfectoReliquia, reliquiaDef } from "../../game/senda/efectos";
import {
  accionesDe,
  describirEnsenanza,
  ensenanzasEnBatalla,
  numerosEntrada,
} from "../../game/senda/ensenanzas";
import { ATTR_TEXTO, LUZ_TEXTO } from "../../game/senda/format";
import { IconoLuz } from "./comun";

const AFINIDAD_TEXTO = {
  diurna: "diurna",
  nocturna: "nocturna",
  crepuscular: "crepuscular",
  neutra: "neutra",
} as const;

const LUCES: readonly Luz[] = ["dia", "crepusculo", "noche"];

const COMO_QUITAR: Readonly<Record<ClaseReliquia, string>> = {
  reliquia: "",
  pacto: "Un pacto no se puede quitar: se carga con él toda la senda.",
  maldicion:
    "Se quita pagando en un mercado, al vencer a un jefe o con un encuentro que lo permita.",
};

/** Reliquias, pactos y maldiciones que lleva la compañía, por clase, con su descripción. */
export function ReliquiasCabecera({ ctx, run }: { ctx: SendaCtx; run: RunState }) {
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
                  <li key={id} data-testid={`senda-reliquia-${id}`} data-clase={g.clase}>
                    <span className="senda-reliquia-nombre">{def?.name ?? id}</span>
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
  readonly unidad: string;
  readonly onCerrar: () => void;
}

/** Ficha de una unidad: atributos, luz, PV, Experiencia, cicatrices, aflicciones con lo que les queda e historial. */
export function FichaUnidad({ ctx, run, unidad, onCerrar }: FichaProps) {
  const u = run.compania.find((x) => x.key === unidad);
  if (!u) return null;
  const config = effectiveConfig(ctx, run.ascension);
  const def = ctx.catalog.units[u.unitId];
  const afinidad = unitAffinity(ctx, u.unitId);
  const actuales = unitAttrs(ctx, run, u.key);
  const porLuz = Object.fromEntries(LUCES.map((l) => [l, unitAttrs(ctx, run, u.key, l)]));
  const max = unitMaxPv(ctx, run, u.key);
  const siguiente = config.experiencia.umbrales[String(u.rank + 1)];
  const vigilia = inVigil(ctx, run);
  const agotamiento = config.aflicciones.lista.find((a) => a.id === config.reloj.vigilia.afliccion);
  return (
    <section
      className="senda-dialogo senda-ficha"
      role="dialog"
      aria-label={`Ficha de ${u.nombre}`}
      data-testid="senda-ficha"
      data-unidad={u.key}
    >
      <h3>
        {u.nombre} · {def?.name ?? u.unitId} · rango {u.rank}
      </h3>
      <p data-testid="senda-ficha-pv" data-pv={u.pv} data-pv-max={max}>
        PV {u.pv}/{max} · {u.experiencia} de Experiencia
        {siguiente !== undefined && ` (rango ${u.rank + 1} con ${siguiente})`}
      </p>
      <p
        data-testid="senda-ficha-afinidad"
        data-afinidad={afinidad.afinidad}
        data-attr={afinidad.attr ?? ""}
      >
        Afinidad de luz: {AFINIDAD_TEXTO[afinidad.afinidad]}
        {afinidad.attr ? ` · atributo de luz: ${ATTR_TEXTO[afinidad.attr]} (${afinidad.attr})` : ""}
      </p>
      <div className="senda-tabla-scroll">
        <table className="senda-puntos" data-testid="senda-ficha-atributos">
          <thead>
            <tr>
              <th scope="col">Atributo</th>
              <th scope="col">Propio</th>
              <th scope="col">Ahora</th>
              {LUCES.map((l) => (
                <th key={l} scope="col">
                  <IconoLuz luz={l} /> {LUZ_TEXTO[l]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ATTRS.map((a) => (
              <tr
                key={a}
                data-testid={`senda-ficha-attr-${a}`}
                data-propio={u.attrs[a]}
                data-ahora={actuales[a]}
              >
                <th scope="row">{a}</th>
                <td>{u.attrs[a]}</td>
                <td>{actuales[a]}</td>
                {LUCES.map((l) => (
                  <td key={l} data-luz={l}>
                    {porLuz[l]?.[a]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="senda-nota">
        «Ahora» lleva reliquias, aflicciones y vigilia; cada luz suma además la afinidad de luz.
      </p>
      <h4>Acciones y enseñanzas</h4>
      <p
        data-testid="senda-ficha-acciones"
        data-acciones={accionesDe(ctx, u)}
        data-max={config.ensenanzas.accionesMax}
      >
        {[...(def?.actions ?? [])]
          .map((id) => ctx.catalog.weapons[id]?.name ?? ctx.catalog.spells[id]?.name ?? id)
          .join(", ") || "Sin acciones propias"}
        {def?.supportId && ` · apoyo ${ctx.catalog.supports[def.supportId]?.name ?? def.supportId}`}{" "}
        · {accionesDe(ctx, u)} de {config.ensenanzas.accionesMax} acciones como máximo.
      </p>
      {u.ensenanzas.length === 0 ? (
        <p className="senda-nota" data-testid="senda-ficha-sin-ensenanzas">
          No ha aprendido nada todavía.
        </p>
      ) : (
        <ul data-testid="senda-ficha-ensenanzas" data-cantidad={u.ensenanzas.length}>
          {u.ensenanzas.map((e, i) => {
            const porLuzNumeros = LUCES.map((l) => {
              const cat = runCatalog(ctx, run, l);
              const enBatalla = ensenanzasEnBatalla(ctx, cat, u)[i]?.enBatalla ?? e.id;
              return { l, texto: numerosEntrada(cat, enBatalla) };
            });
            return (
              <li key={`${e.id}-${i}`} data-testid={`senda-ficha-ensenanza-${i}`} data-id={e.id}>
                <strong>{describirEnsenanza(ctx, config, e.tipo, e.id)}</strong>
                <ul>
                  {porLuzNumeros.map(({ l, texto }) => (
                    <li
                      key={l}
                      data-testid={`senda-ficha-ensenanza-${i}-${l}`}
                      data-numeros={texto}
                    >
                      <IconoLuz luz={l} /> {LUZ_TEXTO[l]}: {texto}
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
      )}
      <h4>Cicatrices</h4>
      {u.cicatrices.length === 0 ? (
        <p className="senda-nota">Ninguna.</p>
      ) : (
        <ul data-testid="senda-ficha-cicatrices">
          {u.cicatrices.map((c, i) => (
            <li key={i}>
              {config.caidas.cicatrices.find((x) => x.id === c.id)?.name ?? c.id}
              {c.attr ? ` (−1 ${c.attr})` : " (sin efecto)"}
            </li>
          ))}
        </ul>
      )}
      <h4>Aflicciones</h4>
      {u.aflicciones.length === 0 && !vigilia ? (
        <p className="senda-nota" data-testid="senda-ficha-sin-aflicciones">
          Ninguna.
        </p>
      ) : (
        <ul data-testid="senda-ficha-aflicciones">
          {u.aflicciones.map((a, i) => {
            const d = config.aflicciones.lista.find((x) => x.id === a.id);
            return (
              <li
                key={`${a.id}-${i}`}
                data-testid={`senda-ficha-afliccion-${a.id}`}
                data-restantes={a.restantes}
              >
                <strong>{d?.name ?? a.id}</strong>
                {d && `: ${d.description}`} · le quedan {a.restantes}{" "}
                {a.restantes === 1 ? "batalla ganada" : "batallas ganadas"}. Se quita antes pagando
                en un mercado o acampando en un campamento.
              </li>
            );
          })}
          {vigilia && agotamiento && (
            <li data-testid="senda-ficha-vigilia">
              <strong>{agotamiento.name}</strong> (vigilia): {agotamiento.description} Dura hasta
              que la compañía acampe.
            </li>
          )}
        </ul>
      )}
      <h4>Historial</h4>
      <p
        data-testid="senda-ficha-historial"
        data-batallas={u.historial.batallas}
        data-bajas={u.historial.bajas}
      >
        {u.historial.batallas} batallas · {u.historial.bajas} bajas causadas · más valiosa{" "}
        {u.historial.masValiosa} {u.historial.masValiosa === 1 ? "vez" : "veces"} ·{" "}
        {u.historial.caidas} {u.historial.caidas === 1 ? "caída" : "caídas"}
      </p>
      <button type="button" data-testid="senda-ficha-cerrar" onClick={onCerrar}>
        Cerrar
      </button>
    </section>
  );
}

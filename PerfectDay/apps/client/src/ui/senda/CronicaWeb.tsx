/**
 * Ola 4, P-12 (DEC-111 propuesta): la web de la crónica (`/cronica#v1.<datos>`). Página propia del cliente, sin
 * cuenta ni servidor: decodifica la crónica comprimida del fragmento del enlace y la pinta con el estilo del juego
 * (escena del final, sprites de la compañía, iconos), con la puntuación desglosada, la línea de paradas y el botón
 * «Juega tu senda». Un enlace dañado enseña un aviso amable, nunca una pantalla rota.
 */
import { useEffect, useMemo, useState } from "react";
import type { CronicaSenda, UnidadCronica } from "@perfectday/senda";
import { sendaContext } from "../../game/senda/context";
import {
  cabeceraParada,
  CONCEPTO_PUNTOS,
  iconoHecho,
  subtituloCronica,
  textoErrorCronica,
  textoHecho,
  tituloCronica,
  unidadDeHecho,
} from "../../game/senda/cronicaTextos";
import { decodificarCronica, type LecturaEnlace } from "../../game/senda/cronicaWeb";
import { Icono } from "../base/Icono";
import { SpriteUnidad } from "../cartucho";
import { EscenaFondo, Objeto } from "../cartucho/Arte";
import { Lapida } from "../cartucho/EscenaIso";
import { ICONO_PARADA as TIPO_ICONO } from "../../game/ayuda";
import "./ola4-cronica-web.css";

type Estado = { readonly kind: "cargando" } | LecturaEnlace;

export function CronicaWeb() {
  const [hash, setHash] = useState(() => window.location.hash);
  const [estado, setEstado] = useState<Estado>({ kind: "cargando" });
  useEffect(() => {
    const cambio = () => setHash(window.location.hash);
    window.addEventListener("hashchange", cambio);
    return () => window.removeEventListener("hashchange", cambio);
  }, []);
  useEffect(() => {
    let vivo = true;
    void decodificarCronica(hash).then((r) => {
      if (vivo) setEstado(r);
    });
    return () => {
      vivo = false;
    };
  }, [hash]);
  useEffect(() => {
    if ("ok" in estado && estado.ok)
      document.title = `${tituloCronica(estado.cronica)} · PerfectDay`;
  }, [estado]);
  return (
    <div
      className="cw"
      data-testid="cronica-web"
      data-estado={"ok" in estado ? (estado.ok ? "ok" : "error") : "cargando"}
    >
      {"ok" in estado ? (
        estado.ok ? (
          <Cronica c={estado.cronica} />
        ) : (
          <ErrorEnlace error={estado.error} />
        )
      ) : (
        <p className="cw-cargando">Abriendo la crónica…</p>
      )}
    </div>
  );
}

/** Botón principal: la publicidad de la crónica es invitar a jugar. */
function JuegaTuSenda({ c }: { c?: CronicaSenda }) {
  const misma = c ? (c.dia ? `?modo=senda&dia=${c.dia}` : `?modo=senda&semilla=${c.seed}`) : null;
  return (
    <nav className="cw-cta" aria-label="Jugar">
      <a className="cw-boton cw-boton--principal" href="/?modo=senda" data-testid="cronica-jugar">
        Juega tu senda
      </a>
      {misma && (
        <a className="cw-boton" href={`/${misma}`} data-testid="cronica-jugar-misma">
          {c?.dia ? "Juega esta senda del día" : "Juega esta misma semilla"}
        </a>
      )}
    </nav>
  );
}

function ErrorEnlace({ error }: { error: Extract<LecturaEnlace, { ok: false }>["error"] }) {
  const t = textoErrorCronica(error);
  return (
    <main className="cw-error" data-testid="cronica-error" data-error={error}>
      <EscenaFondo id="escena-fin-derrota" atenuar={0.55} className="cw-fondo" />
      <section className="c-ventana cw-error-ventana">
        <Lapida size={72} />
        <h1>{t.titulo}</h1>
        <p>{t.texto}</p>
        <JuegaTuSenda />
      </section>
    </main>
  );
}

function Mini({
  u,
  size,
  units,
  viva = u?.viva ?? true,
}: {
  u: UnidadCronica | undefined;
  size: number;
  units: ReturnType<typeof catalogo>;
  /** En la línea de paradas la unidad aún vivía (salvo en el hecho de su muerte). */
  viva?: boolean;
}) {
  const def = u ? units[u.unitId] : undefined;
  if (!u || !def) return null;
  return (
    <SpriteUnidad
      unit={def}
      unitId={u.unitId}
      size={size}
      proporcional
      bando="compania"
      rango={u.rango}
      apagado={!viva}
      etiqueta={u.nombre}
    />
  );
}

/** Catálogo embebido de unidades (solo para los sprites; la crónica trae nombres, no reglas). */
function catalogo() {
  const r = sendaContext();
  return r.ok ? r.ctx.catalog.units : {};
}

function Cronica({ c }: { c: CronicaSenda }) {
  const units = useMemo(catalogo, []);
  const porKey = new Map(c.unidades.map((u) => [u.key, u]));
  const mvp = [...c.unidades].sort((a, b) => b.masValiosa - a.masValiosa)[0];
  const victoria = c.resultado === "victoria";
  return (
    <main className="cw-cronica" data-resultado={c.resultado}>
      <EscenaFondo
        id={victoria ? "escena-fin-victoria" : "escena-fin-derrota"}
        atenuar={0.45}
        fijo
        className="cw-fondo"
      />
      <header className="cw-cabecera">
        <Objeto id="logo-perfectday" alto={56} className="cw-logo" etiqueta="PerfectDay" />
        <p className="cw-sobretitulo">Crónica de La Senda</p>
        <h1 data-testid="cronica-titulo">{tituloCronica(c)}</h1>
        <p className="cw-subtitulo" data-testid="cronica-subtitulo">
          {subtituloCronica(c)}
        </p>
      </header>

      <section
        className="c-ventana cw-compania"
        aria-label="La compañía"
        data-testid="cronica-compania"
      >
        <h2>{c.compania.nombre}</h2>
        <ul className="cw-minis">
          {c.unidades.map((u) => (
            <li
              key={u.key}
              className={u.viva ? "" : "cw-mini--caida"}
              data-testid={`cronica-unidad-${u.key}`}
              data-viva={u.viva ? "true" : "false"}
            >
              <span className="cw-mini-sprite">
                {u.viva ? <Mini u={u} size={96} units={units} /> : <Lapida size={64} />}
              </span>
              <span className="cw-mini-nombre">
                {u === mvp && u.masValiosa > 0 && (
                  <span title="La más valiosa de la senda">
                    <Icono id="ui.recurso.rango" size={14} />
                  </span>
                )}
                {u.nombre}
              </span>
              <span className="cw-mini-dato">
                {units[u.unitId]?.name ?? u.unitId} · rango {u.rango}
                {u.viva ? "" : " · caída"}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section
        className="c-ventana cw-puntos"
        aria-label="Puntuación"
        data-testid="cronica-puntuacion"
      >
        <p className="cw-total">
          <strong data-testid="cronica-total">{c.puntos.toLocaleString("es-ES")}</strong> puntos
        </p>
        <table className="cw-desglose">
          <tbody>
            {c.puntuacion
              .filter((l) => l.cantidad !== 0 || l.puntos !== 0)
              .map((l) => (
                <tr key={l.concepto}>
                  <th scope="row">{CONCEPTO_PUNTOS[l.concepto] ?? l.concepto}</th>
                  <td>{l.cantidad}</td>
                  <td>{l.puntos > 0 ? `+${l.puntos}` : l.puntos}</td>
                </tr>
              ))}
            {c.multiplicador !== 1 && (
              <tr>
                <th scope="row">Muerte permanente</th>
                <td />
                <td>× {String(c.multiplicador).replace(".", ",")}</td>
              </tr>
            )}
          </tbody>
        </table>
        <p className="cw-nota">
          Días perfectos: {c.diasPerfectos} de {c.diasCerrados}
        </p>
      </section>

      <section className="cw-senda" aria-label="La senda, parada a parada">
        <h2 className="cw-senda-titulo">La senda, parada a parada</h2>
        <ol className="cw-paradas" data-testid="cronica-paradas">
          {c.paradas.map((p, i) => (
            <li
              key={i}
              className={`c-ventana cw-parada cw-parada--${p.tipo}`}
              data-testid={`cronica-parada-${i}`}
              data-tipo={p.tipo}
            >
              <span className="cw-parada-icono" aria-hidden="true">
                <Icono id={TIPO_ICONO[p.tipo]} size={32} />
              </span>
              <div className="cw-parada-cuerpo">
                <h3>
                  {i + 1}. {cabeceraParada(p)}
                  {p.provisiones !== 0 && (
                    <span
                      className={`cw-prov ${p.provisiones > 0 ? "cw-prov--mas" : "cw-prov--menos"}`}
                      title="Provisiones"
                    >
                      <Icono id="ui.recurso.prov" size={16} />
                      {p.provisiones > 0 ? `+${p.provisiones}` : p.provisiones}
                    </span>
                  )}
                </h3>
                {p.hechos.length > 0 ? (
                  <ul className="cw-hechos">
                    {p.hechos.map((h, j) => {
                      const quien = unidadDeHecho(h);
                      const u = quien ? porKey.get(quien) : undefined;
                      return (
                        <li key={j} className={`cw-hecho cw-hecho--${h.k}`} data-hecho={h.k}>
                          <Icono id={iconoHecho(h)} size={18} />
                          {u && (
                            <span className="cw-hecho-mini">
                              <Mini u={u} size={48} units={units} viva={h.k !== "muerte"} />
                            </span>
                          )}
                          <span>{textoHecho(c, h)}</span>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="cw-nota">De paso.</p>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>
      <JuegaTuSenda c={c} />
      <footer className="cw-pie">
        PerfectDay · juego táctico por turnos. Esta crónica viaja entera en el enlace: no hay cuenta
        ni servidor.
      </footer>
    </main>
  );
}

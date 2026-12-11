/**
 * Enciclopedia autogenerada (O2-5, REQ-026, DEC-051): todo sale del catálogo (embebido o, si el
 * servidor lo sirve, el catálogo vigente con las unidades de la comunidad). Buscador por nombre,
 * pestañas por sección y enlaces cruzados entre entradas.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { artById, defaultArtId } from "../art/library";
import { ArtSvg } from "../art/ArtSvg";
import { staticCatalogProvider, type CatalogProvider } from "../game/catalogProvider";
import {
  attrRow,
  buildEncyclopedia,
  ENC_SECTIONS,
  entriesOf,
  entryKey,
  searchEntries,
  SECTION_LABEL,
  sectionCounts,
  type EncEntry,
  type EncLink,
  type EncSection,
} from "../game/encyclopedia";
import { loadContent } from "../game/setup";
import { sendaContext } from "../game/senda/context";
import { buscarReglas, reglasSenda } from "../game/senda/reglasSenda";
import { ReglasSendaVista } from "./senda/EnciclopediaSenda";
import { ShapeGridView } from "./editor/ShapeGridView";
import { useCatalog } from "./useCatalog";

interface Props {
  /** Catálogo vigente del servidor, si lo hay; sin él, el embebido. */
  readonly catalogs: CatalogProvider | null;
  readonly onExit: () => void;
}

function Entry({
  entry,
  focused,
  onLink,
}: {
  entry: EncEntry;
  focused: boolean;
  onLink: (l: EncLink) => void;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (focused) ref.current?.scrollIntoView?.({ block: "center" });
  }, [focused]);
  const key = entryKey(entry);
  const art = entry.unit
    ? artById(entry.unit.spriteId ?? defaultArtId("sprite", entry.unit.classId) ?? "")
    : undefined;
  return (
    <article
      ref={ref}
      className={`panel enc-entrada${focused ? " destacada" : ""}`}
      data-testid="enc-entrada"
      data-entrada={key}
      data-destacada={focused ? "true" : "false"}
      data-comunidad={entry.unit ? String(entry.unit.community) : undefined}
    >
      <header className="enc-cabecera">
        {art && <ArtSvg entry={art} size={56} background="var(--bando-a)" />}
        <div>
          <h3 data-testid="enc-nombre">{entry.name}</h3>
          <p className="enc-subtitulo">
            {entry.subtitle} · <code>{entry.id}</code>
          </p>
        </div>
      </header>
      {entry.description && <p>{entry.description}</p>}
      {entry.unit && (
        <p
          className={entry.unit.community ? "enc-autor comunidad" : "enc-autor"}
          data-testid="enc-autor"
          data-autor={entry.unit.author}
          data-version={entry.unit.version}
        >
          {entry.unit.community ? "Unidad de la comunidad, por " : "Unidad original de "}
          <strong>{entry.unit.author}</strong> · versión {entry.unit.version}
        </p>
      )}
      {entry.attrs && (
        <table className="enc-atributos" data-testid="enc-atributos">
          <thead>
            <tr>
              {attrRow(entry.attrs).map(([a]) => (
                <th key={a}>{a}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              {attrRow(entry.attrs).map(([a, v]) => (
                <td key={a} data-atributo={a}>
                  {v}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      )}
      <dl className="enc-datos">
        {entry.facts
          .filter(([label]) => !entry.unit || (label !== "Autor" && label !== "Versión"))
          .map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
      </dl>
      {entry.groups.map((g) => (
        <p key={g.label} className="enc-enlaces" data-testid="enc-grupo" data-grupo={g.label}>
          <strong>{g.label}:</strong>{" "}
          {g.links.map((l) => (
            <button
              key={entryKey(l)}
              type="button"
              className="mini enc-enlace"
              data-testid="enc-enlace"
              data-destino={entryKey(l)}
              onClick={() => onLink(l)}
            >
              {l.name}
            </button>
          ))}
        </p>
      ))}
      {entry.shape && (
        <ShapeGridView
          reach={entry.shape.reach}
          area={entry.shape.area}
          testId={`enc-rejilla-${entry.id}`}
          reachLabel={entry.shape.label}
        />
      )}
    </article>
  );
}

export function Enciclopedia({ catalogs, onExit }: Props) {
  const embedded = useMemo(() => staticCatalogProvider(loadContent().catalog), []);
  const provider = catalogs ?? embedded;
  const { catalog, error } = useCatalog(provider);
  const enc = useMemo(() => buildEncyclopedia(catalog), [catalog]);
  const [query, setQuery] = useState("");
  // Ola 4, A-22: pestaña «La Senda» con sus reglas, generadas de senda.json (sin ascensión).
  const [section, setSection] = useState<EncSection | "senda">("unidades");
  const reglas = useMemo(() => {
    const r = sendaContext();
    return r.ok ? reglasSenda(r.ctx.config) : [];
  }, []);
  const [focus, setFocus] = useState<string | null>(null);

  const found = useMemo(() => searchEntries(enc, query), [enc, query]);
  const counts = sectionCounts(found);
  const enSenda = buscarReglas(reglas, query).length;
  // Buscando, si la pestaña elegida no tiene resultados se enseña la primera que sí los tenga.
  const cuenta = (s: EncSection | "senda") => (s === "senda" ? enSenda : counts[s]);
  const shown: EncSection | "senda" =
    cuenta(section) > 0 || !query.trim()
      ? section
      : (ENC_SECTIONS.find((s) => counts[s] > 0) ?? (enSenda > 0 ? "senda" : section));
  const list = shown === "senda" ? [] : entriesOf(found, shown);
  const origen = provider.online && !error ? "vigente" : "embebido";

  const go = (l: EncLink) => {
    setQuery("");
    setSection(l.section);
    setFocus(entryKey(l));
  };

  return (
    <main
      className="enciclopedia"
      data-testid="enciclopedia-pantalla"
      data-origen={origen}
      data-catalogo={enc.catalogVersion}
      data-entradas={enc.entries.length}
    >
      <div className="enc-barra">
        <h2>Enciclopedia</h2>
        <button type="button" data-testid="enciclopedia-volver" onClick={onExit}>
          Volver a la portada
        </button>
      </div>
      <p className="enc-origen" data-testid="enciclopedia-origen">
        {origen === "vigente"
          ? "Catálogo vigente del servidor, con las unidades de la comunidad."
          : "Catálogo incluido en el juego (sin conexión con el servidor)."}{" "}
        Versión {enc.catalogVersion}. Generada a partir de los datos: {enc.entries.length} entradas.
      </p>
      <label className="enc-buscador">
        Buscar por nombre{" "}
        <input
          type="search"
          data-testid="enciclopedia-buscar"
          value={query}
          placeholder="p. ej. arquero, lanza, veneno"
          onChange={(e) => {
            setQuery(e.target.value);
            setFocus(null);
          }}
        />
      </label>
      <div className="botones enc-pestanas" role="tablist">
        {ENC_SECTIONS.map((s) => (
          <button
            key={s}
            type="button"
            role="tab"
            className={s === shown ? "activo" : undefined}
            aria-selected={s === shown}
            data-testid={`enc-pestana-${s}`}
            data-resultados={counts[s]}
            onClick={() => {
              setSection(s);
              setFocus(null);
            }}
          >
            {SECTION_LABEL[s]} ({counts[s]})
          </button>
        ))}
        {reglas.length > 0 && (
          <button
            type="button"
            role="tab"
            className={shown === "senda" ? "activo" : undefined}
            aria-selected={shown === "senda"}
            data-testid="enc-pestana-senda"
            data-resultados={enSenda}
            onClick={() => {
              setSection("senda");
              setFocus(null);
            }}
          >
            La Senda ({enSenda})
          </button>
        )}
      </div>
      {shown === "senda" ? (
        <section className="enc-lista enc-senda" data-testid="enc-lista" data-seccion="senda">
          <ReglasSendaVista reglas={reglas} busqueda={query} />
        </section>
      ) : found.length === 0 ? (
        <p className="aviso" role="status" data-testid="enciclopedia-sin-resultados">
          Ninguna entrada se llama así. Prueba con otra palabra o borra la búsqueda.
        </p>
      ) : (
        <section
          className="enc-lista"
          data-testid="enc-lista"
          data-seccion={shown}
          data-resultados={list.length}
        >
          {list.map((e) => (
            <Entry key={entryKey(e)} entry={e} focused={focus === entryKey(e)} onLink={go} />
          ))}
        </section>
      )}
    </main>
  );
}

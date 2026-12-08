// F4 (ESP-006 T4.1/T4.5): catálogo vigente, unidades publicadas e instantáneas de catálogo.
// DEC-036: catálogo vigente = catálogo base (catalog.json) + ÚLTIMA versión de cada unidad publicada (con sus armas,
// hechizos y apoyos), recalculado al publicar sin reiniciar y con su hash. Cada preparación de partida fija una
// instantánea de catálogo que se guarda en catalog_snapshots para la repetición.
// DEC-037: versiones inmutables en unit_versions (un trigger impide UPDATE); ids definitivos derivados del autor.
import type { DatabaseSync } from "node:sqlite";
import type { ContentResolver, LoadedContent } from "../content";
import {
  catalogHash,
  renameBundleIds,
  withRuleset,
  type Catalog,
  type Id,
  type ResolvedUnitBundle,
} from "@perfectday/content";

/** Paquete publicado tal como se guarda en unit_versions.bundle_json (ids definitivos). */
export type PublishedBundle = ResolvedUnitBundle;

export interface UnitVersionRow {
  readonly unitId: string;
  readonly version: number;
  readonly authorId: string;
  readonly bundle: PublishedBundle;
  readonly minCost: number;
  readonly createdAt: string;
  /** DEC-041: descripción del autor por id definitivo (unidad, armas, hechizos y apoyos nuevos). */
  readonly notes: Readonly<Record<string, string>>;
}

export interface CatalogEntry {
  readonly catalog: Catalog;
  readonly hash: string;
}

/** Fragmento de id del autor: `p` + 10 hex de su id (DEC-037). */
export function authorKey(userId: string): string {
  const hex = userId.toLowerCase().replace(/[^0-9a-f]/g, "");
  return `p${(hex || "0").slice(0, 10)}`;
}

/** Slug de id: minúsculas sin tildes, [a-z0-9_], como mucho `max` caracteres. */
export function slugify(text: string, max = 16): string {
  const s = text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, max)
    .replace(/_+$/g, "");
  return s || "x";
}

interface RawRow {
  unit_id: string;
  version: number;
  author_id: string;
  bundle_json: string;
  min_cost: number;
  created_at: string;
  notes_json: string | null;
}

const toRow = (r: RawRow): UnitVersionRow => ({
  unitId: r.unit_id,
  version: r.version,
  authorId: r.author_id,
  bundle: JSON.parse(r.bundle_json) as PublishedBundle,
  minCost: r.min_cost,
  createdAt: r.created_at,
  notes: r.notes_json ? (JSON.parse(r.notes_json) as Record<string, string>) : {},
});

/** Catálogo base + paquetes publicados (la última versión de cada unidad). */
export function composeCatalog(base: Catalog, bundles: readonly PublishedBundle[]): Catalog {
  const units = { ...base.units };
  const weapons = { ...base.weapons };
  const spells = { ...base.spells };
  const supports = { ...base.supports };
  for (const b of bundles) {
    units[b.unit.id] = b.unit;
    for (const w of b.weapons) weapons[w.id] = w;
    for (const s of b.spells) spells[s.id] = s;
    for (const s of b.supports) supports[s.id] = s;
  }
  return { ...base, units, weapons, spells, supports };
}

const SNAPSHOT_CACHE = 16;

export class CatalogService {
  private current: CatalogEntry;
  private readonly cache = new Map<string, Catalog>();

  constructor(
    private readonly raw: DatabaseSync,
    readonly base: CatalogEntry,
    private readonly log: (line: string) => void = () => undefined,
  ) {
    this.current = this.compose();
  }

  /** Catálogo vigente (DEC-036). */
  vigente(): CatalogEntry {
    return this.current;
  }

  /** Recalcula el catálogo vigente desde unit_versions (tras publicar). */
  refresh(): CatalogEntry {
    this.current = this.compose();
    return this.current;
  }

  /** Fija la instantánea de catálogo de una preparación y la guarda (idempotente por hash). */
  snapshot(): CatalogEntry {
    const entry = this.current;
    this.raw
      .prepare("INSERT OR IGNORE INTO catalog_snapshots (hash, json) VALUES (?, ?)")
      .run(entry.hash, JSON.stringify(entry.catalog));
    this.remember(entry.hash, entry.catalog);
    return entry;
  }

  /** Catálogo por hash: vigente, base o instantánea guardada (repetición, DEC-036). Comprueba el hash. */
  byHash(hash: string): Catalog | undefined {
    if (hash === this.current.hash) return this.current.catalog;
    if (hash === this.base.hash) return this.base.catalog;
    const cached = this.cache.get(hash);
    if (cached) return cached;
    const row = this.raw.prepare("SELECT json FROM catalog_snapshots WHERE hash = ?").get(hash) as
      { json: string } | undefined;
    if (!row) return undefined;
    const catalog = JSON.parse(row.json) as Catalog;
    if (catalogHash(catalog) !== hash) {
      this.log(`AVISO: la instantánea ${hash.slice(0, 16)}… no tiene el hash registrado`);
      return undefined;
    }
    this.remember(hash, catalog);
    return catalog;
  }

  // ── Unidades publicadas (DEC-037) ──────────────────────────────────────────────────────────────

  latest(unitId: string): UnitVersionRow | undefined {
    const r = this.raw
      .prepare("SELECT * FROM unit_versions WHERE unit_id = ? ORDER BY version DESC LIMIT 1")
      .get(unitId) as RawRow | undefined;
    return r ? toRow(r) : undefined;
  }

  versions(unitId: string): UnitVersionRow[] {
    const rows = this.raw
      .prepare("SELECT * FROM unit_versions WHERE unit_id = ? ORDER BY version ASC")
      .all(unitId) as unknown as RawRow[];
    return rows.map(toRow);
  }

  /** Última versión de cada unidad del autor. */
  mine(authorId: string): UnitVersionRow[] {
    const rows = this.raw
      .prepare(
        `SELECT v.* FROM unit_versions v
           JOIN (SELECT unit_id, MAX(version) AS version FROM unit_versions GROUP BY unit_id) m
             ON m.unit_id = v.unit_id AND m.version = v.version
          WHERE v.author_id = ? ORDER BY v.unit_id`,
      )
      .all(authorId) as unknown as RawRow[];
    return rows.map(toRow);
  }

  /** DEC-041: últimas publicaciones (todas las versiones de todos los autores), lo más reciente primero. */
  history(limit: number): UnitVersionRow[] {
    const rows = this.raw
      .prepare("SELECT * FROM unit_versions ORDER BY created_at DESC, id DESC LIMIT ?")
      .all(limit) as unknown as RawRow[];
    return rows.map(toRow);
  }

  /**
   * Publica la versión siguiente de una unidad (1 si es nueva) con ids definitivos derivados del autor y de la
   * unidad: `unit.<autor>_<slug>` y `weapon|spell|support.<autor>_<slugUnidad>_<slug>` (DEC-037). Las armas,
   * hechizos y apoyos nuevos pertenecen a su unidad y se versionan con ella. Síncrono: atómico en el proceso.
   */
  publish(input: {
    readonly authorId: string;
    readonly authorAlias: string;
    readonly resolved: ResolvedUnitBundle;
    readonly minCost: number;
    /** PUT: unidad existente (ya comprobados existencia y autoría). */
    readonly unitId?: string;
    /** DEC-041: descripciones del autor por id de borrador (`draft.<slug>`) de armas, hechizos y apoyos. */
    readonly draftNotes?: Readonly<Record<string, string>>;
  }): { unitId: string; version: number; catalog: CatalogEntry } {
    const key = authorKey(input.authorId);
    let unitId = input.unitId;
    if (!unitId) {
      const slug = slugify(input.resolved.unit.name);
      unitId = `unit.${key}_${slug}`;
      for (let n = 2; this.latest(unitId) || unitId in this.base.catalog.units; n++) {
        unitId = `unit.${key}_${slug}_${n}`;
      }
    }
    const unitSlug = unitId.slice(`unit.${key}_`.length) || slugify(input.resolved.unit.name);
    const used = new Set<string>();
    const notes: Record<string, string> = {};
    if (input.resolved.unit.description) notes[unitId] = input.resolved.unit.description;
    const renamed = renameBundleIds(input.resolved, (draftId, kind) => {
      // Dos borradores con el mismo slug (p. ej. draft.a-b y draft.a_b) no pueden compartir id.
      const base = `${kind}.${key}_${unitSlug}_${slugify(draftId.slice("draft.".length))}`;
      let id = base;
      for (let n = 2; used.has(id); n++) id = `${base}_${n}`;
      used.add(id);
      const note = input.draftNotes?.[draftId];
      if (note) notes[id] = note;
      return id;
    });
    const version = (this.latest(unitId)?.version ?? 0) + 1;
    const bundle: PublishedBundle = {
      ...renamed,
      unit: {
        ...renamed.unit,
        id: unitId as Id,
        version,
        authorId: input.authorId,
        authorAlias: input.authorAlias,
      },
    };
    this.raw
      .prepare(
        `INSERT INTO unit_versions (unit_id, version, author_id, bundle_json, min_cost, created_at, notes_json)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        unitId,
        version,
        input.authorId,
        JSON.stringify(bundle),
        input.minCost,
        new Date().toISOString(),
        JSON.stringify(notes),
      );
    const catalog = this.refresh();
    this.log(
      `unidad ${unitId} v${version} publicada; catálogo vigente ${catalog.hash.slice(0, 20)}…`,
    );
    return { unitId, version, catalog };
  }

  // ── Interno ────────────────────────────────────────────────────────────────────────────────────

  private compose(): CatalogEntry {
    const rows = this.raw
      .prepare(
        `SELECT v.* FROM unit_versions v
           JOIN (SELECT unit_id, MAX(version) AS version FROM unit_versions GROUP BY unit_id) m
             ON m.unit_id = v.unit_id AND m.version = v.version
          ORDER BY v.unit_id`,
      )
      .all() as unknown as RawRow[];
    if (rows.length === 0) return this.base;
    // DEC-096: los paquetes publicados traen funciones de impacto y daño originales; el conjunto de reglas del
    // catálogo base se les aplica igual (una sola fórmula). Con las reglas originales no cambia nada.
    const reglas = this.base.catalog.rules.reglas;
    const compuesto = composeCatalog(
      this.base.catalog,
      rows.map((r) => toRow(r).bundle),
    );
    const catalog = reglas ? withRuleset(compuesto, reglas) : compuesto;
    return { catalog, hash: catalogHash(catalog) };
  }

  private remember(hash: string, catalog: Catalog) {
    this.cache.set(hash, catalog);
    if (this.cache.size > SNAPSHOT_CACHE) {
      const oldest = this.cache.keys().next().value;
      if (oldest !== undefined) this.cache.delete(oldest);
    }
  }
}

/**
 * Resolutor de contenido para la repetición (DEC-036, HU-022): el catálogo por hash sale de las instantáneas de
 * catalog_snapshots (o del base/vigente); los mapas, del contenido cargado.
 */
export function snapshotResolver(
  catalogs: CatalogService,
  content: LoadedContent,
): ContentResolver {
  return {
    catalog: (hash) => catalogs.byHash(hash),
    map: (id) => content.maps.get(id),
  };
}

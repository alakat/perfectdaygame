/**
 * Enciclopedia autogenerada (O2-5, REQ-026, DEC-051): índice de TODO el catálogo (unidades, armas,
 * hechizos, apoyos, estados y terrenos) con sus datos, textos derivados de los datos y enlaces
 * cruzados. Funciones puras: ninguna entrada está escrita a mano; un catálogo distinto (p. ej. el
 * catálogo vigente con unidades de la comunidad) da otra enciclopedia sin tocar código.
 */
import {
  ATTRS,
  type Attr,
  type Catalog,
  type Effect,
  type Modifier,
  type Shape,
} from "@perfectday/content";

export const ENC_SECTIONS = [
  "unidades",
  "armas",
  "hechizos",
  "apoyos",
  "estados",
  "terrenos",
] as const;
export type EncSection = (typeof ENC_SECTIONS)[number];

export const SECTION_LABEL: Readonly<Record<EncSection, string>> = {
  unidades: "Unidades",
  armas: "Armas",
  hechizos: "Hechizos",
  apoyos: "Apoyos",
  estados: "Estados",
  terrenos: "Terrenos",
};

/** Autoría de las unidades originales (las que no son de la comunidad). */
export const AUTOR_ORIGINAL = "PerfectDay";

export interface EncLink {
  readonly section: EncSection;
  readonly id: string;
  readonly name: string;
}

/** Grupo de enlaces cruzados de una entrada («Acciones», «La usan»…). */
export interface EncLinkGroup {
  readonly label: string;
  readonly links: readonly EncLink[];
}

export interface EncShape {
  readonly label: string;
  readonly reach: Shape;
  readonly area?: Shape;
}

export interface EncEntry {
  readonly section: EncSection;
  readonly id: string;
  readonly name: string;
  /** Línea bajo el nombre (clase, tipo de apoyo…). */
  readonly subtitle: string;
  /** Texto del catálogo (solo las unidades lo tienen). */
  readonly description: string;
  /** Pares etiqueta-valor derivados de los datos. */
  readonly facts: readonly (readonly [string, string])[];
  readonly attrs?: Readonly<Record<Attr, number>>;
  readonly groups: readonly EncLinkGroup[];
  readonly shape?: EncShape;
  /** Solo unidades. */
  readonly unit?: {
    readonly classId: string;
    readonly spriteId: string | null;
    readonly version: number;
    readonly author: string;
    readonly community: boolean;
  };
}

export interface Encyclopedia {
  readonly catalogVersion: string;
  readonly entries: readonly EncEntry[];
}

const num = (n: number): string =>
  Number.isInteger(n) ? String(n) : n.toFixed(2).replace(".", ",");
const pct = (p: number): string => `${num(Math.round(p * 1000) / 10)} %`;

const SHAPE_KIND: Readonly<Record<Shape["kind"], string>> = {
  cross: "en cruz",
  manhattan: "en rombo",
  square: "en cuadrado",
};

export function shapeText(s: Shape): string {
  const dist = s.min === s.max ? `${s.min}` : `${s.min}-${s.max}`;
  const excl = s.exclude?.length ? `, salvo ${s.exclude.length} casillas` : "";
  return `${dist} casillas ${SHAPE_KIND[s.kind]}${excl}`;
}

export function modifiersText(mods: readonly Modifier[]): string {
  return mods
    .flatMap((m) => [
      m.add ? `${m.add > 0 ? "+" : ""}${m.add} ${m.attr}` : "",
      m.mult !== undefined && m.mult !== 1 ? `×${num(m.mult)} ${m.attr}` : "",
    ])
    .filter(Boolean)
    .join(", ");
}

const quien = (t: "self" | "target"): string => (t === "self" ? "al lanzador" : "al objetivo");

export function effectText(e: Effect, catalog: Catalog): string {
  switch (e.kind) {
    case "none":
      return "ninguno";
    case "damage":
      return `daño de fuerza ${e.strength} (${e.damage.source} contra ${e.damage.defense}; impacto ${e.hit.attack} contra ${e.hit.defense})`;
    case "flatDamage":
      return `daño fijo de ${num(e.coef)} × ${e.attr} ${quien(e.target)}`;
    case "percentVitDamage":
      return `daño del ${num(e.percent)} % de la VIT ${quien(e.target)}`;
    case "heal":
      return `cura ${num(e.coef)} × ${e.attr}`;
    case "applyState":
      return `aplica ${catalog.states[e.stateId]?.name ?? e.stateId} ${quien(e.target)}`;
    case "death":
      return `muerte ${quien(e.target)}`;
  }
}

/** Estado que puede aplicar un efecto (para los enlaces cruzados), o null. */
const effectState = (e: Effect): string | null => (e.kind === "applyState" ? e.stateId : null);

const sectionOfAction = (catalog: Catalog, id: string): EncSection | null =>
  catalog.weapons[id] ? "armas" : catalog.spells[id] ? "hechizos" : null;

function actionLink(catalog: Catalog, id: string): EncLink | null {
  const section = sectionOfAction(catalog, id);
  if (!section) return null;
  const name = (section === "armas" ? catalog.weapons[id]?.name : catalog.spells[id]?.name) ?? id;
  return { section, id, name };
}

const byName = <T extends { readonly name: string; readonly id: string }>(a: T, b: T): number =>
  a.name.localeCompare(b.name, "es") || a.id.localeCompare(b.id);

/** Unidades que usan un arma o hechizo (como acción o contraataque), ordenadas por nombre. */
export function usersOfAction(catalog: Catalog, actionId: string): EncLink[] {
  return Object.values(catalog.units)
    .filter((u) => u.actions.includes(actionId) || u.counterAction === actionId)
    .sort(byName)
    .map((u) => ({ section: "unidades" as const, id: u.id, name: u.name }));
}

function usersOfSupport(catalog: Catalog, supportId: string): EncLink[] {
  return Object.values(catalog.units)
    .filter((u) => u.supportId === supportId)
    .sort(byName)
    .map((u) => ({ section: "unidades" as const, id: u.id, name: u.name }));
}

/** Armas y hechizos que aplican un estado. */
function sourcesOfState(catalog: Catalog, stateId: string): EncLink[] {
  const weapons = Object.values(catalog.weapons)
    .filter((w) => w.onHitState === stateId)
    .map((w) => ({ section: "armas" as const, id: w.id, name: w.name }));
  const spells = Object.values(catalog.spells)
    .filter((s) => effectState(s.effect) === stateId || effectState(s.failEffect) === stateId)
    .map((s) => ({ section: "hechizos" as const, id: s.id, name: s.name }));
  return [...weapons, ...spells].sort(byName);
}

const group = (label: string, links: readonly EncLink[]): EncLinkGroup[] =>
  links.length > 0 ? [{ label, links }] : [];

const stateLink = (catalog: Catalog, id: string | null | undefined): EncLink[] => {
  const st = id ? catalog.states[id] : undefined;
  return st ? [{ section: "estados", id: st.id, name: st.name }] : [];
};

/** Unidad publicada por un jugador (DEC-016): tiene autor y no es el de las originales. */
export function isCommunityUnit(u: {
  readonly authorId?: string;
  readonly authorAlias?: string;
}): boolean {
  return u.authorId !== undefined || (!!u.authorAlias && u.authorAlias !== AUTOR_ORIGINAL);
}

function unitEntries(catalog: Catalog): EncEntry[] {
  return Object.values(catalog.units).map((u) => {
    const cls = catalog.classes[u.classId];
    const community = isCommunityUnit(u);
    const author = u.authorAlias ?? (community ? "anónimo" : AUTOR_ORIGINAL);
    // Una acción repetida (el Soldado lleva dos veces la espada) se enlaza una sola vez.
    const actions = [...new Set(u.actions)].flatMap((id) => actionLink(catalog, id) ?? []);
    const counter = u.counterAction ? actionLink(catalog, u.counterAction) : null;
    const support = u.supportId ? catalog.supports[u.supportId] : undefined;
    return {
      section: "unidades" as const,
      id: u.id,
      name: u.name,
      subtitle: `Clase ${cls?.name ?? u.classId}`,
      description: u.description,
      facts: [
        ["Coste", `${u.baseCost} puntos (rango 1)`],
        ["Autor", community ? `${author} (comunidad)` : author],
        ["Versión", String(u.version)],
      ],
      attrs: u.baseAttrs,
      groups: [
        ...group("Acciones", actions),
        ...group("Contraataque", counter ? [counter] : []),
        ...group(
          "Apoyo",
          support ? [{ section: "apoyos", id: support.id, name: support.name }] : [],
        ),
      ],
      unit: {
        classId: u.classId,
        spriteId: u.spriteId ?? null,
        version: u.version,
        author,
        community,
      },
    };
  });
}

/**
 * DEC-096: con el crítico condicional, cuándo es crítico un golpe y por cuánto multiplica (dato del catálogo). Vacío
 * con el crítico por tirada de las reglas originales.
 */
function critFact(catalog: Catalog, critMult: number): (readonly [string, string])[] {
  const r = catalog.rules.reglas;
  if (!r?.piezas.d2) return [];
  const con = [
    r.critico.con.preparado ? "es un ataque preparado" : null,
    r.critico.con.estado ? "el objetivo tiene un estado alterado perjudicial" : null,
    r.critico.con.apoyo ? "golpeas con un apoyo ofensivo" : null,
  ].filter((x) => x !== null);
  if (con.length === 0) return [];
  return [["Crítico", `daño × ${num(critMult)} si ${con.join(", o si ")}; sin tirada`]];
}

function weaponEntries(catalog: Catalog): EncEntry[] {
  return Object.values(catalog.weapons).map((w) => ({
    section: "armas" as const,
    id: w.id,
    name: w.name,
    subtitle: w.preparationUt > 0 ? "Arma de ataque preparado" : "Arma",
    description: "",
    facts: [
      ["Fuerza", String(w.strength)],
      ["Alcance", shapeText(w.reach)],
      ...(w.area ? ([["Área", shapeText(w.area)]] as const) : []),
      ["Impacto", `${w.hit.attack} del atacante contra ${w.hit.defense} del defensor`],
      ["Daño", `${num(w.damage.sourceCoef)} × ${w.damage.source} + fuerza − ${w.damage.defense}`],
      ...critFact(catalog, w.damage.critMult),
      ["Coste de tiempo", `${catalog.rules.costs.combat} UT`],
      ...(w.preparationUt > 0
        ? ([["Preparación", `${w.preparationUt} UT (golpe diferido)`]] as const)
        : []),
    ],
    groups: [
      ...group("Estado al impactar", stateLink(catalog, w.onHitState)),
      ...group("La usan", usersOfAction(catalog, w.id)),
    ],
    shape: { label: "Alcance", reach: w.reach, ...(w.area ? { area: w.area } : {}) },
  }));
}

function spellEntries(catalog: Catalog): EncEntry[] {
  return Object.values(catalog.spells).map((s) => ({
    section: "hechizos" as const,
    id: s.id,
    name: s.name,
    subtitle: "Hechizo",
    description: "",
    facts: [
      ["Coste de magia", `${s.pmCost} PM`],
      ["Coste de tiempo", `${s.castUt ?? catalog.rules.costs.cast} UT`],
      ["Alcance", shapeText(s.reach)],
      ...(s.area ? ([["Área", shapeText(s.area)]] as const) : []),
      ["Efecto", effectText(s.effect, catalog)],
      ["Probabilidad de fallo", pct(s.failChance)],
      ...(s.failEffect.kind !== "none"
        ? ([["Si falla", effectText(s.failEffect, catalog)]] as const)
        : []),
    ],
    groups: [
      ...group("Estados que aplica", [
        ...stateLink(catalog, effectState(s.effect)),
        ...stateLink(catalog, effectState(s.failEffect)).filter(
          (l) => l.id !== effectState(s.effect),
        ),
      ]),
      ...group("Lo usan", usersOfAction(catalog, s.id)),
    ],
    shape: { label: "Alcance", reach: s.reach, ...(s.area ? { area: s.area } : {}) },
  }));
}

function supportEntries(catalog: Catalog): EncEntry[] {
  return Object.values(catalog.supports).map((s) => ({
    section: "apoyos" as const,
    id: s.id,
    name: s.name,
    subtitle: s.order === "offensive" ? "Apoyo ofensivo" : "Apoyo defensivo",
    description: "",
    facts: [
      ["Efecto", modifiersText(s.modifiers) || "ninguno"],
      [
        "Se aplica",
        s.order === "offensive" ? "cuando un aliado ataca" : "cuando un aliado defiende",
      ],
      ["Influencia", shapeText(s.influence)],
    ],
    groups: group("Lo dan", usersOfSupport(catalog, s.id)),
    shape: { label: "Influencia", reach: s.influence },
  }));
}

function stateEntries(catalog: Catalog): EncEntry[] {
  return Object.values(catalog.states).map((s) => ({
    section: "estados" as const,
    id: s.id,
    name: s.name,
    subtitle: "Estado alterado",
    description: "",
    facts: [
      ["Duración", `${s.durationUt} UT`],
      ["Modificadores", modifiersText(s.modifiers) || "ninguno"],
      ...(s.tick
        ? ([["Cada", `${s.tick.everyUt} UT: ${effectText(s.tick.effect, catalog)}`]] as const)
        : []),
    ],
    groups: group("Lo aplican", sourcesOfState(catalog, s.id)),
  }));
}

function terrainEntries(catalog: Catalog): EncEntry[] {
  return Object.values(catalog.terrains).map((t) => ({
    section: "terrenos" as const,
    id: t.id,
    name: t.name,
    subtitle: t.passable ? "Terreno transitable" : "Terreno intransitable",
    description: "",
    facts: [
      ["Paso", t.passable ? "sí" : "no"],
      ...(t.passable ? ([["Coste de movimiento", String(t.moveCost)]] as const) : []),
      ...(t.tags.length > 0 ? ([["Etiquetas", t.tags.join(", ")]] as const) : []),
    ],
    groups: [],
  }));
}

/** Índice completo del catálogo: cada sección ordenada por nombre. */
export function buildEncyclopedia(catalog: Catalog): Encyclopedia {
  const sections: readonly EncEntry[][] = [
    unitEntries(catalog),
    weaponEntries(catalog),
    spellEntries(catalog),
    supportEntries(catalog),
    stateEntries(catalog),
    terrainEntries(catalog),
  ];
  return {
    catalogVersion: catalog.version,
    entries: sections.flatMap((s) => [...s].sort(byName)),
  };
}

/** Texto comparable: sin mayúsculas ni acentos («Cañón» = «canon»). */
export function normalizeText(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

/** Entradas cuyo nombre contiene la consulta (sin acentos ni mayúsculas); vacía = todas. */
export function searchEntries(enc: Encyclopedia, query: string): EncEntry[] {
  const q = normalizeText(query);
  return q ? enc.entries.filter((e) => normalizeText(e.name).includes(q)) : [...enc.entries];
}

export function entriesOf(entries: readonly EncEntry[], section: EncSection): EncEntry[] {
  return entries.filter((e) => e.section === section);
}

export function sectionCounts(entries: readonly EncEntry[]): Record<EncSection, number> {
  const out = Object.fromEntries(ENC_SECTIONS.map((s) => [s, 0])) as Record<EncSection, number>;
  for (const e of entries) out[e.section] += 1;
  return out;
}

export function findEntry(enc: Encyclopedia, section: EncSection, id: string): EncEntry | null {
  return enc.entries.find((e) => e.section === section && e.id === id) ?? null;
}

/** Atributos en el orden del catálogo, para pintarlos en tabla. */
export function attrRow(
  attrs: Readonly<Record<Attr, number>>,
): readonly (readonly [Attr, number])[] {
  return ATTRS.map((a) => [a, attrs[a]] as const);
}

/** Id corto para los testid («unit.soldier» → «unit.soldier», estable y único por sección). */
export const entryKey = (e: Pick<EncEntry, "section" | "id">): string => `${e.section}:${e.id}`;

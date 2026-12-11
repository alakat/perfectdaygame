/**
 * Catálogo derivado por batalla y luz (ESP-009 §4.4; DEC-057, DEC-059): enseñanzas de luz, variantes de las
 * unidades enseñadas y «de noche se ve peor». El catálogo base no se toca: cada batalla se crea con una copia.
 *
 * Validación del derivado (prueba de concepto de R3): se reconstruye un documento de autoría equivalente (todo en
 * línea, sin presets) y se pasa por `loadCatalog` de `packages/content`; el derivado vale si carga sin errores y el
 * catálogo resuelto que devuelve tiene el mismo `stableHash`. Así se aplican los mismos esquemas, prefijos de id y
 * referencias que al catálogo del juego sin tocar `packages/content/src`.
 */
import {
  AUTHORING_SCHEMA_VERSION,
  loadCatalog,
  stableHash,
  withRuleset,
  type Catalog,
  type EnsenanzaLuzDef,
  type Luz,
  type SendaConfig,
  type Spell,
  type Support,
  type TipoEnsenanza,
  type Unit,
  type Weapon,
} from "@perfectday/content";
import { effectiveConfig } from "./clock";
import type { RunState, RunUnit, SendaCtx } from "./types";

/** Prefijo de los ids de las enseñanzas de luz en senda.json. */
export const PREFIJO_LUZ = "luz.";

const PREFIJO_CATALOGO: Readonly<Record<TipoEnsenanza, string>> = {
  arma: "weapon",
  hechizo: "spell",
  apoyo: "support",
};

/** Id del catálogo derivado de una enseñanza de luz: "luz.hoja_del_alba" → "weapon.senda_hoja_del_alba". */
export const lightTeachingId = (def: Pick<EnsenanzaLuzDef, "id" | "tipo">): string =>
  `${PREFIJO_CATALOGO[def.tipo]}.senda_${def.id.slice(PREFIJO_LUZ.length)}`;

/** Id de la variante de una unidad enseñada: "u3" → "unit.senda_u3". */
export const variantId = (key: string): string => `unit.senda_${key}`;

/** Id de la variante de una unidad rival que lleva «Sentencia»: "unit.rival_chaman" → "unit.senda_sentencia_rival_chaman". */
export const sentenceVariantId = (unitId: string): string =>
  `unit.senda_sentencia_${unitId.slice(unitId.indexOf(".") + 1)}`;

/**
 * Catálogo de una batalla con las variantes de «Sentencia» de esas unidades: copia de la unidad con el hechizo añadido
 * a sus acciones, como las enseñanzas (ESP-012 §4.4, regla 11; DEC-057). Sin unidades, el mismo catálogo.
 */
export function withSentence(
  catalog: Catalog,
  spellId: string,
  unitIds: readonly string[],
): Catalog {
  if (unitIds.length === 0 || !catalog.spells[spellId]) return catalog;
  const ids = [...new Set(unitIds)].sort();
  // Memorizado por catálogo y unidades: así se valida una sola vez (validateOnce).
  const clave = `${spellId}|${ids.join(",")}`;
  let porIds = conSentencia.get(catalog);
  if (!porIds) conSentencia.set(catalog, (porIds = new Map()));
  const hecho = porIds.get(clave);
  if (hecho) return hecho;
  const units: Record<string, Unit> = { ...catalog.units };
  for (const id of ids) {
    const def = catalog.units[id];
    if (!def) continue;
    const vid = sentenceVariantId(id);
    units[vid] = { ...def, id: vid, actions: [...def.actions, spellId] };
  }
  const out = { ...catalog, units };
  porIds.set(clave, out);
  return out;
}

const conSentencia = new WeakMap<Catalog, Map<string, Catalog>>();

/** Id con el que una enseñanza entra en el catálogo de la batalla (el del catálogo base o el de su versión de luz). */
function catalogIdOf(ctx: SendaCtx, run: RunState, id: string): string {
  if (!id.startsWith(PREFIJO_LUZ)) return id;
  const def = effectiveConfig(ctx, run.ascension).ensenanzas.deLuz.find((d) => d.id === id);
  return def ? lightTeachingId(def) : id;
}

/** Id de la unidad en la batalla: su variante si tiene enseñanzas; si no, el del catálogo base. */
export function battleUnitId(u: RunUnit): string {
  return u.ensenanzas.length > 0 ? variantId(u.key) : u.unitId;
}

// Límites del esquema de autoría del catálogo (packages/content/src/schema.ts).
const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));
const FUERZA = { min: 0, max: 10 };
const PM = { min: 0, max: 1000 };
const COEF = { min: 0, max: 10 };
const ADD = { min: -10, max: 10 };

function lightWeapon(base: Weapon, def: EnsenanzaLuzDef, luz: Luz): Weapon {
  const a = def.porLuz[luz];
  const max = base.reach.max + (a?.alcance ?? 0);
  return {
    ...base,
    id: lightTeachingId(def),
    name: def.name,
    strength: clamp(Math.round(base.strength + (a?.fuerza ?? 0)), FUERZA.min, FUERZA.max),
    reach: { ...base.reach, max: Math.max(base.reach.min, max) },
  };
}

function lightSpell(base: Spell, def: EnsenanzaLuzDef, luz: Luz): Spell {
  const a = def.porLuz[luz];
  const effect =
    base.effect.kind === "heal" && a?.efectoFactor !== undefined
      ? {
          ...base.effect,
          coef: clamp(base.effect.coef * a.efectoFactor, COEF.min, COEF.max),
        }
      : base.effect;
  return {
    ...base,
    id: lightTeachingId(def),
    name: def.name,
    pmCost: clamp(Math.round(base.pmCost * (a?.pmFactor ?? 1)), PM.min, PM.max),
    effect,
  };
}

function lightSupport(base: Support, def: EnsenanzaLuzDef, luz: Luz): Support {
  const f = def.porLuz[luz]?.modificadoresFactor ?? 1;
  return {
    ...base,
    id: lightTeachingId(def),
    name: def.name,
    modifiers: base.modifiers.map((m) =>
      m.add === undefined ? m : { ...m, add: clamp(Math.round(m.add * f), ADD.min, ADD.max) },
    ),
  };
}

const rivales = new WeakMap<SendaCtx, Catalog>();

/**
 * DEC-085: unidades del catálogo con los ajustes de balance de La Senda (`config.ajustesUnidad`): a cada atributo
 * ajustado se le suma su valor, con suelo en 0. Sin ajustes devuelve el mismo objeto.
 */
export function withUnitAdjustments(
  units: Readonly<Record<string, Unit>>,
  ajustes: SendaConfig["ajustesUnidad"],
): Readonly<Record<string, Unit>> {
  const lista = Object.entries(ajustes ?? {}).filter(([id]) => units[id] !== undefined);
  if (lista.length === 0) return units;
  const out: Record<string, Unit> = { ...units };
  for (const [id, delta] of lista) {
    const u = out[id] as Unit;
    const baseAttrs = { ...u.baseAttrs };
    for (const [a, d] of Object.entries(delta) as [keyof typeof baseAttrs, number][])
      baseAttrs[a] = Math.max(0, baseAttrs[a] + d);
    out[id] = { ...u, baseAttrs };
  }
  return out;
}

/**
 * Catálogo base más el catálogo de rivales (`rivales.catalogo`, DEC-067), sin enseñanzas ni noche (ESP-012 §4.3).
 * Las unidades del catálogo base que no declaran `spriteId` reciben el de `config.sprites` (ESP-012 §4.5, punto 2;
 * regla cerrada 25), y así lo heredan sus variantes `unit.senda_<clave>`. Lo valida createRun. Memorizado por `ctx`.
 */
export function rivalCatalog(ctx: SendaCtx): Catalog {
  const hecho = rivales.get(ctx);
  if (hecho) return hecho;
  const base = ctx.catalog;
  const rv = ctx.config.rivales.catalogo;
  // DEC-085: los ajustes de balance de La Senda se aplican a las unidades del catálogo base.
  const conSprite: Record<string, Unit> = {
    ...withUnitAdjustments(base.units, ctx.config.ajustesUnidad),
  };
  for (const [id, spriteId] of Object.entries(ctx.config.sprites)) {
    const u = conSprite[id];
    if (u && u.spriteId === undefined) conSprite[id] = { ...u, spriteId };
  }
  const unido: Catalog = {
    ...base,
    units: { ...conSprite, ...rv.units },
    weapons: { ...base.weapons, ...rv.weapons },
    spells: { ...base.spells, ...rv.spells },
    supports: { ...base.supports, ...rv.supports },
    states: { ...base.states, ...rv.states },
  };
  // DEC-096: el catálogo de rivales trae datos originales; el conjunto de reglas del catálogo base se le aplica
  // igual (una sola fórmula para la compañía y los rivales). Con las reglas originales no cambia nada.
  const out = base.rules.reglas ? withRuleset(unido, base.rules.reglas) : unido;
  rivales.set(ctx, out);
  return out;
}

const deCompania = new WeakMap<SendaCtx, Map<number, Catalog>>();

/** VIT de partida de una unidad de la compañía (DEC-083): `min(10, max(vitMin, ceil(VIT × vitFactor)))`. */
export function companyVit(
  sup: { readonly vitMin: number; readonly vitFactor: number },
  vit: number,
): number {
  return Math.min(10, Math.max(sup.vitMin, Math.ceil(vit * sup.vitFactor - 1e-9)));
}

/**
 * Catálogo del que salen los atributos de partida de las unidades de la compañía (DEC-083: supervivencia solo en La
 * Senda): el catálogo base con la VIT de cada unidad transformada por `compania.supervivencia` (`companyVit`). Lo usan
 * `createRun` y los reclutas al sortear los atributos; con valores neutros (1 y 1) es el catálogo base. No entra en
 * ninguna batalla (las unidades de la compañía llevan sus `attrs`), no toca a los rivales ni a otros modos.
 * Memorizado por `ctx` y ascensión.
 */
export function companyCatalog(ctx: SendaCtx, ascension: number): Catalog {
  let porAsc = deCompania.get(ctx);
  if (!porAsc) deCompania.set(ctx, (porAsc = new Map()));
  const hecho = porAsc.get(ascension);
  if (hecho) return hecho;
  const config = effectiveConfig(ctx, ascension);
  const sup = config.compania.supervivencia;
  // DEC-085: primero los ajustes de balance de La Senda; después, la supervivencia (DEC-083).
  const ajustadas = withUnitAdjustments(ctx.catalog.units, config.ajustesUnidad);
  const base = ajustadas === ctx.catalog.units ? ctx.catalog : { ...ctx.catalog, units: ajustadas };
  let out = base;
  if (sup.vitMin > 1 || sup.vitFactor !== 1) {
    const units: Record<string, Unit> = {};
    for (const [id, u] of Object.entries(base.units)) {
      units[id] = { ...u, baseAttrs: { ...u.baseAttrs, VIT: companyVit(sup, u.baseAttrs.VIT) } };
    }
    out = { ...base, units };
  }
  porAsc.set(ascension, out);
  return out;
}

const validados = new WeakMap<Catalog, ReturnType<typeof validateRunCatalog>>();

/** validateRunCatalog memorizado por catálogo (el catálogo de rivales se valida una vez por contexto). */
export function validateOnce(catalog: Catalog): ReturnType<typeof validateRunCatalog> {
  const hecho = validados.get(catalog);
  if (hecho) return hecho;
  const v = validateRunCatalog(catalog);
  validados.set(catalog, v);
  return v;
}

/**
 * Catálogo con el que se libra una batalla de esta senda con esa luz (ESP-009 §4.4). Parte de rivalCatalog
 * (ESP-012 §4.3): sin enseñanzas y sin noche es ese mismo objeto; si no, una copia con: 1) las enseñanzas de luz de la compañía con los números de esa luz,
 * 2) una variante por unidad enseñada y 3) de noche, el alcance reducido de las armas largas, para los dos bandos.
 */
export function runCatalog(ctx: SendaCtx, run: RunState, luz: Luz): Catalog {
  const config = effectiveConfig(ctx, run.ascension);
  const base = rivalCatalog(ctx);
  const taught = run.compania
    .filter((u) => u.ensenanzas.length > 0)
    .sort((a, b) => Number(a.key.slice(1)) - Number(b.key.slice(1)));
  const noche = luz === "noche";
  // Apoyos de luz del catálogo de rivales que con esta luz no actúan (N2-02).
  const apagados = Object.entries(config.luz.apoyosDeLuz).filter(
    ([id, a]) => !a.luces.includes(luz) && base.supports[id] && base.supports[a.inactivo],
  );
  if (taught.length === 0 && !noche && apagados.length === 0) return base;
  if (taught.length === 0) {
    // Sin enseñanzas el derivado solo depende de la luz: se memoriza por contexto, ascensión y luz.
    const clave = `${run.ascension}|${luz}`;
    let porLuz = sinEnsenanzas.get(ctx);
    if (!porLuz) sinEnsenanzas.set(ctx, (porLuz = new Map()));
    const hecho = porLuz.get(clave);
    if (hecho) return hecho;
    const out = derive(ctx, run, luz, base, [], apagados);
    porLuz.set(clave, out);
    return out;
  }
  return derive(ctx, run, luz, base, taught, apagados);
}

const sinEnsenanzas = new WeakMap<SendaCtx, Map<string, Catalog>>();

function derive(
  ctx: SendaCtx,
  run: RunState,
  luz: Luz,
  base: Catalog,
  taught: readonly RunUnit[],
  apagados: readonly (readonly [string, { readonly inactivo: string }])[],
): Catalog {
  const config = effectiveConfig(ctx, run.ascension);
  const noche = luz === "noche";

  const weapons: Record<string, Weapon> = { ...base.weapons };
  const spells: Record<string, Spell> = { ...base.spells };
  const supports: Record<string, Support> = { ...base.supports };
  const units: Record<string, Unit> = { ...base.units };

  // 1. Enseñanzas de luz que lleva alguna unidad de la compañía, en el orden de senda.json.
  const usadas = new Set(taught.flatMap((u) => u.ensenanzas.map((e) => e.id)));
  for (const def of config.ensenanzas.deLuz) {
    if (!usadas.has(def.id)) continue;
    const id = lightTeachingId(def);
    if (def.tipo === "arma") {
      const w = base.weapons[def.baseId];
      if (w) weapons[id] = lightWeapon(w, def, luz);
    } else if (def.tipo === "hechizo") {
      const s = base.spells[def.baseId];
      if (s) spells[id] = lightSpell(s, def, luz);
    } else {
      const s = base.supports[def.baseId];
      if (s) supports[id] = lightSupport(s, def, luz);
    }
  }

  // 2. Una variante por unidad enseñada: acciones ampliadas y apoyo sustituido (el último enseñado manda).
  for (const u of taught) {
    const def = base.units[u.unitId];
    if (!def) continue;
    const acciones = u.ensenanzas
      .filter((e) => e.tipo !== "apoyo")
      .map((e) => catalogIdOf(ctx, run, e.id));
    const apoyo = u.ensenanzas.filter((e) => e.tipo === "apoyo").at(-1);
    const id = variantId(u.key);
    units[id] = {
      ...def,
      id,
      actions: [...def.actions, ...acciones],
      ...(apoyo ? { supportId: catalogIdOf(ctx, run, apoyo.id) } : {}),
    };
  }

  // 3. «De noche se ve peor» (ESP-008 §7.4): solo armas, sin bajar de reach.min; las `excluidas` no (N2-02).
  if (noche) {
    const { desde, delta, excluidas } = config.luz.alcanceNoche;
    for (const [id, w] of Object.entries(weapons)) {
      if (w.reach.max < desde || excluidas.includes(id)) continue;
      weapons[id] = {
        ...w,
        reach: { ...w.reach, max: Math.max(w.reach.min, w.reach.max + delta) },
      };
    }
  }

  // 4. Apoyos de luz que no actúan con esta luz: su entrada inactiva con el mismo id (N2-02).
  for (const [id, a] of apagados) {
    const inactivo = base.supports[a.inactivo];
    const activo = base.supports[id];
    if (inactivo && activo) supports[id] = { ...inactivo, id, name: activo.name };
  }

  return { ...base, weapons, spells, supports, units };
}

/**
 * Valida un catálogo derivado (ESP-009 §4.4, DEC-057): lo reescribe como documento de autoría equivalente, lo
 * carga con `loadCatalog` y comprueba que el resultado es idéntico. No lanza.
 */
export function validateRunCatalog(
  catalog: Catalog,
): { readonly ok: true } | { readonly ok: false; readonly errors: readonly string[] } {
  const doc = {
    schemaVersion: AUTHORING_SCHEMA_VERSION,
    version: catalog.version,
    presets: { shapes: {}, hit: {}, damage: {} },
    classes: catalog.classes,
    units: catalog.units,
    weapons: catalog.weapons,
    spells: catalog.spells,
    supports: catalog.supports,
    states: catalog.states,
    terrains: catalog.terrains,
    ranks: catalog.ranks,
    rules: catalog.rules,
    missions: {},
  };
  const r = loadCatalog(doc);
  if (!r.ok) return { ok: false, errors: r.errors.map((e) => `${e.path}: ${e.code} ${e.message}`) };
  if (stableHash(r.catalog) !== stableHash(catalog)) {
    return { ok: false, errors: ["el catálogo cargado no coincide con el derivado"] };
  }
  return { ok: true };
}

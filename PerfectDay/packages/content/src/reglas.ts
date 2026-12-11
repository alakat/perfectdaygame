/**
 * Conjuntos de reglas conmutables (DEC-096, ESP-013 §7). `data/reglas.json` declara los conjuntos («v1», «v2») y cuál
 * está activo; `withRuleset` deriva de un catálogo v1 el catálogo del conjunto pedido. El conjunto resuelto viaja en
 * `catalog.rules.reglas`: el núcleo de reglas y La Senda deciden por ese dato y no leen configuración global, de modo
 * que un catálogo sin `reglas` se resuelve exactamente con las reglas originales (rollback y repeticiones).
 */
import { z } from "zod";
import reglasData from "../data/reglas.json" with { type: "json" };
import type { Catalog, DamageFn, Effect, HitFn, RulesConfig, Ruleset } from "./types";

const pieza = z.boolean();

export const RulesetSchema = z.strictObject({
  name: z.string().min(1).max(60),
  /** Piezas conmutables por separado: D-1, D-2, D-3 (ESP-013 §2 a §4) y P-03 (§6). */
  piezas: z.strictObject({ d1: pieza, d2: pieza, d3: pieza, p03: pieza }),
  /** D-2: multiplicador del crítico condicional y qué condiciones lo dan. */
  critico: z
    .strictObject({
      mult: z.number().min(1).max(10),
      con: z.strictObject({ preparado: pieza, estado: pieza, apoyo: pieza }),
    })
    .default({ mult: 1.5, con: { preparado: true, estado: true, apoyo: true } }),
  /** D-3: PV máximos = VIT × pv; daño = bruto × impacto × mult × dano. */
  escala: z
    .strictObject({
      pv: z.number().int().min(1).max(10000),
      dano: z.number().int().min(1).max(10000),
    })
    .default({ pv: 100, dano: 100 }),
  /** D-3: una sola fórmula: impacto base y mínimo, y daño bruto mínimo, comunes a todas las armas y hechizos. */
  formula: z
    .strictObject({
      impactoBase: z.number().min(0).max(10),
      impactoMin: z.number().min(0).max(10),
      danoMin: z.number().min(0).max(100),
    })
    .default({ impactoBase: 1, impactoMin: 0.1, danoMin: 1 }),
  /**
   * D-3: ajustes sobre números del catálogo resuelto (`weapons.weapon\.axe.damage.sourceCoef`); «\.» es un punto
   * dentro de una clave. Se aplican después de las transformaciones generales.
   */
  catalogo: z
    .array(z.strictObject({ ruta: z.string().min(1).max(200), valor: z.number() }))
    .max(200)
    .default([]),
});

/**
 * Ayudas al jugador que cambian lo que sabe (no las reglas): se apagan por separado para poder volver atrás sin
 * tocar el conjunto de reglas. D-5 (DEC-098, propuesta): `intencionRival`, la intención de cada rival de la IA.
 */
export const AyudasSchema = z.strictObject({ intencionRival: pieza });

export interface Ayudas {
  readonly intencionRival: boolean;
}

export const AYUDAS_POR_DEFECTO: Ayudas = { intencionRival: true };

export const RulesetFileSchema = z.strictObject({
  version: z.literal(1),
  /** EL conmutador: id del conjunto activo. */
  activo: z.string().min(1).max(20),
  conjuntos: z.record(z.string().min(1).max(20), RulesetSchema),
  ayudas: AyudasSchema.optional(),
});

export interface RulesetFile {
  readonly version: 1;
  readonly activo: string;
  readonly conjuntos: Readonly<Record<string, Ruleset>>;
  readonly ayudas?: Ayudas;
}

/** Valida un `reglas.json`. Lanza con un mensaje legible: sin conjuntos de reglas no se puede arrancar. */
export function parseRulesets(raw: unknown): RulesetFile {
  const r = RulesetFileSchema.safeParse(raw);
  if (!r.success) {
    throw new Error(
      `reglas.json inválido: ${r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`,
    );
  }
  const conjuntos: Record<string, Ruleset> = {};
  for (const [id, c] of Object.entries(r.data.conjuntos)) conjuntos[id] = { id, ...c };
  if (!conjuntos[r.data.activo]) {
    throw new Error(`reglas.json inválido: el conjunto activo «${r.data.activo}» no existe`);
  }
  return {
    version: 1,
    activo: r.data.activo,
    conjuntos,
    ...(r.data.ayudas ? { ayudas: r.data.ayudas } : {}),
  };
}

/** Los conjuntos de reglas empaquetados (`data/reglas.json`). */
export const RULESETS: RulesetFile = parseRulesets(reglasData);

/** Variables de entorno que fuerzan el conjunto sin editar `reglas.json`: `PD_REGLAS` (Node) y `VITE_PD_REGLAS` (Vite). */
function envRuleset(): string | undefined {
  const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process
    ?.env;
  const vite = (import.meta as { env?: Record<string, string | undefined> }).env;
  return env?.["PD_REGLAS"] || vite?.["VITE_PD_REGLAS"] || undefined;
}

/**
 * Id del conjunto de reglas activo: la variable de entorno si está puesta; si no, `activo` de `reglas.json`.
 * Un id desconocido lanza: arrancar con unas reglas que no existen sería jugar a otra cosa sin avisar.
 */
export function activeRulesetId(file: RulesetFile = RULESETS): string {
  const id = envRuleset() ?? file.activo;
  if (!file.conjuntos[id]) {
    throw new Error(
      `conjunto de reglas desconocido: «${id}» (hay: ${Object.keys(file.conjuntos).join(", ")})`,
    );
  }
  return id;
}

/**
 * Ayudas activas (D-5, DEC-098): las de `reglas.json` (por defecto, todas encendidas). `PD_INTENCION=0` (Node) o
 * `VITE_PD_INTENCION=0` (Vite) apagan la intención del rival sin editar el fichero.
 */
export function ayudasActivas(file: RulesetFile = RULESETS): Ayudas {
  const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process
    ?.env;
  const vite = (import.meta as { env?: Record<string, string | undefined> }).env;
  const forzada = env?.["PD_INTENCION"] || vite?.["VITE_PD_INTENCION"] || undefined;
  const base = file.ayudas ?? AYUDAS_POR_DEFECTO;
  return forzada === undefined
    ? base
    : { ...base, intencionRival: forzada !== "0" && forzada !== "no" };
}

/** El conjunto pedido (por defecto, el activo). */
export function rulesetById(id: string = activeRulesetId(), file: RulesetFile = RULESETS): Ruleset {
  const r = file.conjuntos[id];
  if (!r) throw new Error(`conjunto de reglas desconocido: «${id}»`);
  return r;
}

/** ¿Tiene el conjunto alguna pieza activa? Sin ninguna es v1: el catálogo no se toca. */
export const isOriginalRules = (r: Ruleset | undefined): boolean =>
  !r || !(r.piezas.d1 || r.piezas.d2 || r.piezas.d3 || r.piezas.p03);

/** Etiqueta del conjunto de un catálogo para versionar guardados: «v1» si no lleva reglas. DEC-096 */
export const rulesetTag = (rules: RulesConfig): string => rules.reglas?.id ?? "v1";

/** Escala de PV: PV máximos = VIT × escala. Con D-3, la del conjunto; si no, la escala única de v1 (DEC-018). */
export function pvScaleOf(rules: RulesConfig): number {
  const r = rules.reglas;
  return r?.piezas.d3 ? r.escala.pv : rules.damageScale;
}

/** PV máximos de una unidad con esa VIT. Única conversión de VIT a PV. DEC-096 */
export const maxPvFor = (rules: RulesConfig, vit: number): number =>
  Math.round(vit * pvScaleOf(rules));

/** Partes de una ruta de ajuste: separadas por puntos; «\.» es un punto dentro de una clave. */
export function rulePathParts(ruta: string): readonly string[] {
  return ruta.split(/(?<!\\)\./).map((k) => k.replaceAll("\\.", "."));
}

/**
 * Fija números por ruta sobre una COPIA de `doc`. Devuelve la copia, o un error con la primera ruta que no lleva a
 * un número (un ajuste que no encuentra su dato es un error de datos, no algo que ignorar en silencio).
 */
export function setNumbersByPath(
  doc: unknown,
  ajustes: readonly { readonly ruta: string; readonly valor: number }[],
): { readonly ok: true; readonly doc: unknown } | { readonly ok: false; readonly ruta: string } {
  const copia: unknown = JSON.parse(JSON.stringify(doc));
  for (const { ruta, valor } of ajustes) {
    const partes = [...rulePathParts(ruta)];
    const campo = partes.pop() as string;
    let obj: unknown = copia;
    for (const k of partes) {
      obj =
        obj !== null && typeof obj === "object" ? (obj as Record<string, unknown>)[k] : undefined;
    }
    const cont = obj !== null && typeof obj === "object" ? (obj as Record<string, unknown>) : null;
    if (!cont || typeof cont[campo] !== "number") return { ok: false, ruta };
    cont[campo] = valor;
  }
  return { ok: true, doc: copia };
}

/** Función de impacto tal como queda con el conjunto de reglas (D-1 y D-3). */
export function rulesetHit(r: Ruleset, h: HitFn): HitFn {
  return {
    ...h,
    ...(r.piezas.d1 ? { luck: 0 } : {}),
    ...(r.piezas.d3 ? { base: r.formula.impactoBase, min: r.formula.impactoMin } : {}),
  };
}

/** Función de daño tal como queda con el conjunto de reglas (D-2 y D-3). */
export function rulesetDamage(r: Ruleset, d: DamageFn): DamageFn {
  return {
    ...d,
    // D-2: sin tirada. El umbral 1 es inalcanzable (las tiradas son < 1) y el roce desaparece; el crítico lo decide
    // el motor por condiciones (rules-core/critico.ts) con este multiplicador.
    ...(r.piezas.d2 ? { critAt: 1, critMult: r.critico.mult, weakAt: 0, weakMult: 1 } : {}),
    ...(r.piezas.d3 ? { min: r.formula.danoMin } : {}),
  };
}

function effectFor(r: Ruleset, e: Effect): Effect {
  return e.kind === "damage"
    ? { ...e, hit: rulesetHit(r, e.hit), damage: rulesetDamage(r, e.damage) }
    : e;
}

const derivados = new WeakMap<Catalog, Map<string, Catalog>>();

/**
 * Catálogo del conjunto de reglas `ruleset` a partir de un catálogo con los datos originales (DEC-096, ESP-013 §7.2).
 * Sin piezas activas (v1) devuelve EL MISMO objeto: mismo hash, mismas partidas. Con piezas, una copia con las
 * funciones de impacto y daño de todas las armas, hechizos y estados transformadas, las escalas del conjunto, sus
 * ajustes de catálogo y el propio conjunto en `rules.reglas`. Es idempotente: se puede volver a aplicar a un catálogo
 * ya derivado al que se le han añadido entradas con datos originales (el catálogo de rivales de La Senda).
 * Un ajuste de `catalogo` cuya ruta no lleva a un número lanza (error de datos).
 */
export function withRuleset(catalog: Catalog, ruleset: Ruleset = rulesetById()): Catalog {
  if (isOriginalRules(ruleset)) return catalog;
  let porId = derivados.get(catalog);
  if (!porId) derivados.set(catalog, (porId = new Map()));
  const clave = JSON.stringify(ruleset);
  const hecho = porId.get(clave);
  if (hecho) return hecho;
  const r = ruleset;
  const map = <T>(rec: Readonly<Record<string, T>>, f: (x: T) => T): Record<string, T> =>
    Object.fromEntries(Object.entries(rec).map(([k, v]) => [k, f(v)]));
  let out: Catalog = {
    ...catalog,
    weapons: map(catalog.weapons, (w) => ({
      ...w,
      hit: rulesetHit(r, w.hit),
      damage: rulesetDamage(r, w.damage),
    })),
    spells: map(catalog.spells, (s) => ({
      ...s,
      effect: effectFor(r, s.effect),
      failEffect: effectFor(r, s.failEffect),
    })),
    states: map(catalog.states, (s) =>
      s.tick ? { ...s, tick: { ...s.tick, effect: effectFor(r, s.tick.effect) } } : s,
    ),
    rules: {
      ...catalog.rules,
      ...(r.piezas.d3 ? { damageScale: r.escala.dano } : {}),
      reglas: r,
    },
  };
  if (r.piezas.d3 && r.catalogo.length > 0) {
    // Solo los ajustes cuya entrada existe en ESTE catálogo: el mismo conjunto se reaplica a catálogos derivados.
    const presentes = r.catalogo.filter((a) => {
      const [col, id] = rulePathParts(a.ruta);
      const rec = (out as unknown as Record<string, unknown>)[col ?? ""];
      return rec !== null && typeof rec === "object" && id !== undefined && id in rec;
    });
    const res = setNumbersByPath(
      {
        units: out.units,
        weapons: out.weapons,
        spells: out.spells,
        supports: out.supports,
        states: out.states,
      },
      presentes,
    );
    if (!res.ok) {
      throw new Error(`reglas «${r.id}»: el ajuste ${res.ruta} no lleva a un número del catálogo`);
    }
    out = {
      ...out,
      ...(res.doc as Pick<Catalog, "units" | "weapons" | "spells" | "supports" | "states">),
    };
  }
  porId.set(clave, out);
  // Reaplicar al derivado devuelve el derivado.
  let propio = derivados.get(out);
  if (!propio) derivados.set(out, (propio = new Map()));
  propio.set(clave, out);
  return out;
}

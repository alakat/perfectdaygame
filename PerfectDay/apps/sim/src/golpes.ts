// Tabla de golpes por conjunto de reglas (DEC-096, ESP-013 §5): resuelve los mismos golpes con las reglas originales
// y con otro conjunto y escribe daño y PV del objetivo, antes y después. No reimplementa nada: crea la partida con
// initMatch y pregunta a previewStrike, que resuelve con el motor. Uso:
//   pnpm --filter @perfectday/sim golpes [conjunto=v2] [--json]
// Los rivales de La Senda salen del catálogo de rivales de cada conjunto (con los ajustes de senda.json).
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  loadCatalog,
  loadTiledMap,
  parseSendaConfig,
  rulesetById,
  withRuleset,
  type Catalog,
  type GameMap,
} from "@perfectday/content";
import { initMatch, previewStrike, type Cell } from "@perfectday/rules-core";
import { rivalCatalog, type SendaCtx } from "@perfectday/senda";

const DATA = join(
  resolve(dirname(fileURLToPath(import.meta.url)), "../../.."),
  "packages/content/data",
);

interface Golpe {
  readonly titulo: string;
  readonly atacante: string;
  readonly accion: string;
  readonly objetivo: string;
  /** Distancia en casillas en línea recta (1 = adyacente). */
  readonly distancia: number;
}

/** Los cinco golpes del análisis (ANALISIS-feedback-y-dano §1) y cinco más de contraste. */
export const GOLPES: readonly Golpe[] = [
  {
    titulo: "Soldado con Espada → Soldado",
    atacante: "unit.soldier",
    accion: "weapon.blade",
    objetivo: "unit.soldier",
    distancia: 1,
  },
  {
    titulo: "Goliath con Hacha (preparada) → Soldado",
    atacante: "unit.goliath",
    accion: "weapon.axe",
    objetivo: "unit.soldier",
    distancia: 1,
  },
  {
    titulo: "Mago con Proyectil mágico → Soldado",
    atacante: "unit.mage",
    accion: "spell.magic_missile",
    objetivo: "unit.soldier",
    distancia: 2,
  },
  {
    titulo: "Soldado con Espada → Escudero rival",
    atacante: "unit.soldier",
    accion: "weapon.blade",
    objetivo: "unit.rival_escudero",
    distancia: 1,
  },
  {
    titulo: "Morralla con Garrote → Lancero",
    atacante: "unit.rival_morralla",
    accion: "weapon.rival_garrote",
    objetivo: "unit.lancer",
    distancia: 1,
  },
  {
    titulo: "Lancero con Lanza → Soldado",
    atacante: "unit.lancer",
    accion: "weapon.spear",
    objetivo: "unit.soldier",
    distancia: 2,
  },
  {
    titulo: "Arquero con Arco → Soldado",
    atacante: "unit.archer",
    accion: "weapon.bow",
    objetivo: "unit.soldier",
    distancia: 2,
  },
  {
    titulo: "Asesino con Daga envenenadora → Soldado",
    atacante: "unit.assassin",
    accion: "weapon.poisoned_knife",
    objetivo: "unit.soldier",
    distancia: 1,
  },
  {
    titulo: "Bruto con Martillo de guerra (preparado) → Soldado",
    atacante: "unit.rival_bruto",
    accion: "weapon.rival_martillo_de_guerra",
    objetivo: "unit.soldier",
    distancia: 1,
  },
  {
    titulo: "Verdugo con Espadón → Lancero",
    atacante: "unit.rival_verdugo",
    accion: "weapon.rival_espadon",
    objetivo: "unit.lancer",
    distancia: 1,
  },
];

export interface Fila {
  readonly titulo: string;
  readonly min: number;
  readonly max: number;
  readonly esperado: number;
  readonly pvObjetivo: number;
  readonly letal: number;
  readonly critico: number;
  readonly criticoPor: readonly string[];
}

function ctxDe(conjunto: string): { ctx: SendaCtx; map: GameMap; cat: Catalog } {
  const loaded = loadCatalog(JSON.parse(readFileSync(join(DATA, "catalog.json"), "utf8")));
  if (!loaded.ok) throw new Error(JSON.stringify(loaded.errors));
  const catalog = withRuleset(loaded.catalog, rulesetById(conjunto));
  const maps = readdirSync(join(DATA, "maps"))
    .filter((f) => f.endsWith(".tmj"))
    .sort()
    .map((f) => loadTiledMap(JSON.parse(readFileSync(join(DATA, "maps", f), "utf8")), catalog));
  const cfg = parseSendaConfig(
    JSON.parse(readFileSync(join(DATA, "senda.json"), "utf8")),
    catalog.rules.reglas,
  );
  if (!cfg.ok) throw new Error(cfg.errors.join("; "));
  const ctx: SendaCtx = { catalog, maps, config: cfg.config };
  const map = maps.find((m) => m.id === "map.original_10x10") ?? maps[0];
  if (!map) throw new Error("sin mapas");
  return { ctx, map, cat: rivalCatalog(ctx) };
}

/** Resuelve los golpes con el conjunto pedido: atributos base (rango 1 sin puntos sorteados) y PV completos. */
export function tablaDeGolpes(conjunto: string, golpes: readonly Golpe[] = GOLPES): Fila[] {
  const { map, cat } = ctxDe(conjunto);
  return golpes.map((g) => {
    const a = cat.units[g.atacante];
    const o = cat.units[g.objetivo];
    if (!a || !o) throw new Error(`unidad inexistente en ${g.titulo}`);
    const posA: Cell = [4, 5];
    const posB: Cell = [4, 5 - g.distancia];
    const { state } = initMatch(
      cat,
      map,
      [
        { side: "A", units: [{ unitId: a.id, rank: 1, pos: posA, attrs: a.baseAttrs }] },
        { side: "B", units: [{ unitId: o.id, rank: 1, pos: posB, attrs: o.baseAttrs }] },
      ],
      1,
    );
    const p = previewStrike(state, cat, { attackerId: "A1", actionId: g.accion, targetId: "B1" });
    if (!p.ok || !p.objetivo) throw new Error(`${g.titulo}: ${p.ok ? "sin objetivo" : p.message}`);
    const t = p.objetivo;
    return {
      titulo: g.titulo,
      min: t.min,
      max: t.max,
      esperado: Math.round(t.tipico.esperado * 10) / 10,
      pvObjetivo: t.maxPv,
      letal: t.letal.probabilidad,
      critico: t.critico,
      criticoPor: t.criticoPor,
    };
  });
}

const pct = (x: number) => `${Math.round(x * 100)} %`;
const dano = (f: Fila) =>
  f.min === f.max ? String(f.min) : `${f.min}–${f.max} (media ${f.esperado})`;

function principal(): void {
  const args = process.argv.slice(2);
  const conjunto = args.find((a) => !a.startsWith("--")) ?? "v2";
  const antes = tablaDeGolpes("v1");
  const despues = tablaDeGolpes(conjunto);
  if (args.includes("--json")) {
    console.log(JSON.stringify({ v1: antes, [conjunto]: despues }, null, 2));
    return;
  }
  console.log(
    `| Golpe | v1: daño | v1: PV objetivo | v1: mata de un golpe | ${conjunto}: daño | ${conjunto}: PV objetivo | ${conjunto}: mata de un golpe | ${conjunto}: crítico |`,
  );
  console.log("|---|---|---|---|---|---|---|---|");
  antes.forEach((a, i) => {
    const d = despues[i];
    if (!d) return;
    console.log(
      `| ${a.titulo} | ${dano(a)} | ${a.pvObjetivo} | ${pct(a.letal)} | ${dano(d)} | ${d.pvObjetivo} | ${pct(d.letal)} | ${d.criticoPor.length > 0 ? d.criticoPor.join(", ") : "no"} |`,
    );
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) principal();

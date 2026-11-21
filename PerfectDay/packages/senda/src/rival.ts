/**
 * Rivales de la senda por plantilla (ESP-012 §4.4, reglas 9, 15, 16 y 18; DEC-068): sorteo de la plantilla por
 * tipo, acto y luz, jefes por familia y rival tipo. En R1 cada plantilla es la expresión mínima de un rival de v1
 * (`v1_*`) y el relleno conserva el sorteo de v1 por presupuesto con unitCost y validateArmy de packages/protocol;
 * N2-04 lo rehace. DEC-058.
 */
import type { Luz, PlantillaDef, SendaConfig } from "@perfectday/content";
import { armyCost, unitCost, validateArmy, type ArmyRules } from "@perfectday/protocol";
import { createRng, rollRankAttrs } from "@perfectday/rules-core";
import { rivalCatalog } from "./catalog";
import { deadlineReinforcements, effectiveConfig, lightAt } from "./clock";
import { deploySlots } from "./core";
import { pickWeightedIndex, rngFor, subSeed } from "./rng";
import type {
  AsaltoPendiente,
  AvisoRival,
  Parada,
  RivalPendiente,
  RunState,
  SendaCtx,
  UnidadRival,
} from "./types";
import type { Attrs, Unit } from "@perfectday/content";

type UnitPick = { readonly unitId: string; readonly rank: number };

/**
 * Candidatos del relleno de v1 (los ejércitos que se sortean para quedarse con el más caro). En v1 era
 * `rivales.candidatos`, que v2 elimina; N2-04 sustituye este sorteo por el de las plantillas.
 */
const CANDIDATOS_V1 = 3;

/** Tipo de plantilla de una parada de combate: el jefe del último acto es la "jefeFinal". */
export function templateType(config: SendaConfig, parada: Parada): PlantillaDef["tipo"] {
  if (parada.tipo === "jefe") return parada.acto === config.actos.length ? "jefeFinal" : "jefe";
  return parada.tipo === "elite" ? "elite" : "batalla";
}

/** Plantillas válidas para (tipo, acto, luz) que se sortean (peso mayor que 0), en el orden de los datos. */
export function validTemplates(
  config: SendaConfig,
  tipo: PlantillaDef["tipo"],
  acto: number,
  luz: Luz,
): PlantillaDef[] {
  return config.rivales.plantillas.filter(
    (t) => t.tipo === tipo && t.peso > 0 && t.actos.includes(acto) && t.luces.includes(luz),
  );
}

/**
 * Familia del jefe del acto `acto` (regla cerrada 26): la lista de familias distintas, en orden de primera
 * aparición, barajada con la subsemilla «jefes» (Fisher-Yates, como `jefeElite` de v1). No se guarda en RunState.
 */
export function bossFamily(ctx: SendaCtx, run: RunState, acto: number): string | undefined {
  const config = effectiveConfig(ctx, run.ascension);
  const familias: string[] = [];
  for (const t of config.rivales.plantillas) {
    if (t.tipo === "jefe" && t.familia !== undefined && !familias.includes(t.familia)) {
      familias.push(t.familia);
    }
  }
  const rand = rngFor(run.seed, "jefes");
  for (let i = familias.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [familias[i], familias[j]] = [familias[j] as string, familias[i] as string];
  }
  return familias.length > 0 ? familias[(acto - 1) % familias.length] : undefined;
}

/** Plantilla del rival de una parada de combate (ESP-012 §4.4, regla 9; subsemilla «plantilla»). */
export function templateFor(ctx: SendaCtx, run: RunState, parada: Parada, luz: Luz): PlantillaDef {
  const config = effectiveConfig(ctx, run.ascension);
  const tipo = templateType(config, parada);
  let cands = validTemplates(config, tipo, parada.acto, luz);
  if (tipo === "jefe") {
    const familia = bossFamily(ctx, run, parada.acto);
    cands = cands.filter((t) => t.familia === familia);
  }
  // parseSendaConfig garantiza candidatas; si faltaran, cualquiera del tipo antes que lanzar.
  if (cands.length === 0) cands = config.rivales.plantillas.filter((t) => t.tipo === tipo);
  if (cands.length === 0) cands = [...config.rivales.plantillas];
  const idx = pickWeightedIndex(
    cands.map((t) => t.peso),
    rngFor(run.seed, "plantilla", parada.id),
  );
  return cands[Math.max(0, idx)] as PlantillaDef;
}

/** Número global de la parada: (acto − 1) × (etapas + 1) + etapa. */
export function globalStop(ctx: SendaCtx, run: RunState, parada: Parada): number {
  const actos = effectiveConfig(ctx, run.ascension).actos;
  let n = 0;
  for (let a = 1; a < parada.acto; a++) n += (actos[a - 1]?.etapas ?? 0) + 1;
  return n + parada.etapa;
}

/** Relleno de v1 de un asalto: el más caro de CANDIDATOS_V1 ejércitos válidos por presupuesto. */
function fillV1(
  ctx: SendaCtx,
  run: RunState,
  parada: Parada,
  asalto: number,
  nucleo: readonly UnitPick[],
  cantera: readonly string[],
  presupuesto: number,
  tope: number,
  minUnits: number,
  maxUnits: number,
): UnitPick[] {
  const config = effectiveConfig(ctx, run.ascension);
  const catalog = rivalCatalog(ctx);
  const nucleoCost = armyCost(catalog, { units: [...nucleo] });
  const rules: ArmyRules = {
    budget: Math.max(presupuesto, nucleoCost),
    minUnits: 1,
    maxUnits,
    maxPerClass: config.rivales.maxPorClase,
    heroRankFrom: config.compania.rangoHeroe,
    maxHeroes: 1,
  };
  const pool = [...cantera].sort();
  let best: UnitPick[] | null = null;
  let bestCost = -1;
  if (pool.length > 0) {
    const pesos = pool.map(() => 1);
    for (let c = 0; c < CANDIDATOS_V1; c++) {
      const rand =
        asalto === 1
          ? rngFor(run.seed, "rival", parada.id, c)
          : rngFor(run.seed, "rival", parada.id, c, asalto);
      const units: UnitPick[] = [...nucleo];
      let fails = 0;
      while (units.length < maxUnits && fails < 40) {
        const idx = pickWeightedIndex(pesos, rand);
        const cand = { unitId: pool[idx] ?? "", rank: 1 + Math.floor(rand() * tope) };
        if (validateArmy(catalog, { units: [...units, cand] }, rules).ok) units.push(cand);
        else fails++;
      }
      if (units.length < minUnits) continue;
      const cost = armyCost(catalog, { units });
      if (cost > bestCost) {
        best = units;
        bestCost = cost;
      }
    }
  }
  if (best) return best;
  const cheapest = (pool.length > 0 ? pool : [config.reloj.recargo.unidad]).sort(
    (a, b) => (unitCost(catalog, a, 1) ?? 0) - (unitCost(catalog, b, 1) ?? 0) || a.localeCompare(b),
  );
  const out: UnitPick[] = [...nucleo];
  for (let k = 0; out.length < minUnits; k++) {
    out.push({ unitId: cheapest[k % cheapest.length] ?? "", rank: 1 });
  }
  return out;
}

/**
 * Rival de una parada de combate con el reloj de llegada (ESP-012 §4.4, regla 9): función pura de la semilla, la
 * parada, el día y la luz de llegada. Los refuerzos del plazo (regla cerrada 4) van en el primer asalto y no cuentan
 * para unidadesMax. `avisos` lleva aquí solo lo que no depende de la compañía (ver `rivalWarnings`).
 */
export function generateRival(
  ctx: SendaCtx,
  run: RunState,
  parada: Parada,
  relojLlegada: number,
): RivalPendiente {
  const config = effectiveConfig(ctx, run.ascension);
  const rv = config.rivales;
  const luz = lightAt(config, relojLlegada);
  const plantilla = templateFor(ctx, run, parada, luz);
  const tipo = templateType(config, parada);
  const acto = config.actos[parada.acto - 1];
  const maxRank = Math.max(...ctx.catalog.ranks.map((r) => r.rank));
  // Como en v1: solo los jefes de acto suben de rango; el del jefe final llega con N2-07 (regla 18, punto b).
  const extraRango = tipo === "jefe" ? rv.jefes.rangoExtra : 0;
  const tope = Math.max(1, Math.min((acto?.rangoMaxRival ?? 1) + extraRango, maxRank));
  const n = globalStop(ctx, run, parada);
  const presupuesto = Math.round(
    (rv.presupuestoBase + rv.presupuestoPorParada * (n - 1)) * plantilla.mult,
  );
  const minUnits = rv.unidadesMin[parada.acto - 1] ?? 1;
  const maxUnits = rv.unidadesMax[parada.acto - 1] ?? minUnits;
  const jugados = plantilla.asaltos.filter((x) => x.extra !== true);
  const asaltos: AsaltoPendiente[] = jugados.map((x, i) => {
    const nucleo = x.nucleo.map((u) => ({ unitId: u.unitId, rank: u.rank === 0 ? tope : u.rank }));
    const units = fillV1(
      ctx,
      run,
      parada,
      i + 1,
      nucleo,
      x.cantera,
      Math.round(presupuesto * x.fraccion),
      tope,
      i === 0 ? minUnits : 1,
      maxUnits,
    );
    return {
      nombre: x.nombre,
      despliegue: x.despliegue,
      units: units.map((u): UnidadRival => ({ ...u, sentencia: false })),
    };
  });
  const refuerzosPlazo = deadlineReinforcements(ctx, run, relojLlegada);
  const primero = asaltos[0];
  if (primero && refuerzosPlazo > 0) {
    const refuerzo: UnidadRival = {
      unitId: config.reloj.recargo.unidad,
      rank: 1,
      sentencia: false,
    };
    asaltos[0] = {
      ...primero,
      units: [...primero.units, ...Array.from({ length: refuerzosPlazo }, () => refuerzo)],
    };
  }
  const rival: RivalPendiente = {
    name: plantilla.name,
    profileId: plantilla.profileId,
    plantillaId: plantilla.id,
    presupuesto,
    refuerzosPlazo,
    asaltos,
    avisos: [],
  };
  return { ...rival, avisos: rivalWarnings(ctx, run, rival, tipo, false) };
}

/**
 * Avisos del rival (ESP-012 §4.4, regla 15), sin repetidos y en orden: sentencia, fueraDeZona, refuerzos (plazo o
 * modificador que añade unidades) y superioridad (algún asalto con más unidades que deploySlots).
 */
export function rivalWarnings(
  ctx: SendaCtx,
  run: RunState,
  rival: Pick<RivalPendiente, "asaltos" | "refuerzosPlazo">,
  tipo: PlantillaDef["tipo"],
  refuerzoModificador: boolean,
): AvisoRival[] {
  const out: AvisoRival[] = [];
  if (rival.asaltos.some((a) => a.units.some((u) => u.sentencia))) out.push("sentencia");
  if (rival.asaltos.some((a) => a.despliegue !== "zona")) out.push("fueraDeZona");
  if (rival.refuerzosPlazo > 0 || refuerzoModificador) out.push("refuerzos");
  const plazas = deploySlots(ctx, run, tipo);
  if (rival.asaltos.some((a) => a.units.length > plazas)) out.push("superioridad");
  return out;
}

/** Rival tipo (ESP-012 §4.4, regla 16): la unidad `rivales.rivalTipo` a rango 1, con semilla fija. */
export interface RivalTipo {
  readonly unitId: string;
  readonly rank: number;
  readonly unit: Unit;
  readonly attrs: Attrs;
  readonly pvMax: number;
}

const rivalesTipo = new WeakMap<SendaCtx, RivalTipo>();

/**
 * El rival tipo: siempre la misma unidad a rango 1 (decisión de Miki, P-19). Función pura de la configuración: no
 * depende de la senda, de la parada, de la luz ni del rango de la unidad propia. Memorizada por `ctx`.
 */
export function typicalRival(ctx: SendaCtx): RivalTipo {
  const hecho = rivalesTipo.get(ctx);
  if (hecho) return hecho;
  const catalog = rivalCatalog(ctx);
  const unitId = ctx.config.rivales.rivalTipo;
  const unit = catalog.units[unitId];
  if (!unit) throw new Error(`typicalRival: unidad inexistente ${unitId}`);
  const attrs = rollRankAttrs(
    catalog,
    unitId,
    1,
    createRng(subSeed(0, "rival-tipo", unitId, 1)),
  ).attrs;
  const out: RivalTipo = {
    unitId,
    rank: 1,
    unit,
    attrs,
    pvMax: Math.round(attrs.VIT * catalog.rules.damageScale),
  };
  rivalesTipo.set(ctx, out);
  return out;
}

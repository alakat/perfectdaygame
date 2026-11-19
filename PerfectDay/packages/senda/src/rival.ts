/**
 * Rivales de la senda por presupuesto (ESP-008 §5.3, ESP-009 §4.6): generador propio que reutiliza unitCost y
 * validateArmy de packages/protocol (randomArmy sortea rangos de 1 a 4 fijos y no sirve). DEC-058.
 */
import { armyCost, unitCost, validateArmy, type ArmyRules } from "@perfectday/protocol";
import { unitAffinity } from "./attrs";
import { deadlineSurcharge, effectiveConfig, lightAt } from "./clock";
import { pick, pickWeightedIndex, rngFor } from "./rng";
import type { Parada, RivalPendiente, RunState, SendaCtx } from "./types";

type UnitPick = { readonly unitId: string; readonly rank: number };

/** Élite que hace de jefe en cada acto no final (sorteo sin repetir con la subsemilla «jefes»). */
function jefeElite(ctx: SendaCtx, run: RunState, acto: number) {
  const elites = [...effectiveConfig(ctx, run.ascension).rivales.elites];
  const rand = rngFor(run.seed, "jefes");
  for (let i = elites.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [elites[i], elites[j]] = [
      elites[j] as (typeof elites)[number],
      elites[i] as (typeof elites)[number],
    ];
  }
  return elites.length > 0 ? elites[(acto - 1) % elites.length] : undefined;
}

/** Número global de la parada: (acto − 1) × (etapas + 1) + etapa. */
export function globalStop(ctx: SendaCtx, run: RunState, parada: Parada): number {
  const actos = effectiveConfig(ctx, run.ascension).actos;
  let n = 0;
  for (let a = 1; a < parada.acto; a++) n += (actos[a - 1]?.etapas ?? 0) + 1;
  return n + parada.etapa;
}

/** Rival de una parada de combate, con el reloj de llegada (recargo del plazo). */
export function generateRival(
  ctx: SendaCtx,
  run: RunState,
  parada: Parada,
  relojLlegada: number,
): RivalPendiente {
  const config = effectiveConfig(ctx, run.ascension);
  const rv = config.rivales;
  const acto = config.actos[parada.acto - 1];
  const tope0 = acto?.rangoMaxRival ?? 1;
  const allUnits = Object.keys(ctx.catalog.units).sort();
  const finalJefe = parada.tipo === "jefe" && parada.acto === config.actos.length;

  let cantera = allUnits;
  let tope = tope0;
  let name = rv.nombreBatalla;
  let profileId = rv.perfilBatalla;
  let mult = 1;
  let nucleo: readonly UnitPick[] = [];
  if (parada.tipo === "elite") {
    const e =
      rv.elites.length > 0 ? pick(rv.elites, rngFor(run.seed, "elite", parada.id)) : undefined;
    if (e) ({ units: cantera, name, profileId } = { ...e, units: [...e.units].sort() });
    mult = rv.multElite;
  } else if (parada.tipo === "jefe" && finalJefe) {
    name = rv.jefeFinal.name;
    profileId = rv.jefeFinal.profileId;
    mult = rv.jefeFinal.mult;
    nucleo = rv.jefeFinal.units;
  } else if (parada.tipo === "jefe") {
    const e = jefeElite(ctx, run, parada.acto);
    if (e) ({ units: cantera, name, profileId } = { ...e, units: [...e.units].sort() });
    tope = tope0 + rv.jefes.rangoExtra;
    mult = rv.multElite * rv.jefes.mult;
  }
  const maxRank = Math.max(...ctx.catalog.ranks.map((r) => r.rank));
  tope = Math.max(1, Math.min(tope, maxRank));

  const n = globalStop(ctx, run, parada);
  const recargoPlazo = deadlineSurcharge(ctx, run, relojLlegada);
  const presupuesto = Math.round(
    (rv.presupuestoBase + rv.presupuestoPorParada * (n - 1)) * mult * (1 + recargoPlazo),
  );
  const nucleoCost = armyCost(ctx.catalog, { units: [...nucleo] });
  const rules: ArmyRules = {
    budget: Math.max(presupuesto, nucleoCost),
    minUnits: 1,
    maxUnits: rv.reglas.maxUnits,
    maxPerClass: rv.reglas.maxPerClass,
    heroRankFrom: config.compania.rangoHeroe,
    maxHeroes: 1,
  };

  // Peso nocturno (ESP-008 §5.3): de noche las unidades nocturnas de la cantera pesan luz.pesoNocturnoRival.
  const noche = lightAt(config, relojLlegada) === "noche";
  const pesos = cantera.map((id) =>
    noche && unitAffinity(ctx, id).afinidad === "nocturna" ? config.luz.pesoNocturnoRival : 1,
  );
  let best: UnitPick[] | null = null;
  let bestCost = -1;
  for (let c = 0; c < rv.candidatos; c++) {
    const rand = rngFor(run.seed, "rival", parada.id, c);
    const units: UnitPick[] = [...nucleo];
    let fails = 0;
    while (units.length < rv.reglas.maxUnits && fails < 40) {
      const idx = pickWeightedIndex(pesos, rand);
      const cand = { unitId: cantera[idx] ?? "", rank: 1 + Math.floor(rand() * tope) };
      if (validateArmy(ctx.catalog, { units: [...units, cand] }, rules).ok) units.push(cand);
      else fails++;
    }
    if (units.length < rv.reglas.minUnits) continue;
    const cost = armyCost(ctx.catalog, { units });
    if (cost > bestCost) {
      best = units;
      bestCost = cost;
    }
  }
  if (!best) {
    const cheapest = [...cantera].sort(
      (a, b) =>
        (unitCost(ctx.catalog, a, 1) ?? 0) - (unitCost(ctx.catalog, b, 1) ?? 0) ||
        a.localeCompare(b),
    );
    best = [...nucleo];
    for (let k = 0; best.length < rv.reglas.minUnits; k++) {
      best.push({ unitId: cheapest[k % cheapest.length] ?? "", rank: 1 });
    }
  }
  return { name, profileId, presupuesto, recargoPlazo, units: best };
}

/**
 * Rivales de la senda por plantilla (ESP-012 §4.4, reglas 9, 15, 16 y 18; DEC-068, DEC-072): sorteo de la
 * plantilla por tipo, acto y luz, jefes por familia, presupuesto con escalado por día, núcleo, relleno de la cantera,
 * unidades extra, asalto extra y guardia del jefe final, refuerzos del plazo y rival tipo. Subsemillas (DEC-058):
 * "plantilla", "jefes", "relleno" (por asalto), "extra" y "sentencia".
 */
import type { AsaltoDef, Catalog, Luz, PlantillaDef, SendaConfig } from "@perfectday/content";
import { maxPvFor } from "@perfectday/content";
import { armyCost, unitCost } from "@perfectday/protocol";
import { createRng, PM_PER_AM, rollRankAttrs } from "@perfectday/rules-core";
import { rivalCatalog } from "./catalog";
import { clockParts, deadlineReinforcements, effectiveConfig, lightAt } from "./clock";
import { deploySlots } from "./core";
import { pick, pickWeightedIndex, rngFor, subSeed } from "./rng";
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

/**
 * Número global de la parada: las etapas (con el jefe) de los actos anteriores más la suya. Se cuenta sobre el mapa
 * de la propia senda (`run.paradas`), no sobre la configuración: una senda guardada conserva su estructura (ola 7).
 */
export function globalStop(_ctx: SendaCtx, run: RunState, parada: Parada): number {
  const etapasDe = new Map<number, number>();
  for (const p of Object.values(run.paradas))
    etapasDe.set(p.acto, Math.max(etapasDe.get(p.acto) ?? 0, p.etapa));
  let n = 0;
  for (let a = 1; a < parada.acto; a++) n += etapasDe.get(a) ?? 0;
  return n + parada.etapa;
}

/** Rangos de una parada (ESP-012 §4.4, regla 18, punto b): tope, suelo y tope sin héroe. */
export function stopRanks(
  ctx: SendaCtx,
  config: SendaConfig,
  tipo: PlantillaDef["tipo"],
  acto: number,
): { readonly tope: number; readonly suelo: number; readonly sinHeroe: number } {
  const rv = config.rivales;
  const maxRank = Math.max(...ctx.catalog.ranks.map((r) => r.rank));
  const extra = tipo === "jefe" || tipo === "jefeFinal" ? rv.jefes.rangoExtra : 0;
  const tope = Math.max(1, Math.min((config.actos[acto - 1]?.rangoMaxRival ?? 1) + extra, maxRank));
  const suelo = Math.max(1, Math.min(rv.rangoMin[acto - 1] ?? 1, tope));
  // Un ejército rival lleva un héroe como mucho: solo un `rank` escrito en un núcleo llega a rangoHeroe.
  const sinHeroe = Math.max(1, Math.min(tope, config.compania.rangoHeroe - 1));
  return { tope, suelo: Math.min(suelo, sinHeroe), sinHeroe };
}

/** Presupuesto de la parada: (base + por parada) × mult de la plantilla × escalado por día (ESP-010 §4.6). */
export function stopBudget(
  ctx: SendaCtx,
  run: RunState,
  config: SendaConfig,
  parada: Parada,
  plantilla: PlantillaDef,
  relojLlegada: number,
): number {
  const rv = config.rivales;
  // DEC-125 (ola 7): con `escalado`, curva por acto (base + porActo + porEtapa × (etapa − 1)); sin él, la de
  // DEC-072 por parada global.
  const base = rv.escalado
    ? rv.presupuestoBase +
      (rv.escalado.porActo[parada.acto - 1] ?? rv.escalado.porActo.at(-1) ?? 0) +
      rv.escalado.porEtapa * (parada.etapa - 1)
    : rv.presupuestoBase + rv.presupuestoPorParada * (globalStop(ctx, run, parada) - 1);
  // DEC-072: + escaladoPorDia por cada alba pasada desde el día 2.
  const albas = Math.max(0, clockParts(config, relojLlegada).dia - 1);
  return Math.round(base * plantilla.mult * (1 + rv.escaladoPorDia * albas));
}

/**
 * Relleno de un asalto (ESP-012 §4.4, regla 9): de la cantera, mientras quede presupuesto y sin pasar de `maxUnits`;
 * `maxPorClase` (contando el núcleo) solo frena el relleno. Cada unidad, uniforme entre las que caben al rango
 * mínimo, a rango `suelo + floor(rand × (sinHeroe − suelo + 1))`, bajado lo justo para caber.
 */
function fill(
  catalog: Catalog,
  nucleo: readonly UnitPick[],
  cantera: readonly string[],
  presupuesto: number,
  maxUnits: number,
  maxPorClase: number,
  ranks: { readonly suelo: number; readonly sinHeroe: number },
  rand: () => number,
): UnitPick[] {
  const units: UnitPick[] = [...nucleo];
  const pool = [...new Set(cantera)].filter((id) => catalog.units[id]).sort();
  let resto = presupuesto - armyCost(catalog, { units: [...nucleo] });
  const porClase = new Map<string, number>();
  for (const u of units) {
    const c = catalog.units[u.unitId]?.classId ?? "";
    porClase.set(c, (porClase.get(c) ?? 0) + 1);
  }
  const coste = (id: string, rank: number) => unitCost(catalog, id, rank) ?? Infinity;
  while (units.length < maxUnits) {
    const caben = pool.filter(
      (id) =>
        coste(id, ranks.suelo) <= resto &&
        (porClase.get(catalog.units[id]?.classId ?? "") ?? 0) < maxPorClase,
    );
    if (caben.length === 0) break;
    const id = caben[Math.floor(rand() * caben.length) % caben.length] as string;
    let rank = ranks.suelo + Math.floor(rand() * (ranks.sinHeroe - ranks.suelo + 1));
    while (rank > ranks.suelo && coste(id, rank) > resto) rank--;
    units.push({ unitId: id, rank });
    resto -= coste(id, rank);
    const c = catalog.units[id]?.classId ?? "";
    porClase.set(c, (porClase.get(c) ?? 0) + 1);
  }
  return units;
}

/** Asaltos que se juegan: los que no son `extra` y los `asaltosExtra` primeros extra (regla 18, punto d). */
export function playedAssaults(config: SendaConfig, plantilla: PlantillaDef): AsaltoDef[] {
  let extras = plantilla.tipo === "jefeFinal" ? config.rivales.jefeFinal.asaltosExtra : 0;
  return plantilla.asaltos.filter((x) => x.extra !== true || extras-- > 0);
}

/**
 * «Sentencia» (ESP-012 §4.4, regla 11; ESP-010 §4.3): en el jefe final siempre, hasta `maxJefeFinal` portadores en
 * total; en élites y jefes de acto desde `actoMinElite` con `probElite`; en batallas desde `actoMinBatalla` y solo en
 * `plantillasBatalla`, con `probBatalla`; en esos dos casos, hasta `maxPorBatalla`. Solo unidades de núcleo o relleno
 * cuyo arquetipo tenga AM para lanzarla. Subsemilla «sentencia». Marca las unidades en `asaltos` (in situ).
 */
function sentence(
  ctx: SendaCtx,
  run: RunState,
  config: SendaConfig,
  catalog: Catalog,
  parada: Parada,
  plantilla: PlantillaDef,
  tipo: PlantillaDef["tipo"],
  asaltos: AsaltoPendiente[],
): void {
  const st = config.rivales.sentencia;
  const spell = catalog.spells[st.spellId];
  if (!spell) return;
  const rand = rngFor(run.seed, "sentencia", parada.id);
  let max = 0;
  if (tipo === "jefeFinal") max = st.maxJefeFinal;
  else if ((tipo === "elite" || tipo === "jefe") && parada.acto >= st.actoMinElite) {
    if (rand() < st.probElite) max = st.maxPorBatalla;
  } else if (
    tipo === "batalla" &&
    parada.acto >= st.actoMinBatalla &&
    st.plantillasBatalla.includes(plantilla.id)
  ) {
    if (rand() < st.probBatalla) max = st.maxPorBatalla;
  }
  if (max <= 0) return;
  const puede = (id: string) =>
    Math.round((catalog.units[id]?.baseAttrs.AM ?? 0) * PM_PER_AM) >= spell.pmCost;
  const cands: [number, number][] = [];
  asaltos.forEach((a, i) =>
    a.units.forEach((u, k) => {
      if (puede(u.unitId)) cands.push([i, k]);
    }),
  );
  for (let n = 0; n < max && cands.length > 0; n++) {
    const [i, k] = cands.splice(Math.floor(rand() * cands.length) % cands.length, 1)[0] as [
      number,
      number,
    ];
    const a = asaltos[i];
    if (!a) continue;
    asaltos[i] = {
      ...a,
      units: a.units.map((u, j) => (j === k ? { ...u, sentencia: true } : u)),
    };
  }
}

/** Definición del asalto `asalto` (desde 1) de una plantilla, entre los que se juegan (ESP-012 §4.4, regla 18 d). */
export function assaultDef(
  config: SendaConfig,
  plantillaId: string,
  asalto: number,
): AsaltoDef | undefined {
  const t = config.rivales.plantillas.find((x) => x.id === plantillaId);
  return t ? playedAssaults(config, t)[asalto - 1] : undefined;
}

/**
 * Rival de una parada de combate con el reloj de llegada (ESP-012 §4.4, reglas 9 y 18): función pura de la semilla,
 * la parada, el día y la luz de llegada (y de la ascensión). Sortea la plantilla, reparte el presupuesto por
 * `fraccion`, pone el núcleo (rangos con suelo, tope sin héroe y guardia), rellena de la cantera y garantiza el
 * mínimo del primer asalto con la unidad del recargo. Las unidades extra y los refuerzos del plazo (regla cerrada
 * 4) van en el primer asalto y no gastan presupuesto ni cuentan para unidadesMax. `avisos` lleva aquí solo lo que
 * no depende de la compañía (ver `rivalWarnings`).
 */
export function generateRival(
  ctx: SendaCtx,
  run: RunState,
  parada: Parada,
  relojLlegada: number,
): RivalPendiente {
  const config = effectiveConfig(ctx, run.ascension);
  const rv = config.rivales;
  const catalog = rivalCatalog(ctx);
  const luz = lightAt(config, relojLlegada);
  const plantilla = templateFor(ctx, run, parada, luz);
  const tipo = templateType(config, parada);
  const i = parada.acto - 1;
  const ranks = stopRanks(ctx, config, tipo, parada.acto);
  const presupuesto = stopBudget(ctx, run, config, parada, plantilla, relojLlegada);
  const minUnits = rv.unidadesMin[i] ?? 1;
  const maxUnits = rv.unidadesMax[i] ?? minUnits;
  const heroe = config.compania.rangoHeroe;
  const guardiaExtra = tipo === "jefeFinal" ? rv.jefeFinal.rangoGuardiaExtra : 0;
  const recargo = config.reloj.recargo.unidad;
  const jugados = playedAssaults(config, plantilla);
  const asaltos: AsaltoPendiente[] = jugados.map((x, j) => {
    const nucleo = x.nucleo.map((u): UnitPick => {
      let rank = u.rank === 0 ? ranks.sinHeroe : Math.max(u.rank, ranks.suelo);
      // Guardia del jefe final (regla 18, punto e): sube sin llegar nunca a héroe.
      if (u.guardia === true && guardiaExtra > 0) {
        rank = Math.max(rank, Math.min(rank + guardiaExtra, heroe - 1));
      }
      return { unitId: u.unitId, rank };
    });
    const units = fill(
      catalog,
      nucleo,
      x.cantera,
      Math.round(presupuesto * x.fraccion),
      maxUnits,
      rv.maxPorClase,
      ranks,
      rngFor(run.seed, "relleno", parada.id, j + 1),
    );
    // Mínimo del primer asalto (y al menos una unidad en los demás) con la unidad del recargo.
    const minimo = j === 0 ? minUnits : 1;
    while (units.length < minimo) units.push({ unitId: recargo, rank: 1 });
    return {
      nombre: x.nombre,
      despliegue: x.despliegue,
      units: units.map((u): UnidadRival => ({ ...u, sentencia: false })),
    };
  });
  sentence(ctx, run, config, catalog, parada, plantilla, tipo, asaltos);
  const primero = asaltos[0];
  const def = jugados[0];
  if (primero && def) {
    // Unidades extra (regla 18, punto c): de la cantera del primer asalto, a rango suelo.
    const t = tipo === "jefeFinal" ? "jefe" : tipo;
    const nExtra = rv.unidadesExtra[t][i] ?? 0;
    const pool = [...new Set(def.cantera)].filter((id) => catalog.units[id]).sort();
    const randExtra = rngFor(run.seed, "extra", parada.id);
    const extra: UnidadRival[] = Array.from({ length: nExtra }, () => ({
      unitId: pool.length > 0 ? pick(pool, randExtra) : recargo,
      rank: ranks.suelo,
      sentencia: false,
    }));
    asaltos[0] = { ...primero, units: [...primero.units, ...extra] };
  }
  const refuerzosPlazo = deadlineReinforcements(ctx, run, relojLlegada);
  const conExtra = asaltos[0];
  if (conExtra && refuerzosPlazo > 0) {
    const refuerzo: UnidadRival = { unitId: recargo, rank: 1, sentencia: false };
    asaltos[0] = {
      ...conExtra,
      units: [...conExtra.units, ...Array.from({ length: refuerzosPlazo }, () => refuerzo)],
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
    pvMax: maxPvFor(catalog.rules, attrs.VIT), // DEC-096
  };
  rivalesTipo.set(ctx, out);
  return out;
}

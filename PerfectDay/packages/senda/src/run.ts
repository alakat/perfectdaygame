/**
 * Máquina de estados de La Senda (ESP-009 §3.4): crear la senda, acciones legales y aplicar acciones.
 * Errores como valores; `legalActions` y `applyAction` coinciden (ESP-009 §3.3, regla 3). DEC-054, DEC-058; v2:
 * tramos (DEC-065), experiencia (DEC-066), plazas (DEC-069), modo de muerte permanente (DEC-080) y previsualización
 * del ascenso para la interfaz (DEC-079).
 */
import {
  checkUnitBalance,
  maxPvFor,
  stableHash,
  type Attr,
  type Attrs,
  type Efecto,
  type TipoDescanso,
} from "@perfectday/content";
import { isProfileId } from "@perfectday/ai";
import { unitCost, validateDeployment } from "@perfectday/protocol";
import { createRng, rollRankAttrs } from "@perfectday/rules-core";
import { unitAttrs, unitMaxPv } from "./attrs";
import { companyCatalog, rivalCatalog, validateOnce } from "./catalog";
import { effectiveConfig, marchStretches, relicEffects, slotAt } from "./clock";
import {
  addExperiencia,
  addProvisiones,
  advanceClock,
  ascensionChoices,
  ascensionRank,
  byKey,
  clampAll,
  eligibleStops,
  healFraction,
  keyNum,
  toAscensionOrMap,
  unitOf,
  updateUnit,
} from "./core";
import { applyEffects, giveAffliction, recruit, targetsFor, teachingsBlock } from "./effects";
import { buildStops } from "./map";
import { availability, buy, buySlot, marketActions, refreshMarket, slotOption } from "./market";
import { typicalRival, type RivalTipo } from "./rival";
import { pick, rngFor, subSeed } from "./rng";
import { RULES_TAG_V1, runRulesTag } from "./score"; // DEC-096
import { countHeal } from "./curaciones"; // DEC-124
import {
  arrivalAt,
  autoCells,
  enterStop,
  originOf,
  removeAfflictionsAtCamp,
  restOption,
  tryBadEncounter,
  type EnCurso,
} from "./stops";
import {
  fail,
  type Llegada,
  type OpcionDescanso,
  type OpcionPendiente,
  type RunAction,
  type RunEvent,
  type RunResult,
  type RunState,
  type RunUnit,
  type SendaCtx,
} from "./types";

const MAX_SEED = 4_294_967_295;
const DESCANSOS: readonly TipoDescanso[] = ["alto", "acamparAlba", "acamparOcaso"];

const finish = (run: RunState, eventos: RunEvent[]): RunResult => ({
  ok: true,
  run: { ...run, cronica: [...run.cronica, ...eventos] },
  eventos,
});

/** ¿Es `dia` una fecha real AAAA-MM-DD? Sin reloj del sistema. */
function validDay(dia: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dia);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const bis = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const dias = [31, bis ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mo - 1];
  return dias !== undefined && d >= 1 && d <= dias;
}

/** Ids de la configuración que deben existir en el catálogo (CONFIG_INVALIDA). */
function catalogErrors(ctx: SendaCtx): string[] {
  const c = ctx.config;
  const cat = ctx.catalog;
  const out: string[] = [];
  const unit = (id: string, where: string) => {
    if (id !== "azar" && !cat.units[id]) out.push(`${where}: unidad inexistente ${id}`);
  };
  const profile = (id: string, where: string) => {
    if (!isProfileId(id)) out.push(`${where}: perfil inexistente ${id}`);
  };
  const rank = (r: number, where: string) => {
    if (!cat.ranks.some((x) => x.rank === r)) out.push(`${where}: rango inexistente ${r}`);
  };
  c.companias.forEach((x) =>
    x.units.forEach((u) => (unit(u.unitId, `companias.${x.id}`), rank(u.rank, x.id))),
  );
  Object.keys(c.luz.porClase).forEach((id) => {
    if (!cat.classes[id]) out.push(`luz.porClase: clase inexistente ${id}`);
  });
  // Rivales (DEC-067, DEC-068): las unidades de plantilla, la de relleno y el rival tipo, en el catálogo de rivales.
  const rcat = rivalCatalog(ctx);
  const rivalUnit = (id: string, where: string) => {
    if (!rcat.units[id]) out.push(`${where}: unidad inexistente ${id}`);
  };
  c.rivales.plantillas.forEach((t) => {
    profile(t.profileId, `rivales.plantillas.${t.id}`);
    t.asaltos.forEach((x) => {
      x.nucleo.forEach((u) => {
        rivalUnit(u.unitId, `rivales.plantillas.${t.id}`);
        if (u.rank > 0) rank(u.rank, `rivales.plantillas.${t.id}`);
      });
      x.cantera.forEach((u) => rivalUnit(u, `rivales.plantillas.${t.id}`));
    });
  });
  // Las afinidades incluyen los arquetipos de rival (ESP-012 §4.1).
  Object.keys(c.luz.porUnidad).forEach((id) => rivalUnit(id, "luz.porUnidad"));
  rivalUnit(c.rivales.unidadDeRelleno, "rivales.unidadDeRelleno"); // DEC-137
  rivalUnit(c.rivales.rivalTipo, "rivales.rivalTipo");
  Object.keys(c.sprites).forEach((id) => unit(id, "sprites"));
  Object.keys(c.ajustesUnidad ?? {}).forEach((id) => unit(id, "ajustesUnidad")); // DEC-085
  if (rcat !== cat) {
    const v = validateOnce(rcat);
    if (!v.ok) out.push(`rivales.catalogo: ${v.errors.join("; ")}`);
    // Límites de balance y coste de point-buy de cada arquetipo (ESP-010 §4.2, DEC-038).
    for (const id of Object.keys(c.rivales.catalogo.units)) {
      const u = rcat.units[id];
      if (!u) continue;
      for (const e of checkUnitBalance(u, rcat, id))
        out.push(`rivales.catalogo: ${e.path} ${e.message}`);
    }
  }
  c.reliquias.lista.forEach((r) =>
    r.efectos.forEach((e) => {
      if (e.kind === "atributo" && e.filtro.kind === "clases") {
        e.filtro.classIds.forEach((id) => {
          if (!cat.classes[id]) out.push(`reliquias.${r.id}: clase inexistente ${id}`);
        });
      }
    }),
  );
  // Reclutas y enseñanzas citados por efectos (también dentro de un `azar`).
  const efectos = (where: string, xs: readonly Efecto[]) =>
    xs.forEach((e) => {
      if (e.kind === "reclutar") unit(e.unidad.unitId, where);
      if (e.kind === "azar") {
        efectos(where, e.si);
        efectos(where, e.no);
      }
      if (e.kind !== "ensenanza" || e.id === "azar" || e.id.startsWith("luz.")) return;
      const col =
        e.tipo === "arma"
          ? cat.weapons
          : e.tipo === "hechizo"
            ? cat.spells
            : e.tipo === "apoyo"
              ? cat.supports
              : null;
      const existe = col
        ? col[e.id]
        : (cat.weapons[e.id] ?? cat.spells[e.id] ?? cat.supports[e.id]);
      if (!existe) out.push(`${where}: enseñanza inexistente ${e.id}`);
    });
  c.encuentros.forEach((x) => x.opciones.forEach((o) => efectos(`encuentros.${x.id}`, o.efectos)));
  c.botin.tabla.forEach((b) => efectos(`botin.${b.id}`, b.efectos));
  c.ensenanzas.deLuz.forEach((e) => {
    const ok =
      e.tipo === "arma"
        ? cat.weapons[e.baseId]
        : e.tipo === "hechizo"
          ? cat.spells[e.baseId]
          : cat.supports[e.baseId];
    if (!ok) out.push(`ensenanzas.deLuz.${e.id}: base inexistente ${e.baseId}`);
  });
  return out;
}

/** Crea una senda (ESP-009 §3.4, `createRun`). */
export function createRun(
  ctx: SendaCtx,
  input: {
    seed: number;
    companyId: string;
    ascension?: number;
    dia?: string | null;
    desbloqueos?: readonly string[];
    /** Por defecto, `modos.porDefecto === "permanente"` (DEC-080). No cambia después. */
    muertePermanente?: boolean;
  },
): RunResult {
  const dia = input.dia ?? null;
  let seed = input.seed;
  if (dia !== null) {
    if (typeof dia !== "string" || !validDay(dia))
      return fail("DIA_INVALIDO", `día no válido: ${String(dia)}`);
    seed = Number(dia.replaceAll("-", ""));
  } else if (!Number.isInteger(seed) || seed < 0 || seed > MAX_SEED) {
    return fail("SEMILLA_INVALIDA", `semilla no válida: ${String(seed)}`);
  }
  const errs = catalogErrors(ctx);
  if (errs.length > 0) return fail("CONFIG_INVALIDA", errs.join("; "));
  const ascension = input.ascension ?? 0;
  const config = ctx.config;
  const company = config.companias.find((c) => c.id === input.companyId);
  if (!company) return fail("COMPANIA_DESCONOCIDA", `compañía desconocida: ${input.companyId}`);
  if (company.desbloqueo !== undefined && !(input.desbloqueos ?? []).includes(company.desbloqueo)) {
    return fail("COMPANIA_BLOQUEADA", `la compañía ${company.id} no está desbloqueada`);
  }
  // La ascensión 0 siempre está disponible; las demás, si existen y llega el desbloqueo que la otorga.
  const desbloqueada = config.desbloqueos.some(
    (d) =>
      d.otorga.kind === "ascension" &&
      d.otorga.nivel === ascension &&
      (input.desbloqueos ?? []).includes(d.id),
  );
  if (
    !Number.isInteger(ascension) ||
    ascension < 0 ||
    (ascension > 0 && (!config.ascensiones.some((a) => a.nivel === ascension) || !desbloqueada))
  ) {
    return fail("ASCENSION_BLOQUEADA", `ascensión no disponible: ${ascension}`);
  }
  const eff = effectiveConfig(ctx, ascension);

  // Compañía inicial (ESP-009 §4.6).
  const units: RunUnit[] = [];
  const usados = new Set<string>();
  const allIds = Object.keys(ctx.catalog.units).sort();
  company.units.forEach((ref, i) => {
    const key = `u${i + 1}`;
    let unitId = ref.unitId;
    if (unitId === "azar") {
      const porClase = (id: string) =>
        units.filter((u) => ctx.catalog.units[u.unitId]?.classId === ctx.catalog.units[id]?.classId)
          .length;
      const libres = allIds.filter((id) => porClase(id) < eff.compania.maxPorClase);
      unitId = pick(libres.length > 0 ? libres : allIds, rngFor(seed, "compania", i));
    }
    const nombres = eff.nombres;
    let n = Math.floor(rngFor(seed, "nombre", key)() * nombres.length) % nombres.length;
    for (let k = 0; k < nombres.length && usados.has(nombres[n] ?? ""); k++)
      n = (n + 1) % nombres.length;
    const nombre = nombres[n] ?? key;
    usados.add(nombre);
    // DEC-083: la VIT de partida sale del catálogo de la compañía (supervivencia solo en La Senda).
    const attrs = rollRankAttrs(
      companyCatalog(ctx, ascension),
      unitId,
      ref.rank,
      createRng(subSeed(seed, "atributos", key)),
    ).attrs;
    units.push({
      key,
      unitId,
      nombre,
      rank: ref.rank,
      attrs,
      pv: maxPvFor(ctx.catalog.rules, attrs.VIT), // DEC-096
      experiencia: 0,
      cicatrices: [],
      aflicciones: [],
      ensenanzas: [],
      historial: { batallas: 0, bajas: 0, masValiosa: 0, caidas: 0 },
    });
  });
  const coste = units.reduce((s, u) => s + (unitCost(ctx.catalog, u.unitId, u.rank) ?? 0), 0);
  const muertePermanente = input.muertePermanente ?? config.modos.porDefecto === "permanente";
  const inicio: RunEvent = {
    tipo: "sendaIniciada",
    seed,
    companyId: company.id,
    ascension,
    dia,
    muertePermanente,
  };
  const base: RunState = {
    version: 3, // DEC-137
    muertePermanente,
    plazas: eff.compania.plazasIniciales,
    ensenanzasVistas: [],
    configHash: stableHash(ctx.config),
    // DEC-096: conjunto de reglas con el que se juega esta senda; con las originales no se guarda nada.
    ...(runRulesTag(ctx) === RULES_TAG_V1 ? {} : { reglas: runRulesTag(ctx) }),
    seed,
    companyId: company.id,
    ascension,
    dia,
    fase: "mapa",
    resultado: "en_curso",
    paradas: buildStops(eff, seed),
    visitadas: [],
    reloj: 0,
    descansoUsado: false,
    marchaSiguiente: 1,
    malosEncuentrosActo: 0,
    curacionesActo: 0, // DEC-124
    diaEnCurso: { dia: 1, batallas: 0, bajas: 0 },
    diasCerrados: 0,
    diasPerfectos: 0,
    provisiones: Math.max(0, eff.compania.provisionesBase - coste),
    compania: units,
    muertas: [],
    unidadesCreadas: units.length,
    reliquias: [],
    modificadorSiguiente: null,
    pendiente: null,
    cronica: [],
  };
  // Los PV iniciales son los máximos con reliquias y aflicciones (ninguna al crear).
  const run = {
    ...base,
    compania: base.compania.map((u) => ({ ...u, pv: unitMaxPv(ctx, base, u.key) })),
  };
  return finish(run, [inicio]);
}

// ── Reloj: llegadas y descansos ─────────────────────────────────────────────────────────────────

/** Probabilidad de mal encuentro de una marcha que empieza ahora (ESP-009 §4.6 «Marcha», paso 2). */
function marchRisk(ctx: SendaCtx, run: RunState): number {
  const config = effectiveConfig(ctx, run.ascension);
  const me = config.malosEncuentros;
  if (slotAt(config, run.reloj) !== "noche" || run.malosEncuentrosActo >= me.maxPorActo) return 0;
  return me.lista.some((m) => m.cuando.includes("marcha")) ? me.probMarchaNocturna : 0;
}

/** Una entrada por parada elegible, en el orden de legalActions. Solo en fase "mapa". */
export function arrivals(ctx: SendaCtx, run: RunState): readonly Llegada[] {
  if (run.fase !== "mapa") return [];
  const riesgo = marchRisk(ctx, run);
  return eligibleStops(run).map(({ parada, base }) =>
    arrivalAt(ctx, run, parada, marchStretches(ctx, run, base), riesgo),
  );
}

/** Los tres descansos del mapa (al raso). Solo en fase "mapa". */
export function restOptions(ctx: SendaCtx, run: RunState): readonly OpcionDescanso[] {
  if (run.fase !== "mapa") return [];
  return DESCANSOS.map((d) => restOption(ctx, run, d, "raso"));
}

// ── Acciones legales ────────────────────────────────────────────────────────────────────────────

/** Subconjuntos desplegables: de 1 a `pendiente.maximo` unidades no bloqueadas, en orden de key. */
function deploySubsets(run: RunState): RunAction[] {
  const p = run.pendiente;
  if (p?.fase !== "despliegue") return [];
  const keys = [...run.compania]
    .sort(byKey)
    .map((u) => u.key)
    .filter((k) => !p.bloqueadas.includes(k));
  const max = p.maximo;
  const out: RunAction[] = [];
  for (let mask = 1; mask < 1 << keys.length; mask++) {
    const unidades = keys.filter((_, i) => mask & (1 << i));
    if (unidades.length <= max) out.push({ type: "desplegar", unidades });
  }
  return out;
}

/** Una acción por opción disponible y, si pide unidad, por cada unidad válida. */
function optionActions(
  ctx: SendaCtx,
  run: RunState,
  opciones: readonly OpcionPendiente[],
  mk: (opcionId: string, unidad?: string) => RunAction,
): RunAction[] {
  const out: RunAction[] = [];
  for (const o of opciones) {
    if (!o.disponible) continue;
    if (o.pideUnidad) for (const u of targetsFor(ctx, run, o.efectos)) out.push(mk(o.id, u.key));
    else out.push(mk(o.id));
  }
  return out;
}

export function legalActions(ctx: SendaCtx, run: RunState): readonly RunAction[] {
  const abandonar: RunAction = { type: "abandonar" };
  const p = run.pendiente;
  const elegir = (opcionId: string, unidad?: string): RunAction =>
    unidad === undefined
      ? { type: "elegirOpcion", opcionId }
      : { type: "elegirOpcion", opcionId, unidad };
  switch (run.fase) {
    case "fin":
      return [];
    case "mapa":
      return [
        ...eligibleStops(run).map(({ parada }): RunAction => ({
          type: "elegirParada",
          paradaId: parada.id,
        })),
        ...(run.descansoUsado
          ? []
          : DESCANSOS.map((descanso): RunAction => ({ type: "descansar", descanso }))),
        abandonar,
      ];
    case "despliegue":
      return [...deploySubsets(run), abandonar];
    case "botin":
      if (p?.fase !== "botin") return [abandonar];
      return [
        ...optionActions(ctx, run, p.opciones, (opcionId, unidad) =>
          unidad === undefined
            ? { type: "elegirBotin", opcionId }
            : { type: "elegirBotin", opcionId, unidad },
        ),
        abandonar,
      ];
    case "ascenso":
      if (p?.fase !== "ascenso") return [abandonar];
      return [
        ...p.opciones.map((attr): RunAction => ({
          type: "asignarAscenso",
          unidad: p.unidad,
          attr,
        })),
        abandonar,
      ];
    case "encrucijada":
    case "malEncuentro":
      if (p?.fase !== "encrucijada" && p?.fase !== "malEncuentro") return [abandonar];
      return [...optionActions(ctx, run, p.opciones, elegir), abandonar];
    case "campamento": {
      if (p?.fase !== "campamento") return [abandonar];
      const out: RunAction[] = p.descansos.map((d) => ({ type: "campamento", accion: d.descanso }));
      out.push(
        ...optionActions(ctx, run, [p.entrenar], (_, unidad) =>
          unidad === undefined
            ? { type: "campamento", accion: "entrenar" }
            : { type: "campamento", accion: "entrenar", unidad },
        ),
      );
      if (p.plaza?.disponible) out.push({ type: "comprarPlaza" });
      if (p.recluta?.disponible) out.push({ type: "comprar", articuloId: p.recluta.id });
      return [...out, { type: "campamento", accion: "seguir" }, abandonar];
    }
    case "mercado":
      return [...marketActions(ctx, run), abandonar];
    default:
      return [abandonar];
  }
}

// ── Aplicar acciones ────────────────────────────────────────────────────────────────────────────

export function applyAction(ctx: SendaCtx, run: RunState, action: RunAction): RunResult {
  if (run.fase === "fin") return fail("SENDA_TERMINADA", "la senda ya ha terminado");
  const wrong = () =>
    fail("FASE_INCORRECTA", `${action.type} no corresponde a la fase ${run.fase}`);
  switch (action.type) {
    case "abandonar": {
      const ev: RunEvent[] = [
        {
          tipo: "sendaTerminada",
          resultado: "abandono",
          paradaId: run.visitadas[run.visitadas.length - 1] ?? null,
        },
      ];
      return finish({ ...run, fase: "fin", resultado: "abandono", pendiente: null }, ev);
    }
    case "elegirParada":
      return run.fase === "mapa" ? march(ctx, run, action.paradaId) : wrong();
    case "descansar":
      return run.fase === "mapa" ? rest(ctx, run, action.descanso) : wrong();
    case "desplegar":
      return run.fase === "despliegue"
        ? deploy(ctx, run, action.unidades, action.casillas)
        : wrong();
    case "elegirBotin":
      return run.fase === "botin" ? chooseLoot(ctx, run, action.opcionId, action.unidad) : wrong();
    case "asignarAscenso":
      return run.fase === "ascenso" ? assignPoint(ctx, run, action.unidad, action.attr) : wrong();
    case "campamento":
      return run.fase === "campamento" ? camp(ctx, run, action.accion, action.unidad) : wrong();
    case "comprar":
      if (run.fase === "campamento") return buyCampRecruit(ctx, run, action);
      return run.fase === "mercado" ? buy(ctx, run, action, finish) : wrong();
    case "comprarPlaza": {
      if (run.fase !== "mercado" && run.fase !== "campamento") return wrong();
      const ev: RunEvent[] = [];
      const r = buySlot(ctx, run, ev);
      return r.ok ? finish(r.run, ev) : fail(r.code, "no se puede comprar la plaza");
    }
    case "salirDelMercado":
      return run.fase === "mercado"
        ? finish({ ...run, fase: "mapa", pendiente: null }, [])
        : wrong();
    case "elegirOpcion":
      if (run.fase === "encrucijada")
        return chooseEncounter(ctx, run, action.opcionId, action.unidad);
      if (run.fase === "malEncuentro") return chooseBad(ctx, run, action.opcionId, action.unidad);
      return wrong();
    default:
      return fail("OPCION_DESCONOCIDA", `acción desconocida: ${JSON.stringify(action)}`);
  }
}

/** Completa una marcha (ESP-009 §4.6 «Marcha», pasos 3 a 5). */
function completeMarch(
  ctx: SendaCtx,
  run: RunState,
  paradaId: string,
  tramos: number,
  ev: RunEvent[],
): RunState {
  const target = eligibleStops(run).find((x) => x.parada.id === paradaId);
  if (!target) return run;
  let r = advanceClock(ctx, run, tramos, "marcha", ev);
  r = { ...r, marchaSiguiente: 1 };
  for (const e of relicEffects(ctx, r)) {
    if (e.kind !== "herirPorMarcha") continue;
    for (const u of [...r.compania].sort(byKey))
      r = healFraction(ctx, r, u.key, -e.fraccion, "marcha", ev);
  }
  return enterStop(ctx, r, target.parada, ev);
}

function march(ctx: SendaCtx, run: RunState, paradaId: string): RunResult {
  const target = eligibleStops(run).find((x) => x.parada.id === paradaId);
  if (!target) return fail("PARADA_NO_CONECTADA", `${paradaId} no es elegible desde aquí`);
  const ev: RunEvent[] = [];
  const tramos = marchStretches(ctx, run, target.base);
  const riesgo = marchRisk(ctx, run);
  if (riesgo > 0) {
    const enCurso: EnCurso = { tramos, pagado: true, cura: 0, coste: 0, comoAlto: false };
    const mal = tryBadEncounter(ctx, run, "marcha", riesgo, paradaId, null, enCurso, ev);
    if (mal) return finish(mal, ev);
  }
  return finish(completeMarch(ctx, run, paradaId, tramos, ev), ev);
}

/** Completa un descanso (ESP-009 §4.6 «Descanso», pasos 4 a 6). */
function completeRest(
  ctx: SendaCtx,
  run: RunState,
  descanso: TipoDescanso,
  c: EnCurso,
  lugar: "raso" | "campamento",
  sinCura: boolean,
  ev: RunEvent[],
): RunState {
  const acampada = descanso !== "alto" && !c.comoAlto;
  let r = advanceClock(ctx, run, c.tramos, "descanso", ev); // DEC-137: acampar ya no termina ninguna vigilia
  if (c.pagado && c.cura > 0 && !sinCura) {
    for (const u of [...r.compania].sort(byKey))
      r = healFraction(ctx, r, u.key, c.cura, "descanso", ev);
  }
  if (lugar === "campamento" && acampada) r = removeAfflictionsAtCamp(ctx, r, ev);
  ev.push({
    tipo: "descansoHecho",
    descanso,
    lugar,
    pagado: c.pagado,
    comoAlto: c.comoAlto,
    coste: c.pagado ? c.coste : 0,
  });
  // Al quitar aflicciones en el campamento los PV máximos pueden cambiar.
  return clampAll(ctx, r, ev);
}

const enCursoOf = (o: OpcionDescanso, reloj: number): EnCurso => ({
  tramos: o.hasta - reloj,
  pagado: o.pagado,
  cura: o.cura,
  coste: o.coste.provisiones,
  comoAlto: o.comoAlto,
});

function rest(ctx: SendaCtx, run: RunState, descanso: TipoDescanso): RunResult {
  if (!DESCANSOS.includes(descanso))
    return fail("OPCION_DESCONOCIDA", `descanso desconocido: ${String(descanso)}`);
  if (run.descansoUsado) return fail("DESCANSO_USADO", "ya se descansó entre estas dos paradas");
  const o = restOption(ctx, run, descanso, "raso");
  const ev: RunEvent[] = [];
  let r: RunState = { ...run, descansoUsado: true };
  if (o.pagado) r = addProvisiones(r, -o.coste.provisiones, "descanso", ev);
  if (o.cura > 0) r = countHeal(ctx, r, "descanso"); // DEC-124
  const c = enCursoOf(o, run.reloj);
  if (o.riesgo > 0) {
    const mal = tryBadEncounter(ctx, r, "acampada", o.riesgo, null, descanso, c, ev);
    if (mal) return finish(mal, ev);
  }
  return finish(completeRest(ctx, r, descanso, c, "raso", false, ev), ev);
}

function camp(ctx: SendaCtx, run: RunState, accion: string, unidad: string | undefined): RunResult {
  const p = run.pendiente;
  if (p?.fase !== "campamento") return fail("FASE_INCORRECTA", "no hay campamento");
  const ev: RunEvent[] = [];
  const done = (
    r: RunState,
    a: "alto" | "acamparAlba" | "acamparOcaso" | "entrenar" | "seguir",
  ) => {
    ev.push({ tipo: "campamentoUsado", paradaId: p.paradaId, accion: a });
    return finish(toAscensionOrMap(ctx, r, ev), ev);
  };
  if (accion === "seguir") {
    if (unidad !== undefined) return fail("UNIDAD_DESCONOCIDA", "seguir no pide unidad");
    return done(run, "seguir");
  }
  if (accion === "entrenar") {
    const o = p.entrenar;
    if (unidad === undefined) return fail("FALTA_UNIDAD", "entrenar pide una unidad");
    if (!o.disponible) return fail(o.motivo ?? "OPCION_DESCONOCIDA", "no se puede entrenar");
    if (!unitOf(run, unidad)) return fail("UNIDAD_DESCONOCIDA", `unidad desconocida: ${unidad}`);
    if (!targetsFor(ctx, run, o.efectos).some((u) => u.key === unidad))
      return fail("OBJETIVO_INVALIDO", `${unidad} no puede entrenar`);
    let r = addProvisiones(run, -o.coste.provisiones, "entrenar", ev);
    r = advanceClock(ctx, r, o.coste.tramos, "entrenar", ev);
    for (const e of o.efectos) {
      if (e.kind === "experiencia")
        r = addExperiencia(ctx, r, unidad, e.cantidad, "campamento", ev);
    }
    return done(r, "entrenar");
  }
  const d = p.descansos.find((x) => x.descanso === accion);
  if (!d) return fail("OPCION_DESCONOCIDA", `acción de campamento desconocida: ${accion}`);
  if (unidad !== undefined) return fail("UNIDAD_DESCONOCIDA", "un descanso no pide unidad");
  let r = run;
  if (d.pagado) r = addProvisiones(r, -d.coste.provisiones, "descanso", ev);
  r = completeRest(ctx, r, d.descanso, enCursoOf(d, run.reloj), "campamento", false, ev);
  r = countHeal(ctx, r, "campamento"); // DEC-124
  return done(r, d.descanso);
}

/** Valida la opción elegida en botín, encrucijada o mal encuentro. */
function pickOption(
  ctx: SendaCtx,
  run: RunState,
  opciones: readonly OpcionPendiente[],
  opcionId: string,
  unidad: string | undefined,
): OpcionPendiente | RunResult {
  const o = opciones.find((x) => x.id === opcionId);
  if (!o) return fail("OPCION_DESCONOCIDA", `opción desconocida: ${opcionId}`);
  if (!o.disponible)
    return fail(o.motivo ?? "OPCION_DESCONOCIDA", `opción no disponible: ${opcionId}`);
  if (o.pideUnidad) {
    if (unidad === undefined) return fail("FALTA_UNIDAD", `la opción ${opcionId} pide una unidad`);
    if (!unitOf(run, unidad)) return fail("UNIDAD_DESCONOCIDA", `unidad desconocida: ${unidad}`);
    if (!targetsFor(ctx, run, o.efectos).some((u) => u.key === unidad)) {
      const u = unitOf(run, unidad);
      if (u && teachingsBlock(ctx, run, o.efectos, u) !== null)
        return fail("ACCIONES_MAXIMAS", `la unidad ${unidad} ya tiene el máximo de acciones`);
      return fail("OBJETIVO_INVALIDO", `la unidad ${unidad} no sirve para ${opcionId}`);
    }
  } else if (unidad !== undefined) {
    return fail("UNIDAD_DESCONOCIDA", `la opción ${opcionId} no pide unidad`);
  }
  return o;
}

const isResult = (x: OpcionPendiente | RunResult): x is RunResult => "ok" in x;

function chooseLoot(
  ctx: SendaCtx,
  run: RunState,
  opcionId: string,
  unidad: string | undefined,
): RunResult {
  const p = run.pendiente;
  if (p?.fase !== "botin") return fail("FASE_INCORRECTA", "no hay botín pendiente");
  const o = pickOption(ctx, run, p.opciones, opcionId, unidad);
  if (isResult(o)) return o;
  const ev: RunEvent[] = [];
  const opts = { lugar: p.paradaId, opcionId: o.id, causa: "botin" as const, unidad };
  let r = applyEffects(ctx, run, o.efectos, opts, ev).run;
  r = countHeal(ctx, r, `botin.${o.id}`); // DEC-124
  ev.push({ tipo: "botinElegido", paradaId: p.paradaId, opcionId: o.id });
  r = toAscensionOrMap(ctx, r, ev);
  return finish(r, ev);
}

function chooseEncounter(
  ctx: SendaCtx,
  run: RunState,
  opcionId: string,
  unidad: string | undefined,
): RunResult {
  const p = run.pendiente;
  if (p?.fase !== "encrucijada") return fail("FASE_INCORRECTA", "no hay encrucijada");
  const o = pickOption(ctx, run, p.opciones, opcionId, unidad);
  if (isResult(o)) return o;
  const ev: RunEvent[] = [];
  let r = addProvisiones(run, -o.coste.provisiones, "encuentro", ev);
  const opts = { lugar: p.paradaId, opcionId: o.id, causa: "encuentro" as const, unidad };
  r = applyEffects(ctx, r, o.efectos, opts, ev).run;
  ev.push({
    tipo: "opcionElegida",
    paradaId: p.paradaId,
    encuentroId: p.encuentroId,
    opcionId: o.id,
  });
  return finish(toAscensionOrMap(ctx, r, ev), ev);
}

function chooseBad(
  ctx: SendaCtx,
  run: RunState,
  opcionId: string,
  unidad: string | undefined,
): RunResult {
  const p = run.pendiente;
  if (p?.fase !== "malEncuentro") return fail("FASE_INCORRECTA", "no hay mal encuentro");
  const o = pickOption(ctx, run, p.opciones, opcionId, unidad);
  if (isResult(o)) return o;
  const ev: RunEvent[] = [];
  let r = addProvisiones(run, -o.coste.provisiones, "malEncuentro", ev);
  const opts = {
    lugar: `mal:${originOf(run)}`,
    opcionId: o.id,
    causa: "malEncuentro" as const,
    unidad,
    unidadAzar: p.unidadAzar,
  };
  const res = applyEffects(ctx, r, o.efectos, opts, ev);
  r = res.run;
  ev.push({ tipo: "opcionElegida", paradaId: null, encuentroId: p.encuentroId, opcionId: o.id });
  if (p.origen === "marcha" && p.destino !== null) {
    r = completeMarch(
      ctx,
      { ...r, fase: "mapa", pendiente: null },
      p.destino,
      p.enCurso.tramos,
      ev,
    );
    return finish(r, ev);
  }
  r = completeRest(ctx, r, p.descanso ?? "acamparAlba", p.enCurso, "raso", res.sinCura, ev);
  return finish({ ...r, fase: "mapa", pendiente: null }, ev);
}

/**
 * Despliegue de la parada de combate (ESP-012 §4.4, regla 6): de 1 a `pendiente.maximo` unidades no bloqueadas.
 * Errores: DESPLIEGUE_VACIO, DESPLIEGUE_EXCEDIDO, UNIDAD_BLOQUEADA y DESPLIEGUE_INVALIDO (repetidas, desconocidas o
 * casillas). El relevo entre asaltos es también `desplegar` (ESP-012 §12, regla 9).
 */
function deploy(
  ctx: SendaCtx,
  run: RunState,
  unidades: readonly string[],
  casillasIn: readonly (readonly [number, number])[] | undefined,
): RunResult {
  const p = run.pendiente;
  if (p?.fase !== "despliegue") return fail("FASE_INCORRECTA", "no hay despliegue pendiente");
  if (!Array.isArray(unidades)) return fail("DESPLIEGUE_INVALIDO", "unidades mal formadas");
  if (unidades.length === 0) return fail("DESPLIEGUE_VACIO", "ninguna unidad");
  if (new Set(unidades).size !== unidades.length)
    return fail("DESPLIEGUE_INVALIDO", "unidades repetidas");
  const unknown = unidades.find((k) => !unitOf(run, k));
  if (unknown !== undefined)
    return fail("DESPLIEGUE_INVALIDO", `unidad desconocida: ${String(unknown)}`);
  const bloqueada = unidades.find((k) => p.bloqueadas.includes(k));
  if (bloqueada !== undefined)
    return fail("UNIDAD_BLOQUEADA", `${bloqueada} cayó en esta parada y no puede desplegar`);
  if (unidades.length > p.maximo)
    return fail("DESPLIEGUE_EXCEDIDO", `más de ${p.maximo} unidades para ${p.plazas} plazas`);
  let casillas = autoCells(ctx, p.mapId, unidades.length);
  if (casillasIn !== undefined) {
    const map = ctx.maps.find((m) => m.id === p.mapId);
    const forma =
      Array.isArray(casillasIn) &&
      casillasIn.every(
        (c) => Array.isArray(c) && c.length === 2 && c.every((n) => Number.isInteger(n)),
      );
    if (!map || !forma) return fail("DESPLIEGUE_INVALIDO", "casillas mal formadas");
    const v = validateDeployment(ctx.catalog, map, "A", unidades.length, casillasIn);
    if (!v.ok) return fail("DESPLIEGUE_INVALIDO", v.errors.map((e) => e.message).join("; "));
    casillas = casillasIn.map((c) => [c[0], c[1]] as const);
  }
  // DEC-141: `afliccionAlEmpezar` pone una aflicción a una unidad desplegada al azar, solo con la luz indicada y al
  // empezar la batalla (el primer asalto, no en los relevos).
  const ev: RunEvent[] = [];
  let base = run;
  if (p.asalto === 1) {
    const lista = effectiveConfig(ctx, run.ascension).reliquias.lista;
    for (const id of run.reliquias) {
      const efectos = lista.find((x) => x.id === id)?.efectos ?? [];
      for (const [i, e] of efectos.entries()) {
        if (e.kind !== "afliccionAlEmpezar" || (e.luz !== undefined && e.luz !== p.luz)) continue;
        // DEC-148: el índice del efecto separa el sorteo de dos efectos de la misma reliquia.
        const rand = rngFor(run.seed, "reliquia", p.paradaId, id, i);
        // Ordenadas por key (como `quitaAfliccionTrasBatalla`): el orden del despliegue no elige la unidad.
        const candidatas = [...unidades].sort((a, b) => keyNum(a) - keyNum(b));
        base = giveAffliction(ctx, base, pick(candidatas, rand), e.afliccion, ev);
      }
    }
  }
  const r: RunState = {
    ...base,
    fase: "batalla",
    pendiente: {
      fase: "batalla",
      paradaId: p.paradaId,
      tipo: p.tipo,
      mapId: p.mapId,
      rival: p.rival,
      modificador: p.modificador,
      reloj: p.reloj,
      luz: p.luz,
      desplegadas: [...unidades],
      casillas,
      asalto: p.asalto,
      asaltos: p.asaltos,
      bloqueadas: p.bloqueadas,
      participantes: p.participantes,
      utPrevias: p.utPrevias,
      pvRival: p.pvRival,
      ...(p.pmCompania ? { pmCompania: p.pmCompania } : {}),
    },
  };
  return finish(r, ev);
}

/** Compra en el campamento: solo el recluta de muerte permanente, con id "recluta.campamento". */
function buyCampRecruit(
  ctx: SendaCtx,
  run: RunState,
  action: Extract<RunAction, { type: "comprar" }>,
): RunResult {
  const p = run.pendiente;
  if (p?.fase !== "campamento") return fail("FASE_INCORRECTA", "no hay campamento");
  const a = p.recluta;
  if (!a || action.articuloId !== a.id)
    return fail("OPCION_DESCONOCIDA", `artículo desconocido: ${action.articuloId}`);
  if (action.unidad !== undefined) return fail("UNIDAD_DESCONOCIDA", `${a.id} no pide unidad`);
  if (action.objetivo !== undefined) return fail("OBJETIVO_INVALIDO", `${a.id} no lleva objetivo`);
  const motivo = availability(ctx, run, a);
  if (motivo !== null) return fail(motivo, `${a.id} no está disponible`);
  const ev: RunEvent[] = [];
  let r = addProvisiones(run, -a.coste.provisiones, "mercado", ev);
  ev.push({ tipo: "compra", paradaId: p.paradaId, articuloId: a.id, precio: a.coste.provisiones });
  if (a.unidad) {
    r = recruit(
      ctx,
      r,
      a.unidad,
      0,
      rngFor(r.seed, "recluta-campamento", p.paradaId, a.id),
      a.id,
      ev,
    );
  }
  const [vendido] = refreshMarket(ctx, r, [{ ...a, vendido: true }]);
  return finish(
    { ...r, pendiente: { ...p, recluta: vendido ?? null, plaza: slotOption(ctx, r) } },
    ev,
  );
}

function assignPoint(ctx: SendaCtx, run: RunState, unidad: string, attr: string): RunResult {
  const p = run.pendiente;
  if (p?.fase !== "ascenso") return fail("FASE_INCORRECTA", "no hay ascenso pendiente");
  if (unidad !== p.unidad || !p.opciones.some((a) => a === attr)) {
    return fail("ATRIBUTO_NO_OFRECIDO", `${unidad}/${attr} no está entre lo ofrecido`);
  }
  const a = attr as (typeof p.opciones)[number];
  const ev: RunEvent[] = [{ tipo: "atributoSubido", unidad, attr: a }];
  let r = updateUnit(run, unidad, (x) => ({ ...x, attrs: { ...x.attrs, [a]: x.attrs[a] + 1 } }));
  if (p.punto < p.puntos) {
    const punto = p.punto + 1;
    return finish(
      {
        ...r,
        pendiente: { ...p, punto, opciones: ascensionChoices(ctx, r, unidad, p.rangoNuevo, punto) },
      },
      ev,
    );
  }
  ev.push({ tipo: "ascenso", unidad, rango: p.rangoNuevo });
  r = updateUnit(r, unidad, (x) => ({ ...x, rank: p.rangoNuevo }));
  r = clampAll(ctx, r, ev);
  return finish(toAscensionOrMap(ctx, r, ev), ev);
}

/**
 * Lo que resultaría de asignar `attr` en el ascenso pendiente de `unidad`, sin aplicarlo (DEC-079): la unidad antes
 * y después (la misma que dejaría `asignarAscenso`), sus atributos y PV máximos, y el rival tipo con el que la
 * interfaz compara. Exige la fase "ascenso" y esa unidad con ese atributo ofrecido.
 */
export function previewAscension(
  ctx: SendaCtx,
  run: RunState,
  unidad: string,
  attr: Attr,
):
  | {
      readonly ok: true;
      readonly antes: RunUnit;
      readonly despues: RunUnit;
      readonly attrsAntes: Attrs;
      readonly attrsDespues: Attrs;
      readonly pvMaxAntes: number;
      readonly pvMaxDespues: number;
      readonly rivalTipo: RivalTipo;
    }
  | { readonly ok: false; readonly code: string } {
  if (run.fase !== "ascenso" || run.pendiente?.fase !== "ascenso") {
    return { ok: false, code: "FASE_INCORRECTA" };
  }
  const antes = unitOf(run, unidad);
  const r = assignPoint(ctx, run, unidad, attr);
  if (!r.ok) return { ok: false, code: r.code };
  const despues = unitOf(r.run, unidad);
  if (!antes || !despues) return { ok: false, code: "UNIDAD_DESCONOCIDA" };
  return {
    ok: true,
    antes,
    despues,
    attrsAntes: unitAttrs(ctx, run, unidad),
    attrsDespues: unitAttrs(ctx, r.run, unidad),
    pvMaxAntes: unitMaxPv(ctx, run, unidad),
    pvMaxDespues: unitMaxPv(ctx, r.run, unidad),
    rivalTipo: typicalRival(ctx),
  };
}

/** P-04: experiencia que tendría una unidad tras una acción, sobre el umbral de su rango siguiente, y si asciende. */
export interface PrevisionExperiencia {
  readonly unidad: string;
  readonly antes: number;
  readonly ganada: number;
  readonly despues: number;
  /** Rango de la unidad antes de la acción. */
  readonly rango: number;
  /** Experiencia que pide el rango siguiente; null si no hay rango siguiente. */
  readonly umbral: number | null;
  /** Experiencia que faltaría para el umbral tras la acción (0 si lo alcanza); null sin rango siguiente. */
  readonly faltan: number | null;
  /** La acción hace ascender a la unidad (ya ascendida o con el ascenso pendiente de asignar). */
  readonly asciende: boolean;
  /** Rango al que asciende; null si no asciende. */
  readonly rangoNuevo: number | null;
}

/**
 * P-04 (DEC-079, DEC-066): experiencia final de cada unidad que ganaría experiencia con `action` (entrenar en el
 * campamento, una opción de encuentro o de botín…), sin aplicarla: la acción se resuelve sobre una copia y se leen
 * sus eventos `experienciaGanada`. La interfaz solo lo pinta: «acumulada + ganada → total/umbral» y si asciende.
 */
export function previewExperience(
  ctx: SendaCtx,
  run: RunState,
  action: RunAction,
):
  | { readonly ok: true; readonly unidades: readonly PrevisionExperiencia[] }
  | { readonly ok: false; readonly code: string } {
  const r = applyAction(ctx, run, action);
  if (!r.ok) return { ok: false, code: r.code };
  const config = effectiveConfig(ctx, run.ascension);
  const ganadas = new Map<string, number>();
  for (const e of r.eventos) {
    if (e.tipo === "experienciaGanada")
      ganadas.set(e.unidad, (ganadas.get(e.unidad) ?? 0) + e.cantidad);
  }
  const unidades: PrevisionExperiencia[] = [];
  for (const [key, ganada] of ganadas) {
    const a = unitOf(run, key);
    const d = unitOf(r.run, key);
    if (!a || !d) continue;
    const umbral = config.experiencia.umbrales[String(a.rank + 1)] ?? null;
    const p = r.run.pendiente;
    // Asciende si la acción ya la subió de rango, si su ascenso es el pendiente o si espera turno tras otro ascenso.
    const rangoNuevo =
      d.rank > a.rank
        ? d.rank
        : p?.fase === "ascenso" && p.unidad === key
          ? p.rangoNuevo
          : ascensionRank(ctx, r.run, d);
    unidades.push({
      unidad: key,
      antes: a.experiencia,
      ganada,
      despues: d.experiencia,
      rango: a.rank,
      umbral,
      faltan: umbral === null ? null : Math.max(0, umbral - d.experiencia),
      asciende: rangoNuevo !== null,
      rangoNuevo,
    });
  }
  unidades.sort((x, y) => Number(x.unidad.slice(1)) - Number(y.unidad.slice(1)));
  return { ok: true, unidades };
}

/**
 * Máquina de estados de La Senda (ESP-009 §3.4): crear la senda, acciones legales y aplicar acciones.
 * Errores como valores; `legalActions` y `applyAction` coinciden (ESP-009 §3.3, regla 3). DEC-054, DEC-058.
 */
import { stableHash, type TipoDescanso } from "@perfectday/content";
import { isProfileId } from "@perfectday/ai";
import { unitCost } from "@perfectday/protocol";
import { createRng, rollRankAttrs } from "@perfectday/rules-core";
import { unitMaxPv } from "./attrs";
import {
  deadlineSurcharge,
  effectiveConfig,
  inVigil,
  lightAt,
  marchMinutes,
  nextMinuteOfDay,
  relicEffects,
  relicFactor,
  slotAt,
} from "./clock";
import {
  addProvisiones,
  advanceClock,
  applyEffects,
  ascensionChoices,
  autoCells,
  byKey,
  clampAll,
  eligibleStops,
  enterStop,
  healFraction,
  toAscensionOrMap,
  unitOf,
  updateUnit,
  validTargets,
} from "./core";
import { pick, rngFor, subSeed } from "./rng";
import {
  fail,
  type Llegada,
  type OpcionDescanso,
  type Parada,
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
  Object.keys(c.luz.porUnidad).forEach((id) => unit(id, "luz.porUnidad"));
  Object.keys(c.luz.porClase).forEach((id) => {
    if (!cat.classes[id]) out.push(`luz.porClase: clase inexistente ${id}`);
  });
  profile(c.rivales.perfilBatalla, "rivales.perfilBatalla");
  profile(c.rivales.jefeFinal.profileId, "rivales.jefeFinal.profileId");
  c.rivales.jefeFinal.units.forEach(
    (u) => (unit(u.unitId, "rivales.jefeFinal"), rank(u.rank, "jefeFinal")),
  );
  c.rivales.elites.forEach((e) => {
    profile(e.profileId, `rivales.elites.${e.id}`);
    e.units.forEach((u) => unit(u, `rivales.elites.${e.id}`));
  });
  c.reliquias.lista.forEach((r) =>
    r.efectos.forEach((e) => {
      if (e.kind === "atributo" && e.filtro.kind === "clases") {
        e.filtro.classIds.forEach((id) => {
          if (!cat.classes[id]) out.push(`reliquias.${r.id}: clase inexistente ${id}`);
        });
      }
    }),
  );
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

/** Paradas de la senda: R1, cada acto lineal (una parada de batalla por etapa y el jefe), con sus marchas. */
function buildStops(ctx: SendaCtx, seed: number): Record<string, Parada> {
  const config = ctx.config;
  const marcha = (origen: string, destino: string) =>
    pick(config.reloj.marchas, rngFor(seed, "marcha", origen, destino));
  const out: Record<string, Parada> = {};
  config.actos.forEach((acto, ai) => {
    const a = ai + 1;
    const ids = Array.from({ length: acto.etapas + 1 }, (_, e) => `a${a}e${e + 1}p0`);
    ids.forEach((id, e) => {
      const next = ids[e + 1];
      out[id] = {
        id,
        acto: a,
        etapa: e + 1,
        tipo: e === acto.etapas ? "jefe" : "batalla",
        siguientes: next ? [{ a: next, minutos: marcha(id, next) }] : [],
        entrada: e === 0 ? marcha(`a${a}`, id) : null,
      };
    });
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
  if (
    !Number.isInteger(ascension) ||
    ascension < 0 ||
    (ascension > 0 && !config.ascensiones.some((a) => a.nivel === ascension))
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
    const attrs = rollRankAttrs(
      ctx.catalog,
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
      pv: Math.round(attrs.VIT * ctx.catalog.rules.damageScale),
      galones: 0,
      cicatrices: [],
      aflicciones: [],
      ensenanzas: [],
      historial: { batallas: 0, bajas: 0, masValiosa: 0, caidas: 0 },
    });
  });
  const coste = units.reduce((s, u) => s + (unitCost(ctx.catalog, u.unitId, u.rank) ?? 0), 0);
  const inicio: RunEvent = { tipo: "sendaIniciada", seed, companyId: company.id, ascension, dia };
  const base: RunState = {
    version: 1,
    configHash: stableHash(ctx.config),
    seed,
    companyId: company.id,
    ascension,
    dia,
    fase: "mapa",
    resultado: "en_curso",
    paradas: buildStops(ctx, seed),
    visitadas: [],
    reloj: eff.reloj.inicio,
    ultimaAcampada: eff.reloj.inicio,
    descansoUsado: false,
    marchaSiguiente: 1,
    malosEncuentrosActo: 0,
    diaEnCurso: { dia: 1, batallas: 0, caidas: 0 },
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

/** Una entrada por parada elegible, en el orden de legalActions. Solo en fase "mapa". */
export function arrivals(ctx: SendaCtx, run: RunState): readonly Llegada[] {
  if (run.fase !== "mapa") return [];
  const config = effectiveConfig(ctx, run.ascension);
  return eligibleStops(run).map(({ parada, base }) => {
    const minutos = marchMinutes(ctx, run, base);
    const reloj = run.reloj + minutos;
    return {
      paradaId: parada.id,
      minutos,
      reloj,
      franja: slotAt(config, reloj),
      luz: lightAt(config, reloj),
      riesgo: marchRisk(ctx, run),
      recargoPlazo: deadlineSurcharge(ctx, run, reloj),
    };
  });
}

/** Probabilidad de mal encuentro de una marcha que empieza ahora (0 si la lista está vacía). */
function marchRisk(ctx: SendaCtx, run: RunState): number {
  const config = effectiveConfig(ctx, run.ascension);
  const me = config.malosEncuentros;
  if (slotAt(config, run.reloj) !== "noche" || run.malosEncuentrosActo >= me.maxPorActo) return 0;
  return me.lista.some((m) => m.cuando.includes("marcha")) ? me.probMarchaNocturna : 0;
}

function restOption(ctx: SendaCtx, run: RunState, descanso: TipoDescanso): OpcionDescanso {
  const config = effectiveConfig(ctx, run.ascension);
  const d = config.descansos;
  const hasta =
    descanso === "alto"
      ? run.reloj + d.alto.minutos
      : nextMinuteOfDay(
          run.reloj,
          descanso === "acamparAlba" ? d.acampar.hastaAlba : d.acampar.hastaOcaso,
        );
  const comoAlto = descanso !== "alto" && hasta - run.reloj < d.acampar.minimoMinutos;
  const esAlto = descanso === "alto" || comoAlto;
  const tarifa = esAlto ? d.alto : d.acampar;
  const coste = Math.ceil(
    tarifa.costePorUnidad *
      run.compania.length *
      d.multPrecio *
      relicFactor(ctx, run, "costeDescanso") -
      1e-9,
  );
  const pagado = run.provisiones >= coste;
  const me = config.malosEncuentros;
  const riesgo =
    !esAlto &&
    !relicEffects(ctx, run).some((e) => e.kind === "sinRiesgoAlRaso") &&
    run.malosEncuentrosActo < me.maxPorActo &&
    me.lista.some((m) => m.cuando.includes("acampada"))
      ? me.probAlRaso
      : 0;
  const textos: Record<TipoDescanso, string> = {
    alto: "Hacer un alto",
    acamparAlba: "Acampar hasta el alba",
    acamparOcaso: "Acampar hasta el ocaso",
  };
  return {
    id: descanso,
    texto: textos[descanso],
    coste: { provisiones: coste, minutos: hasta - run.reloj },
    efectos: [],
    pideUnidad: false,
    disponible: !run.descansoUsado,
    motivo: run.descansoUsado ? "DESCANSO_USADO" : null,
    descanso,
    hasta,
    comoAlto,
    pagado,
    cura: pagado ? tarifa.cura * relicFactor(ctx, run, "curaDescanso") : 0,
    terminaVigilia: !esAlto && inVigil(ctx, run),
    riesgo,
  };
}

/** Los tres descansos del mapa (al raso). Solo en fase "mapa". */
export function restOptions(ctx: SendaCtx, run: RunState): readonly OpcionDescanso[] {
  if (run.fase !== "mapa") return [];
  return DESCANSOS.map((d) => restOption(ctx, run, d));
}

// ── Acciones legales ────────────────────────────────────────────────────────────────────────────

function deploySubsets(ctx: SendaCtx, run: RunState): RunAction[] {
  const keys = [...run.compania].sort(byKey).map((u) => u.key);
  const max = effectiveConfig(ctx, run.ascension).compania.despliegueMax;
  const out: RunAction[] = [];
  for (let mask = 1; mask < 1 << keys.length; mask++) {
    const unidades = keys.filter((_, i) => mask & (1 << i));
    if (unidades.length <= max) out.push({ type: "desplegar", unidades });
  }
  return out;
}

export function legalActions(ctx: SendaCtx, run: RunState): readonly RunAction[] {
  const abandonar: RunAction = { type: "abandonar" };
  const p = run.pendiente;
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
      return [...deploySubsets(ctx, run), abandonar];
    case "botin": {
      if (p?.fase !== "botin") return [abandonar];
      const out: RunAction[] = [];
      for (const o of p.opciones) {
        if (!o.disponible) continue;
        if (o.pideUnidad) {
          for (const u of validTargets(ctx, run, o))
            out.push({ type: "elegirBotin", opcionId: o.id, unidad: u.key });
        } else out.push({ type: "elegirBotin", opcionId: o.id });
      }
      return [...out, abandonar];
    }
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
    default:
      return [abandonar];
  }
}

// ── Aplicar acciones ────────────────────────────────────────────────────────────────────────────

export function applyAction(ctx: SendaCtx, run: RunState, action: RunAction): RunResult {
  // NO_DISPONIBLE tiene prioridad (ESP-009 §3.3): lo que llega en R2 y R3.
  if (
    action.type === "campamento" ||
    action.type === "comprar" ||
    action.type === "salirDelMercado" ||
    action.type === "elegirOpcion" ||
    (action.type === "desplegar" && action.casillas !== undefined)
  ) {
    return fail("NO_DISPONIBLE", `${action.type} llega en una ronda posterior`);
  }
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
      return run.fase === "despliegue" ? deploy(ctx, run, action.unidades) : wrong();
    case "elegirBotin":
      return run.fase === "botin" ? chooseLoot(ctx, run, action.opcionId, action.unidad) : wrong();
    case "asignarAscenso":
      return run.fase === "ascenso" ? assignPoint(ctx, run, action.unidad, action.attr) : wrong();
    default:
      return fail("OPCION_DESCONOCIDA", `acción desconocida: ${JSON.stringify(action)}`);
  }
}

function march(ctx: SendaCtx, run: RunState, paradaId: string): RunResult {
  const target = eligibleStops(run).find((x) => x.parada.id === paradaId);
  if (!target) return fail("PARADA_NO_CONECTADA", `${paradaId} no es elegible desde aquí`);
  const ev: RunEvent[] = [];
  // Mal encuentro de la marcha nocturna: R2 (la lista está vacía en R1).
  let r = advanceClock(ctx, run, marchMinutes(ctx, run, target.base), "marcha", ev);
  r = { ...r, marchaSiguiente: 1 };
  for (const e of relicEffects(ctx, r)) {
    if (e.kind !== "herirPorMarcha") continue;
    for (const u of [...r.compania].sort(byKey))
      r = healFraction(ctx, r, u.key, -e.fraccion, "marcha", ev);
  }
  r = enterStop(ctx, r, target.parada, ev);
  return finish(r, ev);
}

function rest(ctx: SendaCtx, run: RunState, descanso: TipoDescanso): RunResult {
  if (!DESCANSOS.includes(descanso))
    return fail("OPCION_DESCONOCIDA", `descanso desconocido: ${String(descanso)}`);
  if (run.descansoUsado) return fail("DESCANSO_USADO", "ya se descansó en este tramo");
  const o = restOption(ctx, run, descanso);
  const acampada = descanso !== "alto" && !o.comoAlto;
  const enVigilia = inVigil(ctx, run);
  const ev: RunEvent[] = [];
  let r: RunState = { ...run, descansoUsado: true };
  if (o.pagado) r = addProvisiones(r, -o.coste.provisiones, "descanso", ev);
  // Mal encuentro de la acampada al raso: R2.
  r = advanceClock(ctx, r, o.hasta - r.reloj, "descanso", ev, { sinVigilia: acampada });
  if (o.pagado && o.cura > 0) {
    for (const u of [...r.compania].sort(byKey))
      r = healFraction(ctx, r, u.key, o.cura, "descanso", ev);
  }
  if (acampada) {
    r = { ...r, ultimaAcampada: o.hasta };
    if (enVigilia) ev.push({ tipo: "vigiliaTerminada", reloj: o.hasta });
  }
  ev.push({
    tipo: "descansoHecho",
    descanso,
    lugar: "raso",
    pagado: o.pagado,
    comoAlto: o.comoAlto,
    coste: o.pagado ? o.coste.provisiones : 0,
  });
  // Al terminar la vigilia desaparece su aflicción: los PV máximos pueden cambiar.
  return finish(clampAll(ctx, r, ev), ev);
}

function deploy(ctx: SendaCtx, run: RunState, unidades: readonly string[]): RunResult {
  const p = run.pendiente;
  if (p?.fase !== "despliegue") return fail("FASE_INCORRECTA", "no hay despliegue pendiente");
  const max = effectiveConfig(ctx, run.ascension).compania.despliegueMax;
  if (!Array.isArray(unidades) || unidades.length === 0)
    return fail("DESPLIEGUE_INVALIDO", "ninguna unidad");
  if (unidades.length > max) return fail("DESPLIEGUE_INVALIDO", `más de ${max} unidades`);
  if (new Set(unidades).size !== unidades.length)
    return fail("DESPLIEGUE_INVALIDO", "unidades repetidas");
  const unknown = unidades.find((k) => !unitOf(run, k));
  if (unknown !== undefined)
    return fail("DESPLIEGUE_INVALIDO", `unidad desconocida: ${String(unknown)}`);
  const casillas = autoCells(ctx, p.mapId, unidades.length);
  const r: RunState = {
    ...run,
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
    },
  };
  return finish(r, []);
}

function chooseLoot(
  ctx: SendaCtx,
  run: RunState,
  opcionId: string,
  unidad: string | undefined,
): RunResult {
  const p = run.pendiente;
  if (p?.fase !== "botin") return fail("FASE_INCORRECTA", "no hay botín pendiente");
  const o = p.opciones.find((x) => x.id === opcionId);
  if (!o) return fail("OPCION_DESCONOCIDA", `opción desconocida: ${opcionId}`);
  if (!o.disponible)
    return fail(o.motivo ?? "OPCION_DESCONOCIDA", `opción no disponible: ${opcionId}`);
  if (o.pideUnidad) {
    if (unidad === undefined) return fail("FALTA_UNIDAD", `la opción ${opcionId} pide una unidad`);
    if (!unitOf(run, unidad)) return fail("UNIDAD_DESCONOCIDA", `unidad desconocida: ${unidad}`);
    if (!validTargets(ctx, run, o).some((u) => u.key === unidad)) {
      return fail("OBJETIVO_INVALIDO", `la unidad ${unidad} no sirve para ${opcionId}`);
    }
  } else if (unidad !== undefined) {
    return fail("UNIDAD_DESCONOCIDA", `la opción ${opcionId} no pide unidad`);
  }
  const ev: RunEvent[] = [];
  let r = applyEffects(ctx, run, o.efectos, unidad, p.paradaId, o.id, "botin", ev);
  ev.push({ tipo: "botinElegido", paradaId: p.paradaId, opcionId: o.id });
  r = toAscensionOrMap(ctx, r, ev);
  return finish(r, ev);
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

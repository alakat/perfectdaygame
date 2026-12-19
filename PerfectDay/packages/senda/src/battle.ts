/**
 * Batallas de La Senda (ESP-009 §4.3 y §4.6): preparación con la compañía y la luz de `pendiente`, juego sin
 * interfaz (`playBattle`, el único bucle de batalla) y resolución. No toca el núcleo de reglas: todo entra por
 * `attrs` y por los PV iniciales. DEC-056, DEC-059; v2: tramos de batalla (DEC-065), participación y experiencia
 * (DEC-066), asaltos de una plantilla (DEC-068), plazas (DEC-069) y muerte permanente (DEC-080).
 */
import type { Catalog, DespliegueRival, GameMap, Side } from "@perfectday/content";
import { maxPvFor } from "@perfectday/content";
import { chooseIntent, profileById, type Evaluator } from "@perfectday/ai";
import { autoDeploy, deployableCells } from "@perfectday/protocol";
import {
  advance,
  applyAll,
  aurasAt,
  createRng,
  initMatch,
  rollRankAttrs,
  step,
  type ArmyInput,
  type DomainEvent,
  type MatchState,
  type UnitState,
} from "@perfectday/rules-core";
import { companyAttrs, rivalAttrs, unitMaxPv } from "./attrs";
import { battleStretches, effectiveConfig, relicEffects } from "./clock";
import {
  addExperiencia,
  addProvisiones,
  advanceClock,
  byKey,
  clampAll,
  healFraction,
  addScar,
  blocksScars,
  closeDay,
  closeDays,
  initialPv,
  unitOf,
  updateUnit,
} from "./core";
import { curses, loseRelic, removeAffliction, rivalTeachings } from "./effects";
import { assaultDef } from "./rival";
import { dayOf, reinforcedPv, rivalLifeFactor } from "./refuerzo"; // DEC-097
import { deployPending, lootOffer } from "./stops";
import { battleReward, scarsFull } from "./prevision"; // Ola 6, A-05 y A-16
import { battleUnitId, runCatalog, sentenceVariantId, validateOnce, withSentence } from "./catalog";
import { pick, rngFor, subSeed } from "./rng";
import {
  fail,
  type BattleSetup,
  type RunEvent,
  type RunResult,
  type RunState,
  type SendaCtx,
} from "./types";

/** Constante de DEC-044 (no es un número de balance): valor de una baja para la unidad más valiosa. */
const VALOR_BAJA = 100;

type Cell = readonly [number, number];

/**
 * Casillas del despliegue rival de un asalto (ESP-012 §4.4, regla 10; DEC-068). El rival es el bando B. "zona":
 * autoDeploy como en v1. "flancos": las dos filas extremas del tablero, lo más cerca posible de la zona del jugador
 * sin entrar en ella. "dosBordes": la mitad en su zona y la otra mitad junto al borde opuesto (el del jugador), fuera
 * de su zona. "adelantado": la columna libre más cercana al centro desde su zona. Siempre casillas transitables,
 * libres y distintas; si no caben, se completa con "zona". Determinista: solo ordena casillas.
 */
export function rivalDeployment(
  catalog: Catalog,
  map: GameMap,
  despliegue: DespliegueRival,
  n: number,
): Cell[] {
  if (despliegue === "zona" || n === 0) return autoDeploy(catalog, map, "B", n);
  const zona = autoDeploy(
    catalog,
    map,
    "B",
    Math.min(n, deployableCells(catalog, map, "B").length),
  );
  const key = (c: Cell) => `${c[0]},${c[1]}`;
  const enA = new Set(map.deployZones.A.map(key));
  const enB = new Set(map.deployZones.B.map(key));
  const libres: Cell[] = [];
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      const t = map.terrain[y]?.[x];
      if (t !== undefined && catalog.terrains[t]?.passable === true && !enA.has(`${x},${y}`))
        libres.push([x, y]);
    }
  }
  const distA = (c: Cell) =>
    Math.min(...map.deployZones.A.map((a) => Math.abs(a[0] - c[0]) + Math.abs(a[1] - c[1])));
  const cy = (map.height - 1) / 2;
  const cx = (map.width - 1) / 2;
  const bx =
    map.deployZones.B.reduce((s, c) => s + c[0], 0) / Math.max(1, map.deployZones.B.length);
  let elegidas: Cell[];
  if (despliegue === "flancos") {
    elegidas = libres
      .filter((c) => c[1] === 0 || c[1] === map.height - 1)
      .sort((p, q) => distA(p) - distA(q) || p[1] - q[1] || p[0] - q[0])
      .slice(0, n);
  } else if (despliegue === "dosBordes") {
    const enZona = Math.ceil(n / 2);
    const propias = zona.slice(0, enZona);
    const usadas = new Set(propias.map(key));
    const opuesto = libres
      .filter((c) => !enB.has(key(c)) && !usadas.has(key(c)))
      .sort(
        (p, q) =>
          distA(p) - distA(q) ||
          Math.abs(p[1] - cy) - Math.abs(q[1] - cy) ||
          p[1] - q[1] ||
          p[0] - q[0],
      )
      .slice(0, n - propias.length);
    elegidas = [...propias, ...opuesto];
  } else {
    // "adelantado": columnas desde el centro hacia la zona propia; dentro de la columna, desde el centro.
    const lado = Math.sign(bx - cx) || 1;
    elegidas = libres
      .filter((c) => (c[0] - cx) * lado >= 0)
      .sort(
        (p, q) =>
          Math.abs(p[0] - cx) - Math.abs(q[0] - cx) ||
          Math.abs(p[1] - cy) - Math.abs(q[1] - cy) ||
          p[1] - q[1] ||
          p[0] - q[0],
      )
      .slice(0, n);
  }
  // Si no caben, se completa con la zona propia.
  const usadas = new Set(elegidas.map(key));
  for (const c of autoDeploy(catalog, map, "B", deployableCells(catalog, map, "B").length)) {
    if (elegidas.length >= n) break;
    if (!usadas.has(key(c))) {
      elegidas.push(c);
      usadas.add(key(c));
    }
  }
  return elegidas;
}

/** Prepara la batalla de la fase "batalla". Fuera de ella lanza: es un error de programación. */
export function battleSetup(ctx: SendaCtx, run: RunState): BattleSetup {
  const p = run.pendiente;
  if (run.fase !== "batalla" || p?.fase !== "batalla") {
    throw new Error(`battleSetup: la senda está en fase ${run.fase}, no en batalla`);
  }
  const config = effectiveConfig(ctx, run.ascension);
  const map = ctx.maps.find((m) => m.id === p.mapId);
  if (!map) throw new Error(`battleSetup: mapa desconocido ${p.mapId}`);
  const asaltoP = p.rival.asaltos[p.asalto - 1];
  const asaltoRival = asaltoP?.units ?? [];
  // Las portadoras de «Sentencia» usan una variante con el hechizo (ESP-012 §4.4, regla 11).
  const conSentencia = asaltoRival.filter((x) => x.sentencia).map((x) => x.unitId);
  const catalog = withSentence(
    runCatalog(ctx, run, p.luz),
    config.rivales.sentencia.spellId,
    conSentencia,
  );
  // DEC-057: el catálogo derivado se valida antes de usarse; si no vale es un error de datos o de programación.
  // El catálogo de rivales sin derivar se valida una vez por contexto (también en createRun).
  const v = validateOnce(catalog);
  if (!v.ok) throw new Error(`battleSetup: catálogo derivado no válido: ${v.errors.join("; ")}`);
  // DEC-097: factor de vida de los rivales por el día en que empieza la batalla.
  const refuerzoVida = rivalLifeFactor(config, dayOf(config, p.reloj), p.tipo);
  const pvIniciales: Record<string, number> = {};
  const pmIniciales: Record<string, number> = {};
  const unidades: Record<string, string> = {};
  const unitsA = p.desplegadas.map((key, i) => {
    const u = unitOf(run, key);
    if (!u) throw new Error(`battleSetup: unidad desconocida ${key}`);
    const id = `A${i + 1}`;
    unidades[id] = key;
    pvIniciales[id] = initialPv(ctx, run, u, p.modificador);
    const pm = p.pmCompania?.[key];
    if (pm !== undefined) pmIniciales[id] = pm;
    const attrs = companyAttrs(ctx, run, u, {
      luz: p.luz,
      modificador: p.modificador,
    }).attrs;
    const pos = p.casillas[i];
    if (!pos) throw new Error(`battleSetup: falta la casilla de ${key}`);
    return { unitId: battleUnitId(u), rank: u.rank, pos, attrs };
  });
  const posB = rivalDeployment(catalog, map, asaltoP?.despliegue ?? "zona", asaltoRival.length);
  const asaltoDef = assaultDef(config, p.rival.plantillaId, p.asalto);
  const mod = p.modificador ? config.modificadores.find((m) => m.id === p.modificador) : undefined;
  const unitsB = asaltoRival.map((x, i) => {
    const semilla =
      p.asalto === 1
        ? subSeed(run.seed, "atributos-rival", p.paradaId, i)
        : subSeed(run.seed, "atributos-rival", p.paradaId, i, p.asalto);
    const base = rollRankAttrs(catalog, x.unitId, x.rank, createRng(semilla)).attrs;
    const attrs = rivalAttrs(
      ctx,
      run,
      x.unitId,
      base,
      p.luz,
      p.modificador,
      asaltoDef?.ajustes ?? [],
    ).attrs;
    // DEC-097: el refuerzo diario sube los PV máximos de la unidad rival; lo demás parte de ahí.
    const maxPv = reinforcedPv(maxPvFor(catalog.rules, attrs.VIT), refuerzoVida);
    let pv = maxPv;
    for (const e of mod?.efectos ?? []) {
      if (e.kind === "pvInicial" && e.bando !== "compania")
        pv = Math.max(1, Math.round(pv * e.factor));
    }
    // Supervivientes del asalto anterior (arrastraSupervivientes): entran con sus PV (ESP-012 §4.4, regla 8).
    const arrastrado = p.pvRival?.[String(i)];
    pvIniciales[`B${i + 1}`] = arrastrado !== undefined ? Math.min(pv, arrastrado) : pv;
    return {
      unitId:
        x.sentencia && catalog.units[sentenceVariantId(x.unitId)]
          ? sentenceVariantId(x.unitId)
          : x.unitId,
      rank: x.rank,
      pos: posB[i] as readonly [number, number],
      attrs,
      ...(refuerzoVida === 1 ? {} : { maxPv }),
    };
  });
  const armies: ArmyInput[] = [
    { side: "A", units: unitsA },
    { side: "B", units: unitsB },
  ];
  return {
    paradaId: p.paradaId,
    asalto: p.asalto,
    asaltos: p.asaltos,
    plantillaId: p.rival.plantillaId,
    pmIniciales,
    map,
    catalog,
    armies,
    // DEC-058: la subsemilla de la batalla gana el número de asalto.
    seed: subSeed(run.seed, "batalla", p.paradaId, p.asalto),
    rival: { name: p.rival.name, profileId: p.rival.profileId, presupuesto: p.rival.presupuesto },
    modificador: p.modificador,
    reloj: p.reloj,
    luz: p.luz,
    pvIniciales,
    unidades,
    participaApoyo: config.experiencia.participaApoyo,
  };
}

/**
 * Fija los PV iniciales de todas las unidades (modelo de applyPuzzlePv, DEC-050) y los PM arrastrados entre asaltos
 * (ESP-012 §4.4, regla 8). Para LocalConnection.prepare.
 */
export function applyInitialPv(state: MatchState, setup: BattleSetup): MatchState {
  const units: Record<string, UnitState> = { ...state.units };
  for (const [id, pv] of Object.entries(setup.pvIniciales)) {
    const u = units[id];
    if (!u) continue;
    const v = Math.max(1, Math.min(u.maxPv, pv));
    units[id] = { ...u, damage: u.maxPv - v };
  }
  for (const [id, pm] of Object.entries(setup.pmIniciales)) {
    const u = units[id];
    if (!u) continue;
    units[id] = { ...u, pm: Math.max(0, Math.min(u.pm, pm)) };
  }
  return { ...state, units };
}

/** Juega una batalla entera sin interfaz (ESP-009 §4.3). Corta con atascada: true sin lanzar. */
export function playBattle(
  _ctx: SendaCtx,
  setup: BattleSetup,
  opts: { maxEvents?: number; evaluatorsA?: readonly Evaluator[] } = {},
): {
  readonly state: MatchState;
  readonly events: readonly DomainEvent[];
  readonly atascada: boolean;
} {
  const maxEvents = opts.maxEvents ?? 10_000;
  const evals: Record<Side, readonly Evaluator[]> = {
    A: opts.evaluatorsA ?? profileById("equilibrada").evaluators,
    B: profileById(setup.rival.profileId).evaluators,
  };
  const init = initMatch(setup.catalog, setup.map, setup.armies, setup.seed);
  const events: DomainEvent[] = [...init.events];
  let state = applyInitialPv(init.state, setup);
  const first = advance(state, setup.catalog);
  events.push(...first);
  state = applyAll(state, first);
  let atascada = false;
  while (state.status === "playing") {
    if (events.length > maxEvents) {
      atascada = true;
      break;
    }
    try {
      const side = state.active ? state.units[state.active.unitId]?.side : undefined;
      const intent = chooseIntent(state, setup.catalog, evals[side ?? "A"]);
      const r = step(state, intent, setup.catalog);
      if (!r.ok) {
        atascada = true;
        break;
      }
      events.push(...r.events);
      state = r.state;
    } catch {
      atascada = true;
      break;
    }
  }
  return { state, events, atascada: atascada || state.status !== "ended" };
}

interface Report {
  readonly value: number;
  readonly kills: number;
}

/** Valor por unidad con la regla de battleReport() del cliente (DEC-044). */
function reportOf(
  events: readonly DomainEvent[],
): Map<string, Report & { dealt: number; healing: number }> {
  const acc = new Map<string, { dealt: number; healing: number; kills: number; value: number }>();
  const of = (id: string) => {
    let a = acc.get(id);
    if (!a) acc.set(id, (a = { dealt: 0, healing: 0, kills: 0, value: 0 }));
    return a;
  };
  const lastHitBy = new Map<string, string>();
  const stateSource = new Map<string, string>();
  const damage = (src: string | undefined, target: string, pv: number) => {
    of(target);
    if (src === undefined) return;
    of(src).dealt += pv;
    lastHitBy.set(target, src);
  };
  for (const e of events) {
    switch (e.type) {
      case "AttackResolved":
      case "CounterAttackResolved":
        if (e.damage > 0) damage(e.attackerId, e.defenderId, e.damage);
        else lastHitBy.set(e.defenderId, e.attackerId);
        break;
      case "SpellEffectResolved":
        if (e.damageDelta > 0) damage(e.casterId, e.targetId, e.damageDelta);
        else if (e.damageDelta < 0) of(e.casterId).healing += -e.damageDelta;
        else if (e.effect === "applyState" && e.casterId !== e.targetId)
          lastHitBy.set(e.targetId, e.casterId);
        break;
      case "StateApplied": {
        const s = lastHitBy.get(e.targetId);
        if (s !== undefined) stateSource.set(e.instanceId, s);
        break;
      }
      case "StateTicked": {
        const s = stateSource.get(e.instanceId);
        if (e.damageDelta > 0) damage(s, e.targetId, e.damageDelta);
        else if (e.damageDelta < 0 && s !== undefined) of(s).healing += -e.damageDelta;
        break;
      }
      case "UnitDied": {
        const k = lastHitBy.get(e.unitId);
        if (k !== undefined && k !== e.unitId) of(k).kills += 1;
        break;
      }
      default:
        break;
    }
  }
  for (const a of acc.values()) a.value = a.dealt + a.healing + VALOR_BAJA * a.kills;
  return acc;
}

/** Unidad más valiosa de un bando (id de partida): la regla de battleReport() del cliente (DEC-044). */
export function mostValuable(
  events: readonly DomainEvent[],
  state: MatchState,
  side: "A" | "B",
): string | null {
  const rep = reportOf(events);
  let best: { id: string; value: number; kills: number } | null = null;
  for (const id of state.unitOrder) {
    const u = state.units[id];
    if (!u || u.side !== side) continue;
    const a = rep.get(id) ?? { value: 0, kills: 0 };
    if (a.value <= 0) continue;
    if (!best || a.value > best.value || (a.value === best.value && a.kills > best.kills)) {
      best = { id, value: a.value, kills: a.kills };
    }
  }
  return best?.id ?? null;
}

/**
 * Claves de RunUnit que han participado en un asalto según sus eventos de dominio (ESP-012 §4.4, regla 4;
 * DEC-066): origen de un ataque o contraataque, lanzadora de un hechizo, u objetivo de un ataque o hechizo del
 * bando B. Moverse, esperar o tener un aura no cuenta. Ordenadas por key.
 */
export function participants(
  setup: BattleSetup,
  events: readonly DomainEvent[],
): readonly string[] {
  const keyOf = (id: string): string | undefined => setup.unidades[id];
  const esB = (id: string): boolean => keyOf(id) === undefined;
  const out = new Set<string>();
  const add = (id: string) => {
    const k = keyOf(id);
    if (k !== undefined) out.add(k);
  };
  const apoyos = setup.participaApoyo === true ? supportTracker(setup) : null;
  for (const e of events) {
    if (e.type === "AttackResolved" || e.type === "CounterAttackResolved") {
      add(e.attackerId);
      if (esB(e.attackerId)) {
        add(e.defenderId);
        apoyos?.cubren(e.defenderId).forEach(add);
      }
    } else if (e.type === "SpellEffectResolved") {
      add(e.casterId);
      if (esB(e.casterId)) {
        add(e.targetId);
        if (e.effect === "damage") apoyos?.cubren(e.targetId).forEach(add);
      }
    }
    apoyos?.aplica(e);
  }
  return [...out].sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));
}

/**
 * Ola 6, A-15: unidades de la compañía (keys, ordenadas) que ya cuentan como participantes en la parada de la fase
 * «batalla»: las de los asaltos anteriores más las de esta partida según `participants`. Es lo que cobra experiencia
 * al ganar; la interfaz lo marca durante la batalla.
 */
export function battleParticipants(
  run: RunState,
  setup: BattleSetup,
  events: readonly DomainEvent[],
): readonly string[] {
  const previas = run.pendiente?.fase === "batalla" ? run.pendiente.participantes : [];
  return [...new Set([...previas, ...participants(setup, events)])].sort(
    (a, b) => Number(a.slice(1)) - Number(b.slice(1)),
  );
}

/**
 * Posiciones y bajas del bando A reconstruidas con los eventos (N3-02; ESP-012 §4.4, regla 4): solo `UnitDeployed`,
 * `UnitMoved` y `UnitDied`, sin aplicar el resto. `cubren(id)` da los ids de partida de las aliadas vivas cuyo apoyo
 * defensivo cubre la casilla de `id` en ese momento, con `aurasAt` de rules-core (solo lectura); la atacada no se
 * cubre a sí misma. Si ninguna unidad del bando A lleva un apoyo defensivo, no reconstruye nada.
 */
function supportTracker(setup: BattleSetup): {
  readonly cubren: (id: string) => readonly string[];
  readonly aplica: (e: DomainEvent) => void;
} | null {
  const { catalog } = setup;
  const conApoyo = (setup.armies.find((a) => a.side === "A")?.units ?? []).some((u) => {
    const sid = catalog.units[u.unitId]?.supportId;
    return sid !== undefined && catalog.supports[sid]?.order === "defensive";
  });
  if (!conApoyo) return null;
  const units: Record<string, UnitState> = {};
  const unitOrder: string[] = [];
  // aurasAt solo lee `unitOrder`, `units` (id, bando, unidad, casilla y si vive) y `map`.
  const estado = { units, unitOrder, map: setup.map } as unknown as MatchState;
  return {
    cubren: (id) => {
      const u = units[id];
      if (!u || u.side !== "A") return [];
      return aurasAt(estado, catalog, u.pos, "A", "defense", id).map((a) => a.providerId);
    },
    aplica: (e) => {
      if (e.type === "UnitDeployed") {
        if (!units[e.unit.id]) unitOrder.push(e.unit.id);
        units[e.unit.id] = {
          id: e.unit.id,
          side: e.unit.side,
          unitId: e.unit.unitId,
          pos: e.unit.pos,
          alive: true,
        } as unknown as UnitState;
      } else if (e.type === "UnitMoved") {
        const u = units[e.unitId];
        if (u) units[e.unitId] = { ...u, pos: e.to };
      } else if (e.type === "UnitDied") {
        const u = units[e.unitId];
        if (u) units[e.unitId] = { ...u, alive: false };
      }
    },
  };
}

/** Resuelve la batalla de la fase "batalla" con el resultado de la partida (ESP-009 §4.6, ESP-012 §4.4). */
export function resolveBattle(
  ctx: SendaCtx,
  run: RunState,
  outcome: { state: MatchState; events: readonly DomainEvent[] },
): RunResult {
  const p = run.pendiente;
  if (run.fase === "fin") return fail("SENDA_TERMINADA", "la senda ya ha terminado");
  if (run.fase !== "batalla" || p?.fase !== "batalla") {
    return fail("FASE_INCORRECTA", `no hay batalla en curso (fase ${run.fase})`);
  }
  const setup = battleSetup(ctx, run);
  if (outcome.state.seed !== setup.seed) {
    return fail("BATALLA_AJENA", "el resultado no es de la batalla de esta parada");
  }
  const config = effectiveConfig(ctx, run.ascension);
  const { state, events } = outcome;
  const ganada = state.status === "ended" && state.winner === "A";
  const motivo =
    state.status !== "ended"
      ? "atascada"
      : state.winner === "A"
        ? "victoria"
        : state.winner === null
          ? "empate"
          : "derrota";
  const ut = Math.round(state.time) + p.utPrevias;
  const mvpId = mostValuable(events, state, "A");
  const mvpKey = mvpId ? (setup.unidades[mvpId] ?? null) : null;
  const participantes = battleParticipants(run, setup, events); // A-15 (ola 6): la misma que ve la interfaz
  // Asalto ganado que no es el último: relevo, sin botín, cura ni experiencia (ESP-012 §4.4, reglas 3 y 8).
  if (ganada && p.asalto < p.asaltos) return nextAssault(ctx, run, setup, outcome, participantes);
  // DEC-065: una sola conversión de UT a tramos por parada, al ganar (la derrota no avanza el reloj).
  const tramos = ganada ? battleStretches(ctx, run, ut) : 0;
  const ev: RunEvent[] = [
    {
      tipo: "batallaResuelta",
      paradaId: p.paradaId,
      ganada,
      motivo,
      ut,
      rival: p.rival.name,
      masValiosa: mvpKey,
      reloj: p.reloj,
      luz: p.luz,
      tramos,
      asaltos: p.asaltos,
      plantillaId: p.rival.plantillaId,
      unidadesRival: p.rival.asaltos.reduce((s, a) => s + a.units.length, 0),
      participantes,
    },
  ];
  let r: RunState = run;
  if (!ganada) {
    // Regla cerrada 11: una batalla no ganada termina la senda en los dos modos.
    ev.push({ tipo: "sendaTerminada", resultado: "derrota", paradaId: p.paradaId });
    return finish({ ...r, fase: "fin", resultado: "derrota", pendiente: null }, ev);
  }

  // 1. Día en curso: la batalla cuenta para el día en que empezó.
  r = { ...r, diaEnCurso: { ...r.diaEnCurso, batallas: r.diaEnCurso.batallas + 1 } };
  // 2. Reloj. El cierre de día va en el paso 10.
  r = advanceClock(ctx, r, tramos, "batalla", ev, { sinCierre: true });

  // 3 a 5. Heridas; caídas (modo clásico) o muertes (muerte permanente).
  const rep = reportOf(events);
  const relics = relicEffects(ctx, r);
  const retornos = relics.flatMap((e) => (e.kind === "pvRetorno" ? [e.fraccion] : []));
  const pvRetorno = retornos.length > 0 ? Math.min(...retornos) : config.caidas.pvRetorno;
  // Orden de las bajas: primero las caídas de asaltos anteriores (bloqueadas), después las de este asalto en el orden
  // de sus UnitDied; las que no tengan evento, por key.
  const ordenMuerte = new Map<string, number>();
  events.forEach((e, i) => {
    if (e.type === "UnitDied" && !ordenMuerte.has(e.unitId)) ordenMuerte.set(e.unitId, i);
  });
  const desplegadas = new Set(Object.values(setup.unidades));
  const previas = p.bloqueadas.filter((k) => !desplegadas.has(k) && unitOf(r, k));
  const caidasIds = Object.keys(setup.unidades)
    .filter((mid) => state.units[mid] && !state.units[mid]?.alive)
    .sort(
      (a, b) =>
        (ordenMuerte.get(a) ?? Infinity) - (ordenMuerte.get(b) ?? Infinity) ||
        Number(a.slice(1)) - Number(b.slice(1)),
    );
  const primera = previas[0] ?? setup.unidades[caidasIds[0] ?? ""];
  const salvada =
    r.muertePermanente && relics.some((e) => e.kind === "ultimoAliento") ? primera : undefined;
  const cobran = new Set<string>();
  // Fuera de la partida de este asalto (id null): las caídas de asaltos anteriores, que cayeron con los PV que tenían,
  // y las participantes de asaltos anteriores que siguen vivas, con sus PV.
  const vivasPrevias = p.participantes.filter(
    (k) => !desplegadas.has(k) && !p.bloqueadas.includes(k) && unitOf(r, k),
  );
  const filas: { readonly mid: string | null; readonly key: string; readonly viva: boolean }[] = [
    ...previas.map((key) => ({ mid: null, key, viva: false })),
    ...vivasPrevias.map((key) => ({ mid: null, key, viva: true })),
    ...Object.entries(setup.unidades).map(([mid, key]) => ({ mid, key, viva: false })),
  ];
  for (const { mid, key, viva } of filas) {
    const u = unitOf(r, key);
    const enPartida = mid !== null ? state.units[mid] : undefined;
    if (!u || (mid !== null && !enPartida)) continue;
    const mu = enPartida ?? { alive: viva, maxPv: u.pv, damage: viva ? 0 : u.pv };
    r = updateUnit(r, key, (x) => ({
      ...x,
      historial: {
        ...x.historial,
        batallas: x.historial.batallas + 1,
        bajas: x.historial.bajas + (mid !== null ? (rep.get(mid)?.kills ?? 0) : 0),
        masValiosa: x.historial.masValiosa + (mid !== null && mid === mvpId ? 1 : 0),
      },
    }));
    if (mu.alive || key === salvada) {
      cobran.add(key);
      const pv = mu.alive ? Math.min(unitMaxPv(ctx, r, key), mu.maxPv - mu.damage) : 1;
      if (pv !== u.pv) {
        const nuevo = Math.max(1, pv);
        ev.push({
          tipo: "pvCambiados",
          unidad: key,
          delta: nuevo - u.pv,
          pv: nuevo,
          causa: "batalla",
        });
        r = updateUnit(r, key, (x) => ({ ...x, pv: nuevo }));
      }
      continue;
    }
    r = { ...r, diaEnCurso: { ...r.diaEnCurso, bajas: r.diaEnCurso.bajas + 1 } };
    if (r.muertePermanente) {
      // ESP-012 §4.4, regla 7: muere con su estado en el momento de morir; la plaza se conserva.
      const actual = unitOf(r, key) ?? u;
      ev.push({
        tipo: "unidadMuerta",
        unidad: key,
        nombre: actual.nombre,
        paradaId: p.paradaId,
        causa: "muertePermanente",
      });
      r = {
        ...r,
        compania: r.compania.filter((x) => x.key !== key),
        muertas: [...r.muertas, { ...actual, pv: 0 }],
      };
      continue;
    }
    const inicio = (mid !== null ? setup.pvIniciales[mid] : undefined) ?? u.pv;
    const malherida = inicio < config.caidas.umbralMalherida * unitMaxPv(ctx, r, key);
    r = updateUnit(r, key, (x) => ({
      ...x,
      historial: { ...x.historial, caidas: x.historial.caidas + 1 },
    }));
    if (malherida) {
      const actual = unitOf(r, key) ?? u;
      const llenas = scarsFull(ctx, r, actual.cicatrices.length);
      // DEC-149: con `sinCicatrices`, las cicatrices llenas no matan: la siguiente cicatriz no se aplica.
      const protegida = llenas && blocksScars(ctx, r);
      if (llenas && !protegida) {
        ev.push({ tipo: "unidadCaida", unidad: key, pv: 0, malherida });
        ev.push({
          tipo: "unidadMuerta",
          unidad: key,
          nombre: actual.nombre,
          paradaId: p.paradaId,
          causa: "cicatrices",
        });
        r = {
          ...r,
          compania: r.compania.filter((x) => x.key !== key),
          muertas: [...r.muertas, { ...actual, pv: 0 }],
        };
        continue;
      }
      if (!protegida) r = addScar(ctx, r, key, p.paradaId, ev);
    }
    // P-11: en el modo clásico las caídas que participaron cobran experiencia.
    cobran.add(key);
    const pv = Math.max(1, Math.round(pvRetorno * unitMaxPv(ctx, r, key)));
    const antes = unitOf(r, key)?.pv ?? 0;
    ev.push({ tipo: "unidadCaida", unidad: key, pv, malherida });
    if (pv !== antes)
      ev.push({ tipo: "pvCambiados", unidad: key, delta: pv - antes, pv, causa: "batalla" });
    r = updateUnit(r, key, (x) => ({ ...x, pv }));
  }
  r = clampAll(ctx, r, ev);

  // 6. Experiencia (ESP-012 §4.4, regla 5): solo las participantes que siguen en la compañía.
  const masValiosa =
    relics.reduce<number | null>(
      (acc, e) => (e.kind === "experienciaMasValiosa" ? e.cantidad : acc),
      null,
    ) ?? config.experiencia.masValiosa;
  for (const key of participantes) {
    if (!cobran.has(key)) continue;
    r = addExperiencia(ctx, r, key, config.experiencia.porBatalla, "batalla", ev);
    if (key === mvpKey) r = addExperiencia(ctx, r, key, masValiosa, "masValiosa", ev);
    if (p.tipo === "elite") r = addExperiencia(ctx, r, key, config.experiencia.elite, "elite", ev);
    if (p.tipo === "jefe") r = addExperiencia(ctx, r, key, config.experiencia.jefe, "jefe", ev);
  }

  // 7. Provisiones: tipo de parada + rapidez + reliquias y, de noche, el botín nocturno (ESP-010 §2.5, DEC-071).
  // Ola 6, A-05: la fórmula es `battleReward`, la misma que da la previsión antes y durante la batalla.
  const premio = battleReward(ctx, r, p.tipo, p.luz, ut);
  // A-04: desglose de la recompensa (tipo de parada, rapidez, reliquias y botín nocturno) para «Tras la batalla».
  ev.push({ tipo: "recompensaBatalla", paradaId: p.paradaId, tipoParada: p.tipo, ...premio });
  r = addProvisiones(r, premio.total, "batalla", ev);

  // 8. Curas tras la batalla.
  const curas = relics.flatMap((x) => (x.kind === "curaTrasBatalla" ? [x.fraccion] : []));
  if (p.tipo === "jefe") curas.push(config.recompensaJefe.cura);
  for (const f of curas) {
    for (const u of [...r.compania].sort(byKey)) r = healFraction(ctx, r, u.key, f, "cura", ev);
  }
  // DEC-141: `quitaAfliccionTrasBatalla` quita `cantidad` aflicciones, cada una a una unidad al azar que aún tenga.
  const rngCura = rngFor(r.seed, "reliquia", p.paradaId, "quitaAfliccion");
  for (const e of relics) {
    if (e.kind !== "quitaAfliccionTrasBatalla") continue;
    for (let k = 0; k < e.cantidad; k++) {
      const afligidas = [...r.compania].filter((u) => u.aflicciones.length > 0).sort(byKey);
      if (afligidas.length === 0) break;
      r = removeAffliction(ctx, r, pick(afligidas, rngCura).key, undefined, "reliquia", ev);
    }
  }
  if (p.tipo === "jefe") {
    for (let k = 0; k < config.recompensaJefe.quitaMaldiciones; k++) {
      const vieja = curses(ctx, r)[0];
      if (vieja !== undefined) r = loseRelic(ctx, r, vieja, "jefe", ev);
    }
  }

  // 9. Aflicciones: cada batalla ganada resta 1 a todas, desplegada o no la unidad.
  for (const u of [...r.compania].sort(byKey)) {
    for (const a of u.aflicciones) {
      if (a.restantes <= 1) r = removeAffliction(ctx, r, u.key, a.id, "tiempo", ev);
    }
    r = updateUnit(r, u.key, (x) => ({
      ...x,
      aflicciones: x.aflicciones.map((a) => ({ ...a, restantes: a.restantes - 1 })),
    }));
  }
  r = clampAll(ctx, r, ev);

  // 10. Cierre de día, por si el paso 2 cruzó un alba.
  r = closeDays(ctx, r, ev);

  // 10b. Enseñanzas de rival vistas (ESP-012 §4.4, regla 13): las enseñables que llevaba el rival de la parada.
  const candidatas = rivalTeachings(ctx, r, p.rival);
  const nuevas = candidatas.map((x) => x.id).filter((id) => !r.ensenanzasVistas.includes(id));
  if (nuevas.length > 0) r = { ...r, ensenanzasVistas: [...r.ensenanzasVistas, ...nuevas] };

  // 11. Fin de la senda o botín.
  const parada = r.paradas[p.paradaId];
  if (parada?.tipo === "jefe" && parada.acto === config.actos.length) {
    r = closeDay(ctx, r, ev, false);
    ev.push({ tipo: "sendaTerminada", resultado: "victoria", paradaId: p.paradaId });
    return finish({ ...r, fase: "fin", resultado: "victoria", pendiente: null }, ev);
  }
  // El botín se ofrece con `participantes` ya en la fase: la opción «Experiencia» solo las admite a ellas.
  const enBotin: RunState = {
    ...r,
    fase: "botin",
    malosEncuentrosActo: p.tipo === "jefe" ? 0 : r.malosEncuentrosActo,
    curacionesActo: p.tipo === "jefe" ? 0 : (r.curacionesActo ?? 0), // DEC-124: el límite es por acto
    pendiente: { fase: "botin", paradaId: p.paradaId, origen: p.tipo, opciones: [], participantes },
  };
  const opciones = lootOffer(ctx, enBotin, p.paradaId, p.tipo, candidatas);
  return finish(
    {
      ...enBotin,
      pendiente: { fase: "botin", paradaId: p.paradaId, origen: p.tipo, opciones, participantes },
    },
    ev,
  );
}

/**
 * Relevo tras ganar un asalto que no es el último (ESP-012 §4.4, reglas 3 y 8; DEC-068): las propias conservan PV y
 * PM, las caídas pasan a `bloqueadas`, las UT se acumulan en `utPrevias` y las rivales vivas entran en el asalto
 * siguiente con sus PV si este arrastra supervivientes. Sin unidades para el siguiente asalto, derrota.
 */
function nextAssault(
  ctx: SendaCtx,
  run: RunState,
  setup: BattleSetup,
  outcome: { state: MatchState; events: readonly DomainEvent[] },
  participantes: readonly string[],
): RunResult {
  const p = run.pendiente;
  if (p?.fase !== "batalla") return fail("FASE_INCORRECTA", "no hay batalla en curso");
  const config = effectiveConfig(ctx, run.ascension);
  const { state } = outcome;
  const ut = Math.round(state.time);
  const ev: RunEvent[] = [{ tipo: "asaltoResuelto", paradaId: p.paradaId, asalto: p.asalto, ut }];
  let r: RunState = run;
  const caidas: string[] = [];
  const pmCompania: Record<string, number> = { ...(p.pmCompania ?? {}) };
  for (const [mid, key] of Object.entries(setup.unidades)) {
    const mu = state.units[mid];
    const u = unitOf(r, key);
    if (!mu || !u) continue;
    if (!mu.alive) {
      caidas.push(key);
      continue;
    }
    const pv = Math.max(1, Math.min(unitMaxPv(ctx, r, key), mu.maxPv - mu.damage));
    if (pv !== u.pv) {
      ev.push({ tipo: "pvCambiados", unidad: key, delta: pv - u.pv, pv, causa: "batalla" });
      r = updateUnit(r, key, (x) => ({ ...x, pv }));
    }
    pmCompania[key] = mu.pm;
  }
  const porKey = (a: string, b: string) => Number(a.slice(1)) - Number(b.slice(1));
  const bloqueadas = [...new Set([...p.bloqueadas, ...caidas])].sort(porKey);
  const utPrevias = p.utPrevias + ut;
  if (!r.compania.some((u) => !bloqueadas.includes(u.key))) {
    ev.push({
      tipo: "batallaResuelta",
      paradaId: p.paradaId,
      ganada: false,
      motivo: "derrota",
      ut: utPrevias,
      rival: p.rival.name,
      masValiosa: null,
      reloj: p.reloj,
      luz: p.luz,
      tramos: 0,
      asaltos: p.asaltos,
      plantillaId: p.rival.plantillaId,
      unidadesRival: p.rival.asaltos.reduce((s, a) => s + a.units.length, 0),
      participantes,
    });
    ev.push({ tipo: "sendaTerminada", resultado: "derrota", paradaId: p.paradaId });
    return finish({ ...r, fase: "fin", resultado: "derrota", pendiente: null }, ev);
  }
  const siguiente = p.asalto + 1;
  let asaltos = p.rival.asaltos;
  let pvRival: Record<string, number> | null = null;
  const enCurso = p.rival.asaltos[p.asalto - 1]?.units ?? [];
  const prox = asaltos[siguiente - 1];
  if (prox && assaultDef(config, p.rival.plantillaId, siguiente)?.arrastraSupervivientes) {
    const vivas = enCurso.flatMap((x, i) => {
      const mu = state.units[`B${i + 1}`];
      return mu?.alive ? [{ x, pv: Math.max(1, mu.maxPv - mu.damage) }] : [];
    });
    if (vivas.length > 0) {
      asaltos = asaltos.map((a, i) =>
        i === siguiente - 1 ? { ...a, units: [...vivas.map((v) => v.x), ...a.units] } : a,
      );
      pvRival = Object.fromEntries(vivas.map((v, i) => [String(i), v.pv]));
    }
  }
  const pendiente = deployPending(
    ctx,
    r,
    {
      paradaId: p.paradaId,
      tipo: p.tipo,
      mapId: p.mapId,
      rival: { ...p.rival, asaltos },
      modificador: p.modificador,
      reloj: p.reloj,
      luz: p.luz,
    },
    {
      asalto: siguiente,
      asaltos: p.asaltos,
      bloqueadas,
      participantes,
      utPrevias,
      pvRival,
      pmCompania,
    },
  );
  return finish({ ...r, fase: "despliegue", pendiente }, ev);
}

const finish = (run: RunState, eventos: RunEvent[]): RunResult => ({
  ok: true,
  run: { ...run, cronica: [...run.cronica, ...eventos] },
  eventos,
});

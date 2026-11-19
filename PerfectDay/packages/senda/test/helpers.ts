/** Ayudas de los tests del carril N: sendas a medida, resultados de batalla fabricados y sendas al azar. */
import { initMatch, type DomainEvent, type MatchState } from "@perfectday/rules-core";
import {
  applyAction,
  applyInitialPv,
  battleSetup,
  createRun,
  legalActions,
  playBattle,
  resolveBattle,
  type RunAction,
  type RunState,
  type SendaConfig,
  type SendaCtx,
} from "../src";
import { mulberry32 } from "../src/rng";
import { clone } from "./support";

export function newRun(ctx: SendaCtx, seed = 1, companyId = "guardia"): RunState {
  const r = createRun(ctx, { seed, companyId });
  if (!r.ok) throw new Error(`${r.code}: ${r.message}`);
  return r.run;
}

export function act(ctx: SendaCtx, run: RunState, action: RunAction): RunState {
  const r = applyAction(ctx, run, action);
  if (!r.ok) throw new Error(`${JSON.stringify(action)} → ${r.code}: ${r.message}`);
  return r.run;
}

/** Contexto con una copia de la configuración modificada. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- los tests mutan la copia libremente
export function withConfig(ctx: SendaCtx, mutate: (c: Record<string, any>) => void): SendaCtx {
  const c = clone(ctx.config);
  mutate(c);
  return { ...ctx, config: c as SendaConfig };
}

/** Marcha a la primera parada elegible y despliega (todas las unidades o las indicadas). */
export function toBattle(ctx: SendaCtx, run: RunState, unidades?: readonly string[]): RunState {
  let r = run;
  if (r.fase === "mapa") {
    const a = legalActions(ctx, r).find((x) => x.type === "elegirParada");
    if (!a) throw new Error("sin parada elegible");
    r = act(ctx, r, a);
  }
  const keys = unidades ?? r.compania.map((u) => u.key).slice(0, ctx.config.compania.despliegueMax);
  return act(ctx, r, { type: "desplegar", unidades: keys });
}

/**
 * Resultado de batalla fabricado sobre la partida real de battleSetup: ganador, UT finales, unidades propias
 * eliminadas (por RunUnit.key) y PV finales de las vivas.
 */
export function fakeOutcome(
  ctx: SendaCtx,
  run: RunState,
  o: {
    winner: "A" | "B" | null;
    time: number;
    ended?: boolean;
    dead?: readonly string[];
    pv?: Readonly<Record<string, number>>;
    events?: readonly DomainEvent[];
  },
): { state: MatchState; events: readonly DomainEvent[] } {
  const setup = battleSetup(ctx, run);
  const init = initMatch(setup.catalog, setup.map, setup.armies, setup.seed);
  const s = applyInitialPv(init.state, setup);
  const byKey = Object.fromEntries(Object.entries(setup.unidades).map(([id, k]) => [k, id]));
  const units = { ...s.units };
  for (const [id, u] of Object.entries(units)) {
    if (u.side === "B" && o.winner === "A") units[id] = { ...u, alive: false, damage: u.maxPv };
  }
  for (const k of o.dead ?? []) {
    const id = byKey[k];
    const u = id ? units[id] : undefined;
    if (id && u) units[id] = { ...u, alive: false, damage: u.maxPv };
  }
  for (const [k, pv] of Object.entries(o.pv ?? {})) {
    const id = byKey[k];
    const u = id ? units[id] : undefined;
    if (id && u) units[id] = { ...u, damage: u.maxPv - pv };
  }
  const ended = o.ended ?? true;
  return {
    state: {
      ...s,
      units,
      time: o.time,
      status: ended ? "ended" : "playing",
      winner: ended ? o.winner : null,
      endReason: ended ? "fin" : null,
    },
    events: o.events ?? init.events,
  };
}

export function resolve(
  ctx: SendaCtx,
  run: RunState,
  outcome: { state: MatchState; events: readonly DomainEvent[] },
): RunState {
  const r = resolveBattle(ctx, run, outcome);
  if (!r.ok) throw new Error(`${r.code}: ${r.message}`);
  return r.run;
}

/** Gana la batalla en curso con un resultado fabricado (sin bajas propias). */
export const winFake = (ctx: SendaCtx, run: RunState, time = 50): RunState =>
  resolve(ctx, run, fakeOutcome(ctx, run, { winner: "A", time }));

/**
 * Juega una senda entera con acciones legales al azar (sin `abandonar`) y batallas con playBattle.
 * `onStep` recibe cada estado y las acciones legales que se le ofrecieron.
 */
export function randomRun(
  ctx: SendaCtx,
  seed: number,
  companyId: string,
  onStep?: (run: RunState, legales: readonly RunAction[], rand: () => number) => void,
  ganar = false,
): RunState {
  const rand = mulberry32(seed * 7919 + 13);
  let run = newRun(ctx, seed, companyId);
  for (let guard = 0; guard < 2000 && run.fase !== "fin"; guard++) {
    if (run.fase === "batalla" && ganar) {
      run = winFake(ctx, run, 40 + Math.floor(rand() * 60));
      continue;
    }
    if (run.fase === "batalla") {
      const b = playBattle(ctx, battleSetup(ctx, run));
      run = resolve(ctx, run, b);
      continue;
    }
    const legales = legalActions(ctx, run).filter((a) => a.type !== "abandonar");
    onStep?.(run, legales, rand);
    const a = legales[Math.floor(rand() * legales.length)];
    if (!a) throw new Error(`sin acciones legales en fase ${run.fase}`);
    run = act(ctx, run, a);
  }
  return run;
}

/**
 * Contexto «lineal» para los casos de R1: un solo acto con una parada por etapa, solo batallas en el sorteo, sin
 * malos encuentros ni modificadores. La regla 2 del generador pone igualmente un campamento en la última etapa.
 */
export function lineal(ctx: SendaCtx): SendaCtx {
  return withConfig(ctx, (c) => {
    c.actos = [c.actos[0]];
    c.generador = {
      paradasPorEtapa: [1, 1],
      pesos: { batalla: 1, elite: 0, encrucijada: 0, campamento: 0, mercado: 0 },
      probModificador: 0,
    };
    c.malosEncuentros.lista = [];
  });
}

/** Resuelve los ascensos pendientes eligiendo la primera acción legal, para no depender de los umbrales de galones. */
export function sinAscensos(ctx: SendaCtx, run: RunState): RunState {
  let r = run;
  for (let i = 0; i < 100 && r.fase === "ascenso"; i++) {
    const a = legalActions(ctx, r).find((x) => x.type !== "abandonar");
    if (!a) break;
    r = act(ctx, r, a);
  }
  return r;
}

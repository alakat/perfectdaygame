/**
 * Ayudas de los tests del carril N: sendas a medida, resultados de batalla fabricados y sendas al azar. Helpers de
 * v2 (ESP-012 §8.2): `newRun` con `opts`, `fakeOutcome` con `caidas` y `participantes`, `resolverAscensos`,
 * `ganarParada` y `enFase`.
 */
import { initMatch, type DomainEvent, type MatchState } from "@perfectday/rules-core";
import {
  applyAction,
  applyInitialPv,
  battleSetup,
  createRun,
  legalActions,
  playBattle,
  resolveBattle,
  type Fase,
  type RunAction,
  type RunState,
  type SendaConfig,
  type SendaCtx,
} from "../src";
import { mulberry32 } from "../src/rng";
import { clone } from "./support";

/** Opciones de una senda de prueba: el modo y, si se pide, las plazas compradas de partida. */
export interface RunOpts {
  readonly muertePermanente?: boolean;
  readonly plazas?: number;
}

export function newRun(
  ctx: SendaCtx,
  seed = 1,
  companyId = "guardia",
  opts: RunOpts = {},
): RunState {
  const input =
    opts.muertePermanente === undefined
      ? { seed, companyId }
      : { seed, companyId, muertePermanente: opts.muertePermanente };
  const r = createRun(ctx, input);
  if (!r.ok) throw new Error(`${r.code}: ${r.message}`);
  return opts.plazas === undefined ? r.run : { ...r.run, plazas: opts.plazas };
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
  const p = r.pendiente;
  const max = p?.fase === "despliegue" ? p.maximo : r.compania.length;
  const bloqueadas = p?.fase === "despliegue" ? p.bloqueadas : [];
  const keys =
    unidades ??
    r.compania
      .map((u) => u.key)
      .filter((k) => !bloqueadas.includes(k))
      .slice(0, max);
  return act(ctx, r, { type: "desplegar", unidades: keys });
}

/**
 * Resultado de batalla fabricado sobre la partida real de battleSetup: ganador, UT finales, unidades propias
 * eliminadas (por RunUnit.key; `caidas` es sinónimo de `dead`, con un UnitDied por cada una en ese orden), PV finales
 * de las vivas y quién participa (`participantes`, por key; por defecto todas las desplegadas): cada participante
 * ataca a la primera rival con un AttackResolved sin daño.
 */
export function fakeOutcome(
  ctx: SendaCtx,
  run: RunState,
  o: {
    winner: "A" | "B" | null;
    time: number;
    ended?: boolean;
    dead?: readonly string[];
    caidas?: readonly string[];
    participantes?: readonly string[];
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
  const caidas = [...(o.dead ?? []), ...(o.caidas ?? [])];
  const rival = Object.keys(units).find((id) => units[id]?.side === "B") ?? "B1";
  const participantes = o.participantes ?? Object.values(setup.unidades);
  const extra: DomainEvent[] = [];
  for (const k of participantes) {
    const id = byKey[k];
    if (id) extra.push(strike(id, rival));
  }
  for (const k of caidas) {
    const id = byKey[k];
    if (id) extra.push({ type: "UnitDied", unitId: id } as unknown as DomainEvent);
  }
  for (const k of caidas) {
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
    events: o.events ?? [...init.events, ...extra],
  };
}

/** AttackResolved mínimo y sin daño de `attackerId` sobre `defenderId` (solo para la participación). */
export function strike(attackerId: string, defenderId: string): DomainEvent {
  return {
    type: "AttackResolved",
    attackerId,
    defenderId,
    damage: 0,
  } as unknown as DomainEvent;
}

/** Mientras la fase sea `ascenso`, asigna la primera opción ofrecida; devuelve la senda en la fase siguiente. */
export function resolverAscensos(ctx: SendaCtx, run: RunState): RunState {
  let r = run;
  for (let i = 0; i < 200 && r.fase === "ascenso"; i++) {
    const p = r.pendiente;
    if (p?.fase !== "ascenso") break;
    const attr = p.opciones[0];
    if (attr === undefined) break;
    r = act(ctx, r, { type: "asignarAscenso", unidad: p.unidad, attr });
  }
  return r;
}

/**
 * Gana la parada de combate en curso (fase "despliegue" o "batalla") encadenando `desplegar`, fakeOutcome y
 * resolveBattle por todos sus asaltos, y resuelve los ascensos.
 */
export function ganarParada(
  ctx: SendaCtx,
  run: RunState,
  opts: {
    readonly unidades?: readonly string[];
    readonly ut?: number;
    readonly caidas?: readonly string[];
    readonly participantes?: readonly string[];
  } = {},
): RunState {
  let r = run;
  const parada = r.pendiente && "paradaId" in r.pendiente ? r.pendiente.paradaId : null;
  for (let guard = 0; guard < 10; guard++) {
    const p = r.pendiente;
    if (r.fase === "despliegue") r = toBattle(ctx, r, opts.unidades);
    else if (r.fase === "batalla" && p?.fase === "batalla" && p.paradaId === parada) {
      const o: Parameters<typeof fakeOutcome>[2] = {
        winner: "A",
        time: opts.ut ?? 50,
        ...(opts.caidas ? { caidas: opts.caidas } : {}),
        ...(opts.participantes ? { participantes: opts.participantes } : {}),
      };
      r = resolve(ctx, r, fakeOutcome(ctx, r, o));
    } else break;
  }
  return resolverAscensos(ctx, r);
}

/**
 * Senda válida en la fase pedida, construida con acciones legales al azar ganando todas las batallas (semillas
 * desde `opts.seed`). Lanza si no la encuentra en 200 semillas.
 */
export function enFase(
  ctx: SendaCtx,
  fase: Fase,
  opts: RunOpts & { readonly seed?: number; readonly companyId?: string } = {},
): RunState {
  const desde = opts.seed ?? 1;
  for (let seed = desde; seed < desde + 200; seed++) {
    const rand = mulberry32(seed * 104_729 + 7);
    let run = newRun(ctx, seed, opts.companyId ?? "guardia", opts);
    for (let guard = 0; guard < 2000 && run.fase !== "fin"; guard++) {
      if (run.fase === fase) return run;
      if (run.fase === "batalla") {
        run = winFake(ctx, run, 40 + Math.floor(rand() * 60));
        continue;
      }
      const legales = legalActions(ctx, run).filter((a) => a.type !== "abandonar");
      const a = legales[Math.floor(rand() * legales.length)];
      if (!a) break;
      run = act(ctx, run, a);
    }
    if (run.fase === fase) return run;
  }
  throw new Error(`enFase: ninguna senda llega a la fase ${fase}`);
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
  opts: RunOpts = {},
): RunState {
  const rand = mulberry32(seed * 7919 + 13);
  let run = newRun(ctx, seed, companyId, opts);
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
 * Contexto «lineal» para los casos de R1: un solo acto de 4 etapas con una parada por etapa, solo batallas en el
 * sorteo, sin malos encuentros, sin modificadores y sin límite de curaciones. La regla 2 del generador pone igualmente un campamento en la última etapa.
 */
export function lineal(ctx: SendaCtx): SendaCtx {
  return withConfig(ctx, (c) => {
    // Ola 7: los casos de R1 se escribieron con actos de 4 etapas y sin límite de curaciones (DEC-123, DEC-124).
    c.actos = [{ ...c.actos[0], etapas: 4 }];
    delete c.curaciones;
    delete c.rivales.escalado; // la curva por parada de DEC-072, la que miden los casos de R1
    c.generador = {
      paradasPorEtapa: [1, 1],
      pesos: { batalla: 1, elite: 0, encrucijada: 0, campamento: 0, mercado: 0 },
      probModificador: 0,
    };
    c.malosEncuentros.lista = [];
  });
}

/** Resuelve los ascensos pendientes eligiendo la primera acción legal, para no depender de los umbrales de experiencia. */
export function sinAscensos(ctx: SendaCtx, run: RunState): RunState {
  let r = run;
  for (let i = 0; i < 100 && r.fase === "ascenso"; i++) {
    const a = legalActions(ctx, r).find((x) => x.type !== "abandonar");
    if (!a) break;
    r = act(ctx, r, a);
  }
  return r;
}

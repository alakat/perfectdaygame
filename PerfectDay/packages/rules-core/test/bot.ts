/** Bot heurístico mínimo para los tests de determinismo (la IA de verdad llega en T1.7). */
import type { Catalog } from "@perfectday/content";
import type { DomainEvent, Intent, MatchState } from "../src";
import { advance, applyAll, attackTargets, manhattan, reachableCells, step } from "../src";

export function botIntent(state: MatchState, catalog: Catalog): Intent {
  const a = state.active;
  if (!a) throw new Error("sin activación");
  const u = state.units[a.unitId];
  const def = u ? catalog.units[u.unitId] : undefined;
  if (!u || !def) throw new Error("unidad activa inexistente");
  for (const actionId of def.actions) {
    if (!catalog.weapons[actionId]) continue;
    const t = attackTargets(state, catalog, u.id, actionId)[0];
    if (t) return { type: "Attack", unitId: u.id, actionId, target: t };
  }
  const enemies = Object.values(state.units).filter((e) => e.alive && e.side !== u.side);
  const dist = (c: readonly [number, number]) =>
    Math.min(...enemies.map((e) => manhattan(c, e.pos)));
  let best: readonly [number, number] | null = null;
  let bestD = dist(u.pos);
  for (const c of reachableCells(state, catalog, u.id)) {
    const d = dist(c);
    if (d < bestD) {
      best = c;
      bestD = d;
    }
  }
  if (best) return { type: "Move", unitId: u.id, to: best };
  if (a.moved && a.chargeTries === 0 && bestD > 1) return { type: "Charge", unitId: u.id };
  return a.moved ? { type: "EndActivation", unitId: u.id } : { type: "Wait", unitId: u.id };
}

/** Juega una partida completa con el bot; devuelve todos los eventos posteriores a initMatch. */
export function playOut(
  initial: MatchState,
  catalog: Catalog,
  maxSteps = 3000,
): { state: MatchState; events: DomainEvent[]; intents: Intent[] } {
  const events: DomainEvent[] = [...advance(initial, catalog)];
  let state = applyAll(initial, events);
  const intents: Intent[] = [];
  for (let i = 0; i < maxSteps && state.status === "playing"; i++) {
    const intent = botIntent(state, catalog);
    intents.push(intent);
    const r = step(state, intent, catalog);
    if (!r.ok) throw new Error(`bot rechazado: ${r.reason} ${r.message}`);
    events.push(...r.events);
    state = r.state;
  }
  return { state, events, intents };
}

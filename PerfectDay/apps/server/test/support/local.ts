// MatchSession sin red (DEC-029: la lógica de partida se prueba sin Colyseus).
import { chooseIntent } from "@perfectday/ai";
import { PROTOCOL_VERSION } from "@perfectday/protocol";
import type { Side } from "@perfectday/content";
import { loadContent, verticalSliceArmies, type LoadedContent } from "../../src/content";
import { MatchSession } from "../../src/match/MatchSession";

let cached: LoadedContent | null = null;
export const content = (): LoadedContent => (cached ??= loadContent());

export function newSession(seed: number, snapshotEvery = 10): MatchSession {
  const c = content();
  const s = new MatchSession({
    matchId: `local-${seed}`,
    catalog: c.catalog,
    catalogHash: c.catalogHash,
    map: c.map,
    armies: verticalSliceArmies(c.map),
    seed,
    snapshotEvery,
  });
  s.join("ana");
  s.join("bruno");
  return s;
}

export const envelope = (
  matchId: string,
  seq: number,
  type: string,
  payload: unknown,
  extra: Record<string, unknown> = {},
) => JSON.stringify({ v: PROTOCOL_VERSION, matchId, seq, type, payload, ...extra });

/** Juega la partida entera con la IA por el mismo camino que la red (texto → handle). */
export function playLocal(seed: number): MatchSession {
  const s = newSession(seed);
  s.start();
  const seqs: Record<Side, number> = { A: 0, B: 0 };
  for (let guard = 0; guard < 2000 && s.state?.status === "playing"; guard++) {
    const st = s.state;
    const side = st.active ? st.units[st.active.unitId]?.side : undefined;
    if (!side) throw new Error("sin activación");
    const intent = chooseIntent(st, content().catalog);
    const out = s.handle(side, envelope(s.matchId, ++seqs[side], "intent", { intent }));
    if (out[0]?.msg.type !== "accepted") throw new Error(JSON.stringify(out[0]));
  }
  return s;
}

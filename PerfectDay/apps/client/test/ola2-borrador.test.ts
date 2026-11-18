// DEC-053 «movimiento en borrador» (Ola 2, carril I): lógica pura y conexión con borrador.
import { describe, expect, it } from "vitest";
import { reachableCells, type MatchState } from "@perfectday/rules-core";
import {
  draftAllowed,
  draftMove,
  readDraftPref,
  unshownEvents,
  writeDraftPref,
  PREF_BORRADOR,
} from "../src/game/draft";
import { connectionOptions, loadContent, parseOptions } from "../src/game/setup";
import type { ConnectionUpdate } from "../src/net/GameConnection";
import { DraftConnection } from "../src/net/DraftConnection";
import { LocalConnection } from "../src/net/LocalConnection";
import { evidence, manualScheduler } from "./support";

const { catalog } = loadContent();

/** Partida hot-seat avanzada (esperando) hasta una unidad activa que pueda moverse. */
function local(query = "?modo=hotseat&semilla=7"): LocalConnection {
  const c = new LocalConnection({
    ...connectionOptions(parseOptions(query)),
    scheduler: manualScheduler(),
  });
  for (let i = 0; i < 20; i++) {
    const s = c.getState();
    const id = s.active?.unitId;
    if (!id || reachableCells(s, catalog, id).length > 0) break;
    void c.send({ type: "Wait", unitId: id }); // la conexión local resuelve en el acto
  }
  return c;
}

function activeId(s: MatchState): string {
  const id = s.active?.unitId;
  if (!id) throw new Error("sin activación");
  return id;
}

/** Primer destino alcanzable de la unidad activa (la de seed 7 en hot-seat puede moverse). */
function destino(s: MatchState): [number, number] {
  const c = reachableCells(s, catalog, activeId(s)).at(-1);
  if (!c) throw new Error("la unidad activa no puede moverse");
  return [c[0], c[1]];
}

function memoryStorage(): Storage {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    clear: () => m.clear(),
    getItem: (k) => m.get(k) ?? null,
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (k) => void m.delete(k),
    setItem: (k, v) => void m.set(k, v),
  };
}

describe("TC-430 lógica pura del borrador", () => {
  it("proyecta el primer Move sin tocar el estado real y decide los casos directos y de rechazo", () => {
    const s = local().getState();
    const id = activeId(s);
    const to = destino(s);
    const r = draftMove(s, catalog, { type: "Move", unitId: id, to });
    expect(r.kind).toBe("borrador");
    if (r.kind !== "borrador") return;
    expect(r.draft.projected.units[id]?.pos).toEqual(to);
    expect(r.draft.projected.active?.moved).toBe(true);
    expect(s.units[id]?.pos).not.toEqual(to); // el estado real no cambia
    expect(r.draft.events.some((e) => e.type === "UnitMoved")).toBe(true);
    // Otras intenciones y segundos movimientos van directos; un destino imposible, al rechazo.
    expect(draftMove(s, catalog, { type: "Wait", unitId: id }).kind).toBe("directo");
    expect(draftMove(r.draft.projected, catalog, { type: "Move", unitId: id, to }).kind).toBe(
      "directo",
    );
    const lejos = draftMove(s, catalog, { type: "Move", unitId: id, to: [99, 99] });
    expect(lejos.kind).toBe("rechazo");
    // Los eventos ya mostrados no se repiten al confirmar; si no coinciden, se muestran todos.
    const extra = [...r.draft.events, { type: "MatchStarted" } as (typeof r.draft.events)[number]];
    expect(unshownEvents(extra, r.draft.events)).toEqual({
      rest: [extra.at(-1)],
      skipped: r.draft.events.length,
    });
    expect(unshownEvents(extra.slice(-1), r.draft.events).skipped).toBe(0);
    // Preferencia: activada por defecto, se guarda, y sin almacenamiento no rompe.
    const st = memoryStorage();
    expect(readDraftPref(() => st)).toBe(true);
    writeDraftPref(() => st, false);
    expect(st.getItem(PREF_BORRADOR)).toBe("0");
    expect(readDraftPref(() => st)).toBe(false);
    const roto = () => {
      throw new DOMException("denegado", "SecurityError");
    };
    expect(readDraftPref(roto)).toBe(true);
    expect(() => writeDraftPref(roto, true)).not.toThrow();
    expect(draftAllowed("practica")).toBe(true);
    expect(draftAllowed("online")).toBe(false);
    expect(draftAllowed("tutorial")).toBe(false);
    evidence("TC-430", "proyeccion.json", { id, to, kind: r.kind, eventos: r.draft.events });
  });
});

describe("TC-431 conexión con borrador: deshacer, cola de dos pasos y rechazo", () => {
  it("el Move no se envía hasta la siguiente acción; deshacer vuelve al estado real", async () => {
    const inner = local();
    const conn = new DraftConnection(inner, true);
    const updates: ConnectionUpdate[] = [];
    conn.subscribe((u) => updates.push(u));
    const s0 = inner.getState();
    const id = activeId(s0);
    const to = destino(s0);
    const logLen = inner.log.length;

    expect((await conn.send({ type: "Move", unitId: id, to })).ok).toBe(true);
    expect(inner.log.length).toBe(logLen); // nada enviado
    expect(conn.confirmed).toBe(0);
    expect(conn.pending).not.toBeNull();
    expect(conn.getState().units[id]?.pos).toEqual(to);
    expect(updates.at(-1)).toMatchObject({ kind: "events", draft: true });

    conn.undo();
    expect(conn.pending).toBeNull();
    expect(conn.getState()).toBe(inner.getState());
    expect(updates.at(-1)).toMatchObject({ kind: "snapshot", undo: true });

    // Volver a mover y esperar: se envían Move y Wait, y el lote del Move no repite lo mostrado.
    await conn.send({ type: "Move", unitId: id, to });
    await conn.send({ type: "Wait", unitId: id });
    expect(conn.confirmed).toBe(2);
    const enviados = inner.log.slice(logLen).map((e) => e.type);
    expect(enviados[0]).toBe("UnitMoved");
    expect(inner.getState().units[id]?.pos).toEqual(to);
    const confirmado = updates.find((u) => u.kind === "events" && u.shown !== undefined);
    expect(confirmado).toMatchObject({ kind: "events", events: [] });
    expect(conn.pending).toBeNull();
    evidence("TC-431", "dos-pasos.json", {
      enviados,
      actualizaciones: updates.map((u) => ({
        kind: u.kind,
        draft: u.kind === "events" ? u.draft : undefined,
        shown: u.kind === "events" ? u.shown : undefined,
        undo: u.kind === "snapshot" ? u.undo : undefined,
      })),
    });
  });

  it("si el servidor rechaza el Move, se deshace el borrador y la acción no se envía", async () => {
    const inner = local("?modo=hotseat&semilla=7&rechazar=Move");
    const conn = new DraftConnection(inner, true);
    const updates: ConnectionUpdate[] = [];
    conn.subscribe((u) => updates.push(u));
    const s0 = inner.getState();
    const id = activeId(s0);
    await conn.send({ type: "Move", unitId: id, to: destino(s0) });
    const logLen = inner.log.length;
    const r = await conn.send({ type: "Wait", unitId: id });
    expect(r.ok).toBe(false);
    expect(inner.log.length).toBe(logLen); // ni Move ni Wait
    expect(conn.confirmed).toBe(1); // solo se intentó el Move
    expect(conn.pending).toBeNull();
    expect(conn.getState().units[id]?.pos).toEqual(s0.units[id]?.pos);
    expect(updates.map((u) => u.kind).slice(-2)).toEqual(["rejected", "snapshot"]);
    evidence(
      "TC-431",
      "rechazo.json",
      updates.map((u) => u.kind),
    );
  });

  it("desactivado o con sendDirect envía al instante; un evento ajeno descarta el borrador", async () => {
    const inner = local();
    const off = new DraftConnection(inner, false);
    off.subscribe(() => undefined);
    const s0 = inner.getState();
    const id = activeId(s0);
    await off.send({ type: "Move", unitId: id, to: destino(s0) });
    expect(off.confirmed).toBe(1);
    expect(off.pending).toBeNull();

    const inner2 = local();
    const ai = new DraftConnection(inner2, true);
    ai.subscribe(() => undefined);
    await ai.sendDirect({ type: "Move", unitId: id, to: destino(s0) });
    expect(ai.confirmed).toBe(1);

    // Evento ajeno con borrador pendiente: el borrador se descarta y la vista sigue al estado real.
    const inner3 = local();
    const c3 = new DraftConnection(inner3, true);
    const ups: ConnectionUpdate[] = [];
    c3.subscribe((u) => ups.push(u));
    await c3.send({ type: "Move", unitId: id, to: destino(s0) });
    await inner3.send({ type: "Wait", unitId: id }); // llega «de fuera» (como un plazo de turno)
    expect(c3.pending).toBeNull();
    expect(c3.getState()).toBe(inner3.getState());
    expect(ups.map((u) => u.kind).slice(-2)).toEqual(["snapshot", "events"]);
  });
});

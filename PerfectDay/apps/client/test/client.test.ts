import { describe, expect, it } from "vitest";
import {
  attackTargets,
  cellKey,
  reachableCells,
  step,
  type DomainEvent,
  type MatchState,
  type StrikeEventData,
} from "@perfectday/rules-core";
import { AnimationQueue } from "../src/board/animationQueue";
import { cenital, isometrica } from "../src/board/projection";
import { chargeHint } from "../src/game/chargeHint";
import { describeEvent, describeEvents } from "../src/game/combatLog";
import { activeUnit, highlightsFor, intentForClick, NINGUNA } from "../src/game/selection";
import { connectionOptions, loadContent, parseOptions } from "../src/game/setup";
import { nextEntries } from "../src/game/stackView";
import type { ConnectionUpdate } from "../src/net/GameConnection";
import { LocalConnection, RECHAZO_DE_PRUEBA } from "../src/net/LocalConnection";
import { evidence, manualScheduler } from "./support";

const { catalog } = loadContent();

function hotseat(seed = 7, extra: Partial<ReturnType<typeof parseOptions>> = {}) {
  const opts = { ...parseOptions(`?modo=hotseat&semilla=${seed}`), ...extra };
  return new LocalConnection({ ...connectionOptions(opts), scheduler: manualScheduler() });
}

/** Espera (intención Wait) hasta que la unidad activa tenga casillas a las que moverse. */
async function untilMovable(conn: LocalConnection): Promise<void> {
  for (let i = 0; i < 20; i++) {
    const s = conn.getState();
    const u = activeUnit(s);
    if (!u || reachableCells(s, catalog, u.id).length > 0) return;
    await conn.send({ type: "Wait", unitId: u.id });
  }
}

describe("TC-024 lógica no visual del cliente", () => {
  it("TC-024 LocalConnection acepta intenciones válidas y emite eventos con el estado de step()", async () => {
    const conn = hotseat();
    await untilMovable(conn);
    const updates: ConnectionUpdate[] = [];
    conn.subscribe((u) => updates.push(u));
    const s0 = conn.getState();
    const u = activeUnit(s0);
    expect(u).toBeDefined();
    if (!u) return;
    const to = reachableCells(s0, catalog, u.id)[0];
    expect(to).toBeDefined();
    if (!to) return;
    const intent = { type: "Move", unitId: u.id, to } as const;
    const expected = step(s0, intent, catalog);
    const r = await conn.send(intent);
    expect(r).toEqual({ ok: true });
    expect(updates).toHaveLength(1);
    const up = updates[0];
    expect(up?.kind).toBe("events");
    if (up?.kind !== "events" || !expected.ok) return;
    expect(up.events).toEqual(expected.events);
    expect(up.state).toEqual(expected.state);
    expect(conn.getState()).toEqual(expected.state);
  });

  it("TC-024 LocalConnection rechaza con el motivo del núcleo sin cambiar el estado", async () => {
    const conn = hotseat();
    const updates: ConnectionUpdate[] = [];
    conn.subscribe((u) => updates.push(u));
    const s0 = conn.getState();
    const u = activeUnit(s0);
    if (!u) throw new Error("sin unidad activa");
    const r = await conn.send({ type: "Move", unitId: u.id, to: [99, 99] });
    expect(r).toMatchObject({ ok: false, reason: "FUERA_DEL_CAMPO" });
    expect(updates).toEqual([
      expect.objectContaining({ kind: "rejected", reason: "FUERA_DEL_CAMPO" }),
    ]);
    expect(conn.getState()).toBe(s0);
    const other = s0.unitOrder.find((id) => id !== u.id) ?? "";
    expect(await conn.send({ type: "Wait", unitId: other })).toMatchObject({
      ok: false,
      reason: "NO_ES_SU_ACTIVACION",
    });
  });

  it("TC-024 rechazo configurado de prueba (TC-167) y turno ajeno en modo práctica", async () => {
    const forced = hotseat(7, { rejectNext: "Wait" });
    const u = activeUnit(forced.getState());
    if (!u) throw new Error("sin unidad activa");
    const before = forced.getState();
    expect(await forced.send({ type: "Wait", unitId: u.id })).toMatchObject({
      ok: false,
      reason: RECHAZO_DE_PRUEBA,
    });
    expect(forced.getState()).toBe(before);
    expect(await forced.send({ type: "Wait", unitId: u.id })).toEqual({ ok: true });

    // Práctica: el bando B es de la IA; una intención para una unidad de B se rechaza.
    const sched = manualScheduler();
    const practice = new LocalConnection({
      ...connectionOptions(parseOptions("?modo=practica&semilla=3")),
      scheduler: sched,
    });
    expect(practice.controlledSides).toEqual(["A"]);
    for (let i = 0; i < 50 && activeUnit(practice.getState())?.side !== "B"; i++) {
      const a = activeUnit(practice.getState());
      if (a?.side === "A") await practice.send({ type: "Wait", unitId: a.id });
      else sched.run();
    }
    const b = activeUnit(practice.getState());
    expect(b?.side).toBe("B");
    if (!b) return;
    expect(sched.pending()).toBe(1); // la IA tiene su jugada programada
    expect(await practice.send({ type: "Wait", unitId: b.id })).toMatchObject({
      ok: false,
      reason: "NO_ES_TU_TURNO",
    });
    sched.run(); // juega la IA
    expect(practice.log.length).toBeGreaterThan(0);
    practice.close();
    expect(sched.pending()).toBe(0);
  });

  it("TC-024 una partida IA contra IA por LocalConnection termina con ganador y es determinista", () => {
    const play = () => {
      const sched = manualScheduler();
      const c = new LocalConnection({
        ...connectionOptions(parseOptions("?semilla=11")),
        controllers: { A: "ia", B: "ia" },
        scheduler: sched,
      });
      for (let i = 0; i < 5000 && c.getState().status === "playing"; i++) sched.run();
      return c;
    };
    const c1 = play();
    const c2 = play();
    expect(c1.getState().status).toBe("ended");
    expect(["A", "B"]).toContain(c1.getState().winner);
    expect(c2.log).toEqual(c1.log);
    const lines = describeEvents(c1.log, c1.getState(), catalog);
    evidence("TC-024", "registro-partida-ia-contra-ia.txt", lines.map((l) => l.text).join("\n"));
    expect(lines.at(-1)?.text).toMatch(/^Fin de la partida: gana el bando (azul|rojo)$/); // A-14 (ola 6)
  });

  it("TC-024 los resaltados son los de rules-core y un clic fuera de ellos no produce intención", async () => {
    const conn = hotseat(5);
    await untilMovable(conn);
    const s = conn.getState();
    const u = activeUnit(s);
    if (!u) throw new Error("sin unidad activa");
    const mover = highlightsFor(s, catalog, { kind: "mover" });
    expect(mover.move.map(cellKey).sort()).toEqual(
      reachableCells(s, catalog, u.id).map(cellKey).sort(),
    );
    const weapon = catalog.units[u.unitId]?.actions.find((a) => catalog.weapons[a]) ?? "";
    expect(highlightsFor(s, catalog, { kind: "arma", actionId: weapon }).target).toEqual(
      attackTargets(s, catalog, u.id, weapon),
    );
    expect(highlightsFor(s, catalog, NINGUNA)).toEqual({ move: [], target: [], reach: [] });
    const to = mover.move[0];
    if (!to) throw new Error("sin casillas alcanzables");
    expect(intentForClick(s, catalog, { kind: "mover" }, to)).toEqual({
      type: "Move",
      unitId: u.id,
      to,
    });
    const reach = new Set(mover.move.map(cellKey));
    let outside: readonly [number, number] | null = null;
    for (let y = 0; y < s.map.height && !outside; y++)
      for (let x = 0; x < s.map.width && !outside; x++)
        if (!reach.has(cellKey([x, y]))) outside = [x, y];
    expect(outside).not.toBeNull();
    if (outside) expect(intentForClick(s, catalog, { kind: "mover" }, outside)).toBeNull();
    expect(intentForClick(s, catalog, NINGUNA, to)).toBeNull();
  });

  it("TC-024 el registro de combate muestra PV enteros, crítico y roce", () => {
    const s = hotseat().getState();
    const [a, d] = s.unitOrder;
    const base: StrikeEventData = {
      attackerId: a ?? "",
      defenderId: d ?? "",
      actionId: "weapon.blade",
      from: [0, 0],
      to: [0, 1],
      attacker: catalog.units["unit.soldier"]?.baseAttrs ?? ({} as never),
      defender: catalog.units["unit.soldier"]?.baseAttrs ?? ({} as never),
      distance: 0,
      rolls: [0.5, 0.5],
      hitMod: 1,
      baseDamage: 1.21,
      multiplier: 1,
      crit: false,
      weak: false,
      damage: 121,
      defenderPv: 79,
      prepared: false,
      multi: false,
    };
    const crit = describeEvent({ type: "AttackResolved", ...base, crit: true }, s, catalog);
    const weak = describeEvent({ type: "CounterAttackResolved", ...base, weak: true }, s, catalog);
    expect(crit?.text).toContain("121 PV de daño ¡crítico!");
    expect(crit?.text).toContain("quedan 79 PV");
    expect(crit?.text).not.toMatch(/1,21|1\.21/);
    expect(weak?.text).toMatch(/contraataca a .* \(roce\)/);
    const died: DomainEvent = { type: "UnitDied", unitId: d ?? "", cause: "combate", purged: [] };
    expect(describeEvent(died, s, catalog)).toMatchObject({ tone: "muerte" });
    expect(
      describeEvent({ type: "MatchEnded", winner: "B", reason: "aniquilacion" }, s, catalog),
    ).toMatchObject({ text: "Fin de la partida: gana el bando rojo", tone: "fin" }); // A-14 (ola 6)
    evidence("TC-024", "registro-ejemplos.txt", [crit?.text, weak?.text].join("\n"));
  });

  it("TC-024 la pila visible lista los 5 próximos sucesos y distingue tipos", () => {
    const s: MatchState = hotseat().getState();
    const entries = nextEntries(s, catalog, 5);
    expect(entries).toHaveLength(5);
    expect(entries.map((e) => e.ut)).toEqual([...entries.map((e) => e.ut)].sort((p, q) => p - q));
    expect(entries.every((e) => e.kind === "activacion" && e.icon === "▶")).toBe(true);
    const prepared: MatchState = {
      ...s,
      stack: [
        {
          id: "acc-x",
          ut: 1,
          prio: 0,
          seq: 999,
          unitId: s.unitOrder[0] ?? "",
          kind: "preparedAttack",
          targetId: s.unitOrder[1] ?? "",
          actionId: "weapon.axe",
        },
        ...s.stack,
      ],
    };
    const top = nextEntries(prepared, catalog, 5)[0];
    expect(top).toMatchObject({ kind: "ataque-preparado", icon: "⏳" });
    expect(top?.detail).toContain("Hacha");
  });

  it("TC-024 la proyección cenital e isométrica es reversible casilla a casilla", () => {
    for (const p of [cenital({ cols: 10, rows: 8 }, 56), isometrica({ cols: 10, rows: 8 }, 90)]) {
      for (let y = 0; y < 8; y++)
        for (let x = 0; x < 10; x++) {
          const w = p.cellToWorld([x, y]);
          expect(p.worldToCell(w)).toEqual([x, y]);
          expect(w.x).toBeGreaterThanOrEqual(0);
          expect(w.x).toBeLessThanOrEqual(p.width);
          expect(w.y).toBeLessThanOrEqual(p.height);
        }
      expect(p.worldToCell({ x: -500, y: -500 })).toBeNull();
    }
    expect(cenital({ cols: 10, rows: 10 }, 56).cellToWorld([2, 3])).toEqual({ x: 140, y: 196 });
  });

  it("TC-024 la cola de animaciones ejecuta en serie y avisa al quedar ociosa", async () => {
    const q = new AnimationQueue();
    const seen: string[] = [];
    const idle: boolean[] = [];
    q.onIdleChange((i) => idle.push(i));
    let release: () => void = () => undefined;
    q.push(
      () => new Promise<void>((r) => (release = () => (seen.push("mover"), r()))),
      () => {
        throw new Error("rota");
      },
      () => void seen.push("sync"),
    );
    expect(q.idle).toBe(false);
    expect(seen).toEqual([]);
    release();
    await new Promise((r) => setTimeout(r, 0));
    expect(seen).toEqual(["mover", "sync"]);
    expect(q.idle).toBe(true);
    expect(idle).toEqual([false, true]);
  });

  it("TC-024 opciones por query string", () => {
    const o = parseOptions(
      "?modo=hotseat&semilla=42&anim=0&ia=0&rechazar=Attack&ejercito=soldier,archer&vista=iso",
    );
    expect(o).toMatchObject({
      modo: "hotseat",
      seed: 42,
      animSpeed: 0,
      aiDelayMs: 0,
      rejectNext: "Attack",
      army: ["unit.soldier", "unit.archer"],
      vista: "isometrica",
    });
    expect(parseOptions("?rechazar=Hackear&anim=-1")).toMatchObject({
      rejectNext: null,
      animSpeed: 1,
      modo: "practica",
    });
  });
});

describe("«¡A por ellos!»: descripción para el jugador", () => {
  it("avisa de que cada intento gasta una tirada aunque falle y da las probabilidades", () => {
    const { p0, maxTries } = catalog.rules.charge;
    const hint = chargeHint(catalog);
    expect(hint).toContain("gasta una tirada aunque falle");
    expect(hint).toContain(`máximo ${maxTries}`);
    expect(hint).toContain(`Próximo intento: ${Math.round(p0 * 100)} %`);
    expect(chargeHint(catalog, maxTries)).not.toContain("Próximo intento");
  });
});

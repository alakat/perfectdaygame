// T3.2 / T3.3 (HU-026, HU-027, HU-028, REQ-032..034): preparación de partida por red con clientes falsos.
// TC-152, TC-153, TC-155, TC-157 y la parte servidor de TC-154 y TC-156.
// Contenido de prueba: el catálogo real con la roca NO transitable (dato de prueba de TC-157).
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { armyCost, type Army, type PrepPhase } from "@perfectday/protocol";
import { afterAll, beforeAll, describe, expect, it, onTestFinished } from "vitest";
import { DEFAULT_CONTENT_DIR } from "../src/content";
import { evidence } from "./support/evidence";
import { FakePlayer, sleep } from "./support/FakePlayer";
import { SLICE_ARMY, playThroughPrep } from "./support/prep";
import { startTestServer, type TestServer } from "./support/server";

let ts: TestServer;
let contentDir = "";
beforeAll(async () => {
  contentDir = mkdtempSync(join(tmpdir(), "pd-content-"));
  cpSync(DEFAULT_CONTENT_DIR, contentDir, { recursive: true });
  const catalog = JSON.parse(readFileSync(join(contentDir, "catalog.json"), "utf8"));
  catalog.terrains["terrain.rock"].passable = false; // roca no transitable de prueba (TC-157)
  writeFileSync(join(contentDir, "catalog.json"), JSON.stringify(catalog));
  // DESPLIEGUE con 2 s de tiempo límite (TC-153); el resto de fases, los valores por defecto.
  ts = await startTestServer({ contentDir, prepTimeoutsMs: { DESPLIEGUE: 2000 } });
});
afterAll(async () => {
  await ts.gs.close();
});

const player = (name: string) => new FakePlayer(name, ts.url, ts.gs.content.catalog).login();
const pair = async (tc: string, n: string) => {
  const ana = await player(`ana${n}`);
  const bruno = await player(`bruno${n}`);
  onTestFinished(() => {
    evidence(tc, `ana${n}.log`, ana.trace.join("\n"));
    evidence(tc, `bruno${n}.log`, bruno.trace.join("\n"));
  });
  return { ana, bruno };
};
/** Hasta la fase indicada (Ana crea, Bruno entra y acepta, ejércitos del vertical slice, mapa por defecto). */
async function upTo(ana: FakePlayer, bruno: FakePlayer, phase: "EJERCITOS" | "DESPLIEGUE") {
  await ana.create({ visibility: "privada" });
  await bruno.joinById(ana.room.roomId);
  await bruno.waitPhase("INVITADO");
  bruno.accept();
  await Promise.all([ana.waitPhase("EJERCITOS"), bruno.waitPhase("EJERCITOS")]);
  if (phase === "EJERCITOS") return;
  ana.submitArmy(SLICE_ARMY);
  bruno.submitArmy(SLICE_ARMY);
  await ana.waitPhase("MAPA");
  ana.chooseMap(ts.gs.content.map.id);
  await Promise.all([ana.waitPhase("DESPLIEGUE"), bruno.waitPhase("DESPLIEGUE")]);
}
const army = (...u: [string, number][]): Army => ({
  units: u.map(([unitId, rank]) => ({ unitId: `unit.${unitId}`, rank })),
});
const closed = (p: FakePlayer) => p.trace.some((l) => l.includes("onLeave"));

describe("T3.2 preparación: camino feliz", () => {
  it("TC-152 la preparación recorre LOBBY → … → EN_PARTIDA → TERMINADA y la partida empieza para ambos", async () => {
    const { ana, bruno } = await pair("TC-152", "152");
    await playThroughPrep(ana, bruno, ts.gs.content.map, { seed: 152, visibility: "privada" });
    await Promise.all([
      ana.waitFor(() => ana.state?.status === "playing", "MatchStarted (Ana)"),
      bruno.waitFor(() => bruno.state?.status === "playing", "MatchStarted (Bruno)"),
    ]);
    ana.autoplay = bruno.autoplay = true;
    ana.resume();
    bruno.resume();
    await Promise.all([ana.waitPhase("TERMINADA", 30_000), bruno.waitPhase("TERMINADA", 30_000)]);
    const full: PrepPhase[] = [
      "LOBBY",
      "INVITADO",
      "ACEPTADO",
      "EJERCITOS",
      "MAPA",
      "DESPLIEGUE",
      "LISTOS",
      "EN_PARTIDA",
      "TERMINADA",
    ];
    const prep = ts.gs.preps.get(ana.matchId);
    evidence("TC-152", "resultado.json", {
      fasesAna: ana.phases,
      fasesBruno: bruno.phases,
      historialServidor: prep?.history,
      plazos: ana.preps.map((p) => ({ fase: p.phase, deadline: p.deadline })),
      matchStartedAna: ana.state?.status,
      fin: ana.ended,
    });
    expect(ana.phases).toEqual(full);
    expect(bruno.phases).toEqual(full.slice(1));
    expect(prep?.history).toEqual(full);
    expect(ana.welcomes[0]).toMatchObject({ side: "A", matchId: ana.matchId });
    expect(bruno.welcomes[0]).toMatchObject({ side: "B", matchId: ana.matchId });
    expect(ana.ended).toEqual(bruno.ended);
    // Tras TERMINADA ambos pueden empezar otra partida (ya no cuentan como partida activa).
    expect(ts.gs.hub.activeRoomOf(ana.userId)).toBeUndefined();
    await ana.room.leave();
    await bruno.room.leave();
  }, 40_000);

  it("TC-154 [servidor] un ejército de 98 puntos con un capitán se acepta y su coste coincide con el del módulo compartido", async () => {
    const { ana, bruno } = await pair("TC-154", "154");
    await upTo(ana, bruno, "EJERCITOS");
    const a98 = army(["goliath", 4], ["archer", 1], ["archer", 3], ["assassin", 3]);
    ana.submitArmy(a98);
    await ana.waitFor(
      () => ana.prep?.me.army !== null && ana.prep?.me.army !== undefined,
      "ejército aceptado",
    );
    await bruno.waitFor(() => !!bruno.prep?.rival?.armyReady, "rival con ejército");
    evidence("TC-154", "resultado.json", {
      ejercito: a98,
      costeCliente: armyCost(ts.gs.content.catalog, a98),
      costeServidor: ana.prep?.me.armyCost,
      prepAna: ana.prep,
      prepBruno: bruno.prep,
    });
    expect(ana.rejected).toEqual([]);
    expect(ana.prep?.me).toMatchObject({ army: a98, armyCost: 98 });
    expect(armyCost(ts.gs.content.catalog, a98)).toBe(ana.prep?.me.armyCost);
    expect(ana.prep?.phase).toBe("EJERCITOS");
    // El rival sabe que Ana está lista, pero no ve su composición hasta LISTOS.
    expect(bruno.prep?.rival).toMatchObject({ armyReady: true, army: null });
    await ana.room.leave();
    await bruno.room.leave();
  });

  it("TC-156 [servidor] Bruno despliega a mano y Ana en automático; nadie ve el despliegue rival hasta que ambos confirman", async () => {
    const { ana, bruno } = await pair("TC-156", "156");
    await upTo(ana, bruno, "DESPLIEGUE");
    ana.autoDeploy();
    await ana.waitFor(() => !!ana.prep?.me.deployed, "Ana desplegada");
    await bruno.waitFor(() => !!bruno.prep?.rival?.deployed, "Bruno ve a Ana desplegada");
    const beforeBruno = { ana: ana.prep, bruno: bruno.prep };
    const manual: [number, number][] = [
      [7, 3],
      [8, 9],
    ];
    bruno.submitDeployment(manual);
    await Promise.all([ana.waitPhase("LISTOS"), bruno.waitPhase("LISTOS")]);
    const after = { ana: ana.prep, bruno: bruno.prep };
    ana.ready();
    bruno.ready();
    await ana.waitFor(() => ana.state?.status === "playing", "partida");
    const units = Object.values(ana.state?.units ?? {}).map((u) => [u.side, u.pos]);
    evidence("TC-156", "resultado.json", {
      antesDeConfirmarBruno: beforeBruno,
      trasConfirmarAmbos: after,
      unidadesEnPartida: units,
    });
    expect(beforeBruno.bruno?.rival).toMatchObject({ deployed: true, positions: null, army: null });
    expect(beforeBruno.ana?.me.positions).toHaveLength(2);
    expect(after.ana?.rival).toMatchObject({ positions: manual, army: SLICE_ARMY });
    expect(after.bruno?.rival?.positions).toEqual(beforeBruno.ana?.me.positions);
    expect(units).toHaveLength(4);
    expect(units).toContainEqual(["B", [7, 3]]);
    expect(units).toContainEqual(["B", [8, 9]]);
    for (const p of beforeBruno.ana?.me.positions ?? []) expect(units).toContainEqual(["A", p]);
    await ana.room.leave();
    await bruno.room.leave();
  });
});

describe("T3.2 preparación: caminos de error", () => {
  it("TC-153 rechazo en INVITADO, cancelación en EJERCITOS y tiempo límite (2 s) en DESPLIEGUE devuelven a ambos al lobby; fuera de fase → FASE_INCORRECTA", async () => {
    const results: Record<string, unknown> = {};
    // 1) Rechazo en INVITADO (y un submitArmy fuera de fase antes).
    {
      const { ana, bruno } = await pair("TC-153", "153a");
      await ana.create({ visibility: "privada" });
      await bruno.joinById(ana.room.roomId);
      await bruno.waitPhase("INVITADO");
      const outOfPhase = bruno.submitArmy(SLICE_ARMY);
      await bruno.waitFor(
        () => bruno.rejected.some((r) => r.seq === outOfPhase),
        "FASE_INCORRECTA",
      );
      bruno.decline();
      await Promise.all([
        ana.waitFor(() => !!ana.prep?.cancelled, "cancelada (Ana)"),
        bruno.waitFor(() => !!bruno.prep?.cancelled, "cancelada (Bruno)"),
      ]);
      await Promise.all([
        ana.waitFor(() => closed(ana), "cierre (Ana)"),
        bruno.waitFor(() => closed(bruno), "cierre (Bruno)"),
      ]);
      results.rechazo = {
        fueraDeFase: bruno.rejected.find((r) => r.seq === outOfPhase),
        prepAna: ana.prep,
        prepBruno: bruno.prep,
        anaLibre: ts.gs.hub.activeRoomOf(ana.userId) === undefined,
        brunoLibre: ts.gs.hub.activeRoomOf(bruno.userId) === undefined,
      };
      expect(bruno.rejected.find((r) => r.seq === outOfPhase)?.code).toBe("FASE_INCORRECTA");
      for (const p of [ana, bruno]) {
        expect(p.prep).toMatchObject({ phase: "LOBBY", cancelled: { by: "B" } });
        expect(ts.gs.hub.activeRoomOf(p.userId)).toBeUndefined();
      }
    }
    // 2) Cancelación en EJERCITOS por el anfitrión.
    {
      const { ana, bruno } = await pair("TC-153", "153b");
      await upTo(ana, bruno, "EJERCITOS");
      ana.cancel();
      await Promise.all([
        ana.waitFor(() => closed(ana), "cierre (Ana)"),
        bruno.waitFor(() => closed(bruno), "cierre (Bruno)"),
      ]);
      results.cancelacion = { prepAna: ana.prep, prepBruno: bruno.prep };
      for (const p of [ana, bruno])
        expect(p.prep).toMatchObject({ phase: "LOBBY", cancelled: { by: "A" } });
    }
    // 3) Tiempo límite en DESPLIEGUE: solo Ana despliega.
    {
      const { ana, bruno } = await pair("TC-153", "153c");
      await upTo(ana, bruno, "DESPLIEGUE");
      const t0 = Date.now();
      const deadline = ana.prep?.deadline;
      ana.autoDeploy();
      await Promise.all([
        ana.waitFor(() => !!ana.prep?.cancelled, "tiempo (Ana)", 5000),
        bruno.waitFor(() => !!bruno.prep?.cancelled, "tiempo (Bruno)", 5000),
      ]);
      const elapsed = Date.now() - t0;
      await Promise.all([
        ana.waitFor(() => closed(ana), "cierre (Ana)"),
        bruno.waitFor(() => closed(bruno), "cierre (Bruno)"),
      ]);
      results.tiempoLimite = {
        deadlineAnunciado: deadline,
        msHastaCancelar: elapsed,
        prepAna: ana.prep,
        prepBruno: bruno.prep,
      };
      for (const p of [ana, bruno]) {
        expect(p.prep).toMatchObject({ phase: "LOBBY", cancelled: { by: "tiempo" } });
        expect(ts.gs.hub.activeRoomOf(p.userId)).toBeUndefined();
      }
      expect(deadline).not.toBeNull();
      expect(elapsed).toBeGreaterThan(1000);
      expect(elapsed).toBeLessThan(4000);
    }
    await sleep(400);
    evidence("TC-153", "resultado.json", results);
    expect(ts.gs.preps.size).toBe(0); // todas las salas canceladas se cerraron
  }, 20_000);

  it("TC-155 un ejército de 104 puntos y otro con 3 héroes se rechazan en el servidor; la fase sigue en EJERCITOS", async () => {
    const { ana, bruno } = await pair("TC-155", "155");
    await upTo(ana, bruno, "EJERCITOS");
    const over = army(["mage", 5], ["archer", 3], ["goliath", 3], ["lancer", 1]);
    const heroes = army(["soldier", 5], ["lancer", 5], ["healer", 5]);
    const s1 = ana.submitArmy(over);
    const s2 = ana.submitArmy(heroes);
    // Mensaje manipulado: rango fuera de esquema y unidad inexistente.
    const s3 = ana.submitArmy(army(["dragon", 1], ["soldier", 1]));
    await ana.waitFor(() => ana.rejected.length >= 3, "tres rechazos");
    evidence("TC-155", "resultado.json", {
      ejercito104: {
        ejercito: over,
        coste: armyCost(ts.gs.content.catalog, over),
        rechazo: ana.rejected.find((r) => r.seq === s1),
      },
      ejercito3Heroes: { ejercito: heroes, rechazo: ana.rejected.find((r) => r.seq === s2) },
      unidadInexistente: ana.rejected.find((r) => r.seq === s3),
      prepAna: ana.prep,
    });
    expect(ana.rejected.find((r) => r.seq === s1)).toMatchObject({
      code: "PRESUPUESTO_SUPERADO",
      errors: [{ code: "PRESUPUESTO_SUPERADO" }],
    });
    expect(ana.rejected.find((r) => r.seq === s2)).toMatchObject({ code: "DEMASIADOS_HEROES" });
    expect(ana.rejected.find((r) => r.seq === s3)).toMatchObject({ code: "UNIDAD_DESCONOCIDA" });
    expect(ana.prep).toMatchObject({ phase: "EJERCITOS", me: { army: null, armyCost: null } });
    await ana.room.leave();
    await bruno.room.leave();
  });

  it("TC-157 posiciones fuera de zona, sobre roca no transitable, repetidas o en número incorrecto se rechazan con la casilla", async () => {
    const { ana, bruno } = await pair("TC-157", "157");
    await upTo(ana, bruno, "DESPLIEGUE");
    const s1 = ana.submitDeployment([
      [9, 9],
      [0, 0],
    ]);
    const s2 = ana.submitDeployment([
      [0, 1],
      [0, 0],
    ]); // (0,1) es roca
    const s3 = ana.submitDeployment([
      [1, 1],
      [1, 1],
    ]);
    const s4 = ana.submitDeployment([[1, 1]]);
    await ana.waitFor(() => ana.rejected.length >= 4, "cuatro rechazos");
    await sleep(50);
    evidence("TC-157", "resultado.json", {
      terrenoDe01: ts.gs.content.map.terrain[1]?.[0],
      rechazos: ana.rejected,
      prepAna: ana.prep,
      proyeccionDelRival: bruno.prep,
    });
    const reasons = (seq: number) =>
      ana.rejected.find((r) => r.seq === seq)?.errors?.map((e) => [e.code, e.cell]);
    for (const r of ana.rejected) expect(r.code).toBe("DESPLIEGUE_INVALIDO");
    expect(reasons(s1)).toEqual([["FUERA_DE_ZONA", [9, 9]]]);
    expect(reasons(s2)).toEqual([["NO_TRANSITABLE", [0, 1]]]);
    expect(reasons(s3)).toEqual([["OCUPADA", [1, 1]]]);
    expect(reasons(s4)).toEqual([["NUMERO", undefined]]);
    expect(ana.prep).toMatchObject({
      phase: "DESPLIEGUE",
      me: { deployed: false, positions: null },
    });
    expect(bruno.prep?.rival).toMatchObject({ deployed: false, positions: null });
    await ana.room.leave();
    await bruno.room.leave();
  });
});

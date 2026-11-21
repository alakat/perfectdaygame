/**
 * Asaltos (ESP-012 §4.4, reglas 3, 7 y 8; ESP-010 §4.5; DEC-068): TC-686 (encadenado: PV, PM y supervivientes
 * arrastrados; tres asaltos), TC-687 (relevo y bloqueadas), TC-688 (resolución única de la parada) y TC-689
 * [alternativo] (derrota en un asalto; sin unidades para el siguiente).
 */
import { describe, expect, it } from "vitest";
import type { MatchState } from "@perfectday/rules-core";
import { applyInitialPv, battleSetup } from "../src/battle";
import { battleStretches } from "../src/clock";
import { applyAction } from "../src/run";
import type { Parada, Pendiente, RunEvent, RunState, SendaCtx } from "../src/types";
import { act, fakeOutcome, ganarParada, newRun, resolve, toBattle, withConfig } from "./helpers";
import { clone, evidence, sendaCtx } from "./support";
import { initMatch } from "@perfectday/rules-core";

const real = sendaCtx();
/** Sin malos encuentros, modificadores ni ascensos que cambien la fase esperada. */
const ctx = withConfig(real, (c) => {
  c.malosEncuentros.lista = [];
  c.generador.probModificador = 0;
  c.experiencia.umbrales = { "2": 100_000, "3": 200_000, "4": 300_000, "5": 400_000 };
});
/** La Guardia con una cuarta unidad: con las plazas iniciales, u4 empieza en la reserva. */
const ctx4 = withConfig(ctx, (c) => {
  const g = c.companias.find((x: { id: string }) => x.id === "guardia");
  g.units = [...g.units.slice(0, c.compania.plazasIniciales), { unitId: "unit.druid", rank: 1 }];
});
type Despliegue = Extract<Pendiente, { fase: "despliegue" }>;
const dep = (r: RunState): Despliegue => {
  if (r.pendiente?.fase !== "despliegue") throw new Error(`fase ${r.fase}`);
  return r.pendiente;
};

/** Entra en la parada `paradaId` (la hace elegible visitando la anterior). */
function enter(c: SendaCtx, run: RunState, paradaId: string): RunState {
  const r = clone(run);
  const todas = Object.values(r.paradas) as Parada[];
  const p = r.paradas[paradaId] as Parada;
  const prev = todas.find((x) => x.siguientes.some((s) => s.a === paradaId));
  const jefePrevio = todas.find((x) => x.acto === p.acto - 1 && x.tipo === "jefe");
  r.visitadas = prev ? [prev.id] : jefePrevio ? [jefePrevio.id] : [];
  return act(c, r as RunState, { type: "elegirParada", paradaId });
}
/** Jefe del acto 1 (siempre dos asaltos), con la compañía indicada. */
function jefe1(c: SendaCtx, seed = 3, companyId = "guardia"): RunState {
  const run = newRun(c, seed, companyId);
  const id = Object.values(run.paradas).find((p) => p.acto === 1 && p.tipo === "jefe")?.id ?? "";
  return enter(c, run, id);
}
const eventos = (antes: RunState, despues: RunState): readonly RunEvent[] =>
  despues.cronica.slice(antes.cronica.length);
/** Resultado fabricado con PM propios cambiados y una rival viva con PV dados (ids de partida). */
function conAjustes(
  o: { state: MatchState; events: readonly import("@perfectday/rules-core").DomainEvent[] },
  pm: Readonly<Record<string, number>>,
  vivas: Readonly<Record<string, number>> = {},
) {
  const units = { ...o.state.units };
  for (const [id, v] of Object.entries(pm)) {
    const u = units[id];
    if (u) units[id] = { ...u, pm: v };
  }
  for (const [id, pv] of Object.entries(vivas)) {
    const u = units[id];
    if (u) units[id] = { ...u, alive: true, damage: u.maxPv - pv };
  }
  return { ...o, state: { ...o.state, units } };
}

describe("TC-686 asaltos encadenados", () => {
  it("TC-686 ganar el primer asalto lleva al despliegue del segundo con PV, PM y supervivientes arrastrados", () => {
    const run = jefe1(ctx);
    expect(dep(run).asaltos).toBe(2);
    const b = toBattle(ctx, run);
    const setup = battleSetup(ctx, b);
    const keyDe = (k: string) =>
      Object.entries(setup.unidades).find(([, key]) => key === k)?.[0] ?? "";
    const o = conAjustes(
      fakeOutcome(ctx, b, { winner: "A", time: 30, pv: { u1: 7 } }),
      { [keyDe("u1")]: 40 },
      { B1: 9 },
    );
    const r = resolve(ctx, b, o);
    const p = dep(r);
    const ev = eventos(b, r);
    expect(p.asalto).toBe(2);
    expect(p.utPrevias).toBe(30);
    expect(p.pmCompania?.u1).toBe(40);
    expect(r.compania.find((u) => u.key === "u1")?.pv).toBe(7);
    expect(r.reloj).toBe(b.reloj);
    expect(r.provisiones).toBe(b.provisiones);
    expect(ev.some((e) => e.tipo === "batallaResuelta")).toBe(false);
    expect(ev.find((e) => e.tipo === "asaltoResuelto")).toMatchObject({ asalto: 1, ut: 30 });
    expect(ev.some((e) => e.tipo === "experienciaGanada")).toBe(false);
    // La superviviente entra la primera en el segundo asalto con sus PV.
    const superviviente =
      b.pendiente?.fase === "batalla" ? b.pendiente.rival.asaltos[0]?.units[0] : undefined;
    expect(p.rival.asaltos[1]?.units[0]).toEqual(superviviente);
    expect(p.pvRival).toEqual({ "0": 9 });
    // En el segundo asalto, battleSetup aplica PV y PM arrastrados.
    const b2 = toBattle(ctx, r, ["u1", "u2", "u3"]);
    const s2 = battleSetup(ctx, b2);
    const a1 = Object.entries(s2.unidades).find(([, k]) => k === "u1")?.[0] ?? "";
    expect(s2.pvIniciales[a1]).toBe(7);
    expect(s2.pmIniciales[a1]).toBe(40);
    expect(s2.pvIniciales.B1).toBe(9);
    const st = applyInitialPv(initMatch(s2.catalog, s2.map, s2.armies, s2.seed).state, s2);
    expect(st.units[a1]?.pm).toBe(40);
    expect((st.units.B1?.maxPv ?? 0) - (st.units.B1?.damage ?? 0)).toBe(9);
    expect(s2.asalto).toBe(2);
    expect(s2.seed).not.toBe(setup.seed);
    evidence("TC-686", "relevo.json", { pendiente: p, eventos: ev });
  });

  it("TC-686 una parada de tres asaltos se encadena igual y la resuelve el tercero", () => {
    const tres = withConfig(ctx, (c) => {
      for (const t of c.rivales.plantillas) {
        if (t.tipo !== "batalla") continue;
        const a = t.asaltos[0];
        t.asaltos = [0.34, 0.33, 0.33].map((fraccion, i) => ({
          ...a,
          nombre: `Asalto ${i + 1}`,
          fraccion,
          arrastraSupervivientes: i > 0,
        }));
      }
    });
    const run0 = newRun(tres, 5);
    const id = Object.values(run0.paradas).find((p) => p.acto === 1 && p.etapa === 1)?.id ?? "";
    let r = act(tres, run0, { type: "elegirParada", paradaId: id });
    expect(dep(r).asaltos).toBe(3);
    const pasos: unknown[] = [];
    for (const n of [1, 2, 3]) {
      expect(dep(r).asalto).toBe(n);
      const b = toBattle(tres, r);
      r = resolve(tres, b, fakeOutcome(tres, b, { winner: "A", time: 20 }));
      pasos.push({ asalto: n, fase: r.fase });
    }
    expect(r.fase).toBe("botin");
    const resueltas = r.cronica.filter((e) => e.tipo === "batallaResuelta");
    expect(resueltas).toHaveLength(1);
    expect(resueltas[0]).toMatchObject({ ut: 60, asaltos: 3 });
    expect(r.cronica.filter((e) => e.tipo === "asaltoResuelto")).toHaveLength(2);
    evidence("TC-686", "tres-asaltos.json", pasos);
  });
});

describe("TC-687 relevo entre asaltos", () => {
  it("TC-687 una caída del primer asalto queda bloqueada en el segundo; la reserva releva dentro de las plazas", () => {
    // Cuatro unidades y tres plazas: u4 empieza en la reserva.
    const run = jefe1(ctx4, 4);
    const b = toBattle(ctx4, run, ["u1", "u2", "u3"]);
    const r = resolve(ctx4, b, fakeOutcome(ctx4, b, { winner: "A", time: 30, caidas: ["u2"] }));
    const p = dep(r);
    expect(p.bloqueadas).toEqual(["u2"]);
    expect(p.maximo).toBe(Math.min(p.plazas, r.compania.length - 1));
    const bloq = applyAction(ctx4, r, { type: "desplegar", unidades: ["u1", "u2"] });
    expect(bloq.ok ? "" : bloq.code).toBe("UNIDAD_BLOQUEADA");
    const relevo = act(ctx4, r, { type: "desplegar", unidades: ["u1", "u3", "u4"] });
    expect(relevo.fase).toBe("batalla");
    expect(relevo.pendiente?.fase === "batalla" && relevo.pendiente.desplegadas).toEqual([
      "u1",
      "u3",
      "u4",
    ]);
    // Con muerte permanente la caída del primer asalto muere al ganar la parada.
    const fin = resolve(ctx4, relevo, fakeOutcome(ctx4, relevo, { winner: "A", time: 30 }));
    if (fin.muertePermanente) {
      expect(fin.compania.some((u) => u.key === "u2")).toBe(false);
      expect(fin.muertas.map((u) => u.key)).toContain("u2");
    }
    evidence("TC-687", "relevo.json", {
      pendiente: p,
      error: bloq,
      muertas: fin.muertas.map((u) => u.key),
    });
  });

  it("TC-687 en el modo clásico la caída del primer asalto vuelve al ganar la parada como caída", () => {
    const run0 = newRun(ctx4, 4, "guardia", { muertePermanente: false });
    const id = Object.values(run0.paradas).find((p) => p.acto === 1 && p.tipo === "jefe")?.id ?? "";
    const run = enter(ctx4, run0, id);
    const b = toBattle(ctx4, run, ["u1", "u2", "u3"]);
    const r = resolve(ctx4, b, fakeOutcome(ctx4, b, { winner: "A", time: 30, caidas: ["u2"] }));
    const fin = ganarParada(ctx4, r, { unidades: ["u1", "u3", "u4"] });
    expect(fin.compania.some((u) => u.key === "u2")).toBe(true);
    expect(fin.cronica.some((e) => e.tipo === "unidadCaida" && e.unidad === "u2")).toBe(true);
  });
});

describe("TC-688 resolución única de la parada", () => {
  it("TC-688 tramos, experiencia y provisiones una sola vez, con la suma de UT y las participantes de todos los asaltos", () => {
    const run = jefe1(ctx4, 4);
    const b1 = toBattle(ctx4, run, ["u1", "u2", "u3"]);
    const r1 = resolve(
      ctx4,
      b1,
      fakeOutcome(ctx4, b1, { winner: "A", time: 35, participantes: ["u1"] }),
    );
    const b2 = toBattle(ctx4, r1, ["u2", "u3", "u4"]);
    const r2 = resolve(
      ctx4,
      b2,
      fakeOutcome(ctx4, b2, { winner: "A", time: 47, participantes: ["u4"] }),
    );
    const ev = eventos(run, r2);
    const resueltas = ev.filter((e) => e.tipo === "batallaResuelta");
    expect(resueltas).toHaveLength(1);
    const br = resueltas[0];
    if (br?.tipo !== "batallaResuelta") throw new Error("sin batallaResuelta");
    expect(br.ut).toBe(82);
    expect(br.participantes).toEqual(["u1", "u4"]);
    expect(br.tramos).toBe(battleStretches(ctx4, run, 82));
    expect(r2.reloj - run.reloj).toBe(br.tramos);
    const xp = ev.filter((e) => e.tipo === "experienciaGanada" && e.causa === "batalla");
    expect(xp.map((e) => (e.tipo === "experienciaGanada" ? e.unidad : "")).sort()).toEqual([
      "u1",
      "u4",
    ]);
    expect(
      ev.filter((e) => e.tipo === "provisionesCambiadas" && e.causa === "batalla"),
    ).toHaveLength(1);
    expect(r2.fase).toBe("botin");
    expect(r2.pendiente?.fase === "botin" && r2.pendiente.participantes).toEqual(["u1", "u4"]);
    evidence("TC-688", "resolucion.json", { batallaResuelta: br, experiencia: xp });
  });
});

describe("TC-689 [alternativo] derrota en un asalto", () => {
  it("TC-689 [alternativo] perder el segundo asalto termina la senda sin avanzar el reloj", () => {
    const run = jefe1(ctx);
    const b1 = toBattle(ctx, run);
    const r1 = resolve(ctx, b1, fakeOutcome(ctx, b1, { winner: "A", time: 30 }));
    const b2 = toBattle(ctx, r1);
    const r2 = resolve(ctx, b2, fakeOutcome(ctx, b2, { winner: "B", time: 30 }));
    expect(r2.fase).toBe("fin");
    expect(r2.resultado).toBe("derrota");
    expect(r2.reloj).toBe(run.reloj);
    const br = eventos(r1, r2).find((e) => e.tipo === "batallaResuelta");
    expect(br).toMatchObject({ ganada: false, ut: 60 });
    evidence("TC-689", "derrota-asalto-2.json", eventos(r1, r2));
  });

  it("TC-689 [alternativo] si todas caen en el primer asalto no queda nadie para el siguiente: derrota", () => {
    const run = jefe1(ctx);
    expect(run.compania.length).toBeLessThanOrEqual(dep(run).maximo);
    const b = toBattle(ctx, run);
    const todas = run.compania.map((u) => u.key);
    const r = resolve(ctx, b, fakeOutcome(ctx, b, { winner: "A", time: 30, caidas: todas }));
    expect(r.fase).toBe("fin");
    expect(r.resultado).toBe("derrota");
    expect(eventos(b, r).find((e) => e.tipo === "batallaResuelta")).toMatchObject({
      ganada: false,
    });
    evidence("TC-689", "sin-unidades.json", eventos(b, r));
  });
});

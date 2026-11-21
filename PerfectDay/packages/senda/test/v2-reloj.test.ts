/**
 * Reloj por tramos (ESP-012 §4.3 y §4.4 reglas 1 a 3; reglas cerradas 1 a 6 del carril N; DEC-065):
 * TC-583 (día, franja, tramo y luz), TC-584 (marchas, descansos, acampar corto y vigilia), TC-585 [alternativo]
 * (plazo vencido y refuerzos; descanso sin provisiones) y TC-586 (tramos de batalla y reliquias de tiempo).
 */
import { describe, expect, it } from "vitest";
import type { EfectoReliquia } from "@perfectday/content";
import {
  awakeStretches,
  battleStretches,
  clockParts,
  deadlineReinforcements,
  inVigil,
  lightAt,
  marchStretches,
  nextSlotStart,
  slotAt,
  utPerStretch,
} from "../src/clock";
import { applyAction, arrivals, restOptions } from "../src/run";
import type { RunEvent, RunState, SendaCtx } from "../src/types";
import {
  act,
  fakeOutcome,
  lineal,
  newRun,
  randomRun,
  resolve,
  toBattle,
  withConfig,
} from "./helpers";
import { evidence, sendaCtx } from "./support";

const base = sendaCtx();
/** Configuración de prueba fijada en el test: 10 tramos por franja (§8.1). */
const ctx10 = withConfig(base, (c) => {
  c.reloj.tramosPorFranja = 10;
  c.reloj.utPorTramo = 10;
  c.reloj.utPorTramoMin = 3;
  c.reloj.tramosMinBatalla = 1;
  c.reloj.marchaMin = 1;
  c.reloj.plazo = 100;
  c.reloj.recargo = { tramosPorUnidad: 6, maxUnidades: 3, unidad: "unit.rival_morralla" };
  c.reloj.vigilia.tramos = 40;
  c.descansos.alto.tramos = 3;
  c.descansos.acampar.minimoTramos = 10;
});
const conReliquias = (run: RunState, ...ids: string[]): RunState => ({ ...run, reliquias: ids });
const efectosDe = (ctx: SendaCtx, id: string): readonly EfectoReliquia[] =>
  ctx.config.reliquias.lista.find((r) => r.id === id)?.efectos ?? [];

describe("TC-583 día, franja, tramo y luz", () => {
  it("TC-583 con 10 tramos por franja: valores exactos de día, franja y tramo", () => {
    const c = ctx10.config;
    const tabla = [0, 9, 10, 19, 20, 29, 30, 39, 40, 41, 135].map((reloj) => ({
      reloj,
      ...clockParts(c, reloj),
    }));
    expect(tabla.map((x) => [x.dia, x.franja, x.tramo])).toEqual([
      [1, "alba", 1],
      [1, "alba", 10],
      [1, "dia", 1],
      [1, "dia", 10],
      [1, "ocaso", 1],
      [1, "ocaso", 10],
      [1, "noche", 1],
      [1, "noche", 10],
      [2, "alba", 1],
      [2, "alba", 2],
      [4, "dia", 6],
    ]);
    expect(tabla.every((x) => x.tramosFranja === 10)).toBe(true);
    evidence("TC-583", "dia-franja-tramo.json", tabla);
  });

  it("TC-583 luz por franja: alba y ocaso dan crepúsculo; slotAt coincide con clockParts", () => {
    const c = ctx10.config;
    expect([0, 10, 20, 30, 40].map((r) => lightAt(c, r))).toEqual([
      "crepusculo",
      "dia",
      "crepusculo",
      "noche",
      "crepusculo",
    ]);
    for (let r = 0; r < 200; r++) expect(slotAt(c, r)).toBe(clockParts(c, r).franja);
  });

  it("TC-583 nextSlotStart: el primer reloj posterior en que empieza la franja", () => {
    const c = ctx10.config;
    expect(nextSlotStart(c, 0, "alba")).toBe(40);
    expect(nextSlotStart(c, 0, "ocaso")).toBe(20);
    expect(nextSlotStart(c, 20, "ocaso")).toBe(60);
    expect(nextSlotStart(c, 25, "alba")).toBe(40);
    expect(nextSlotStart(c, 39, "noche")).toBe(70);
  });

  it("TC-583 con la configuración del fichero: el día cambia cada 4 franjas y el tramo va de 1 a tramosPorFranja", () => {
    const c = base.config;
    const T = c.reloj.tramosPorFranja;
    let prev = clockParts(c, 0);
    expect(prev).toMatchObject({ dia: 1, franja: "alba", tramo: 1 });
    for (let r = 1; r < 8 * T * 4; r++) {
      const p = clockParts(c, r);
      expect(p.tramo).toBeGreaterThanOrEqual(1);
      expect(p.tramo).toBeLessThanOrEqual(T);
      expect(p.dia).toBeGreaterThanOrEqual(prev.dia);
      expect(p.dia).toBe(Math.floor(r / (4 * T)) + 1);
      prev = p;
    }
  });
});

describe("TC-584 marchas, descansos, acampar corto y vigilia", () => {
  it("TC-584 una marcha gasta sus tramos y arrivals anuncia el reloj de llegada", () => {
    const ctx = lineal(ctx10);
    const run = newRun(ctx, 3);
    const [l] = arrivals(ctx, run);
    if (!l) throw new Error("sin llegada");
    const parada = run.paradas[l.paradaId];
    expect(l.tramos).toBe(marchStretches(ctx, run, parada?.entrada ?? 0));
    expect(ctx.config.reloj.marchas).toContain(parada?.entrada);
    const r = applyAction(ctx, run, { type: "elegirParada", paradaId: l.paradaId });
    if (!r.ok) throw new Error(r.code);
    expect(r.run.reloj).toBe(l.reloj);
    expect(r.eventos).toContainEqual({
      tipo: "relojAvanzado",
      tramos: l.tramos,
      reloj: l.reloj,
      causa: "marcha",
    });
    expect(l.rival?.asaltos[0]?.units.length ?? 0).toBeGreaterThan(0);
  });

  it("TC-584 un alto gasta alto.tramos; acampar llega al inicio del alba o del ocaso", () => {
    const run = { ...newRun(ctx10, 4), reloj: 12, ultimaAcampada: 12 };
    const [alto, alba, ocaso] = restOptions(ctx10, run);
    expect(alto?.hasta).toBe(15);
    expect(alba?.hasta).toBe(40);
    expect(ocaso?.hasta).toBe(20);
    expect(alba?.coste.tramos).toBe(28);
    expect(ocaso?.comoAlto).toBe(true); // 8 tramos < minimoTramos (10): cuenta como un alto
    expect(alba?.comoAlto).toBe(false);
    const r = act(ctx10, run, { type: "descansar", descanso: "acamparAlba" });
    expect(r.reloj).toBe(40);
    expect(r.ultimaAcampada).toBe(40);
    const corto = act(ctx10, run, { type: "descansar", descanso: "acamparOcaso" });
    expect(corto.reloj).toBe(20);
    expect(corto.ultimaAcampada).toBe(12); // como un alto: no reinicia la vigilia
    evidence("TC-584", "descansos.json", { alto, alba, ocaso });
  });

  it("TC-584 la vigilia empieza al pasar de vigilia.tramos sin acampar y acampar la termina", () => {
    const run = { ...newRun(ctx10, 5), reloj: 38, ultimaAcampada: 0 };
    expect(inVigil(ctx10, run)).toBe(false);
    expect(awakeStretches(run)).toBe(38);
    const r = applyAction(ctx10, run, { type: "descansar", descanso: "alto" });
    if (!r.ok) throw new Error(r.code);
    expect(r.run.reloj).toBe(41);
    expect(inVigil(ctx10, r.run)).toBe(true);
    expect(r.eventos.some((e) => e.tipo === "vigiliaIniciada")).toBe(true);
    const enVigilia = { ...r.run, descansoUsado: false };
    const fin = applyAction(ctx10, enVigilia, { type: "descansar", descanso: "acamparOcaso" });
    if (!fin.ok) throw new Error(fin.code);
    expect(fin.run.reloj).toBe(60);
    expect(inVigil(ctx10, fin.run)).toBe(false);
    expect(fin.eventos.some((e) => e.tipo === "vigiliaTerminada")).toBe(true);
  });

  it("TC-584 invariantes con el senda.json real: el reloj nunca retrocede y toda acción avanza un entero", () => {
    const avances: number[] = [];
    for (let seed = 1; seed <= 15; seed++) {
      let prev = 0;
      const run = randomRun(base, seed, "guardia", (r) => {
        expect(Number.isInteger(r.reloj)).toBe(true);
        expect(r.reloj).toBeGreaterThanOrEqual(prev);
        prev = r.reloj;
      });
      for (const e of run.cronica) {
        if (e.tipo === "relojAvanzado") {
          expect(Number.isInteger(e.tramos) && e.tramos > 0).toBe(true);
          avances.push(e.tramos);
        }
      }
    }
    evidence("TC-584", "invariantes.json", { avances: avances.length, max: Math.max(...avances) });
  });
});

describe("TC-585 [alternativo] plazo vencido y refuerzos; descanso sin provisiones", () => {
  it("TC-585 [alternativo] refuerzos: 0 hasta el plazo; luego 1 por cada tramosPorUnidad empezados, con tope", () => {
    const run = newRun(ctx10, 6);
    const tabla = [99, 100, 101, 106, 107, 112, 113, 300].map((reloj) => [
      reloj,
      deadlineReinforcements(ctx10, run, reloj),
    ]);
    expect(tabla).toEqual([
      [99, 0],
      [100, 0],
      [101, 1],
      [106, 1],
      [107, 2],
      [112, 2],
      [113, 3],
      [300, 3],
    ]);
    evidence("TC-585", "refuerzos.json", tabla);
  });

  it("TC-585 [alternativo] pasado el plazo la parada trae los refuerzos en el primer asalto, con su aviso, y plazoVencido sale una vez", () => {
    const ctx = lineal(ctx10);
    const run0 = newRun(ctx, 7);
    const run = { ...run0, reloj: 108, ultimaAcampada: 108 };
    const [l] = arrivals(ctx, run);
    if (!l?.rival) throw new Error("sin rival");
    const esperado = deadlineReinforcements(ctx, run, l.reloj);
    expect(l.refuerzosPlazo).toBe(esperado);
    expect(l.rival.refuerzosPlazo).toBe(esperado);
    const u = l.rival.asaltos[0]?.units ?? [];
    expect(
      u.filter((x) => x.unitId === ctx.config.reloj.recargo.unidad && x.rank === 1).length,
    ).toBeGreaterThanOrEqual(esperado);
    expect(l.rival.avisos).toContain("refuerzos");
    // Se cruza el plazo una sola vez.
    const antes = { ...run0, reloj: 98, ultimaAcampada: 98 };
    const ev: RunEvent[] = [];
    let r = antes;
    for (let k = 0; k < 3 && r.fase === "mapa"; k++) {
      const res = applyAction(
        ctx,
        { ...r, descansoUsado: false },
        { type: "descansar", descanso: "alto" },
      );
      if (!res.ok) throw new Error(res.code);
      ev.push(...res.eventos);
      r = res.run;
    }
    expect(ev.filter((e) => e.tipo === "plazoVencido")).toHaveLength(1);
    expect(r.resultado).toBe("en_curso");
  });

  it("TC-585 [alternativo] un descanso sin provisiones gasta sus tramos pero no cura ni cobra", () => {
    const run0 = newRun(ctx10, 8);
    const run = {
      ...run0,
      reloj: 5,
      ultimaAcampada: 5,
      provisiones: 0,
      compania: run0.compania.map((u) => ({ ...u, pv: 1 })),
    };
    const [alto] = restOptions(ctx10, run);
    expect(alto?.pagado).toBe(false);
    expect(alto?.cura).toBe(0);
    const r = act(ctx10, run, { type: "descansar", descanso: "alto" });
    expect(r.reloj).toBe(5 + ctx10.config.descansos.alto.tramos);
    expect(r.provisiones).toBe(0);
    expect(r.compania.every((u) => u.pv === 1)).toBe(true);
  });
});

describe("TC-586 tramos de batalla y reliquias de tiempo", () => {
  const UT = [9, 10, 19, 38, 80];

  it("TC-586 con utPorTramo 10: 9, 10, 19, 38 y 80 UT gastan 1, 1, 1, 3 y 8 tramos; con Clepsidra 0, 0, 0, 2 y 7", () => {
    const ctx = withConfig(ctx10, (c) => {
      const r = c.reliquias.lista.find((x: { id: string }) => x.id === "clepsidra");
      r.efectos = [{ kind: "tramosBatalla", gratis: 1, extra: 0 }];
    });
    const run = newRun(ctx, 9);
    const sin = UT.map((ut) => battleStretches(ctx, run, ut));
    const con = UT.map((ut) => battleStretches(ctx, conReliquias(run, "clepsidra"), ut));
    expect(sin).toEqual([1, 1, 1, 3, 8]);
    expect(con).toEqual([0, 0, 0, 2, 7]);
    evidence("TC-586", "tramos-de-batalla.json", { ut: UT, sin, clepsidra: con });
  });

  it("TC-586 Clepsidra (tramosBatalla gratis) con sus datos", () => {
    const run = conReliquias(newRun(ctx10, 10), "clepsidra");
    const [e] = efectosDe(ctx10, "clepsidra");
    expect(e?.kind).toBe("tramosBatalla");
    const g = e?.kind === "tramosBatalla" ? e.gratis : 0;
    for (const ut of UT)
      expect(battleStretches(ctx10, run, ut)).toBe(
        Math.max(0, Math.max(1, Math.floor(ut / 10)) - g),
      );
  });

  it("TC-586 Reloj del coloso (utPorTramo delta) con suelo utPorTramoMin", () => {
    const run = conReliquias(newRun(ctx10, 11), "reloj_del_coloso");
    const e = efectosDe(ctx10, "reloj_del_coloso").find((x) => x.kind === "utPorTramo");
    const d = e?.kind === "utPorTramo" ? e.delta : 0;
    expect(d).toBeLessThan(0);
    const upt = Math.max(3, 10 + d);
    expect(utPerStretch(ctx10, run)).toBe(upt);
    for (const ut of UT)
      expect(battleStretches(ctx10, run, ut)).toBe(Math.max(1, Math.floor(ut / upt)));
    const suelo = withConfig(ctx10, (c) => (c.reloj.utPorTramo = 4));
    expect(utPerStretch(suelo, run)).toBe(3);
  });

  it("TC-586 Arena espesa (tramosBatalla extra)", () => {
    const run = conReliquias(newRun(ctx10, 12), "arena_espesa");
    const [e] = efectosDe(ctx10, "arena_espesa");
    const x = e?.kind === "tramosBatalla" ? e.extra : 0;
    expect(x).toBeGreaterThan(0);
    for (const ut of UT)
      expect(battleStretches(ctx10, run, ut)).toBe(Math.max(1, Math.floor(ut / 10)) + x);
  });

  it("TC-586 Reloj de sol y Reloj maldito (marcha tramos), con mínimo marchaMin", () => {
    const run = newRun(ctx10, 13);
    for (const id of ["reloj_de_sol", "reloj_maldito"]) {
      const [e] = efectosDe(ctx10, id);
      const t = e?.kind === "marcha" ? e.tramos : 0;
      expect(t).not.toBe(0);
      for (const b of [1, 2, 3, 4]) {
        expect(marchStretches(ctx10, conReliquias(run, id), b)).toBe(Math.max(1, b + t));
      }
    }
  });

  it("TC-586 Tambor de marcha forzada (marcha factor), redondeando hacia arriba", () => {
    const run = conReliquias(newRun(ctx10, 14), "tambor_de_marcha_forzada");
    const e = efectosDe(ctx10, "tambor_de_marcha_forzada").find((x) => x.kind === "marcha");
    const f = e?.kind === "marcha" ? e.factor : 1;
    expect(f).toBeLessThan(1);
    for (const b of [1, 2, 3, 4, 5])
      expect(marchStretches(ctx10, run, b)).toBe(Math.max(1, Math.ceil(b * f - 1e-9)));
  });

  it("TC-586 resolveBattle avanza el reloj battleStretches de las UT de la batalla al ganar", () => {
    const ctx = lineal(ctx10);
    const run = toBattle(ctx, newRun(ctx, 15));
    for (const ut of [9, 38, 80]) {
      const r = resolve(ctx, run, fakeOutcome(ctx, run, { winner: "A", time: ut }));
      const t = battleStretches(ctx, run, ut);
      expect(r.reloj).toBe(run.reloj + t);
      const br = r.cronica.find((e) => e.tipo === "batallaResuelta");
      expect(br?.tipo === "batallaResuelta" ? br.tramos : -1).toBe(t);
    }
  });
});

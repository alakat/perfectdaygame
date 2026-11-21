/**
 * Muerte permanente y modo clásico (ESP-012 §4.4, regla 7; reglas cerradas 10, 11 y 15 del carril N; DEC-080):
 * TC-592 (muerte y plaza), TC-593 (modo clásico), TC-594 [alternativo] (derrota en los dos modos; el modo no
 * cambia) y TC-595 (recluta de campamento, soloModo, Último aliento, puntuación y compartir).
 */
import { describe, expect, it } from "vitest";
import { availableRelics } from "../src/effects";
import { marketPending } from "../src/market";
import { applyAction, createRun, legalActions } from "../src/run";
import { runScore, runUnlocks, shareText } from "../src/score";
import { enterStop } from "../src/stops";
import type { Parada, RunState, SendaCtx } from "../src/types";
import { fakeOutcome, lineal, newRun, randomRun, resolve, toBattle, withConfig } from "./helpers";
import { evidence, sendaCtx } from "./support";

const base = sendaCtx();
const ctx: SendaCtx = lineal(base);
const tipos = (r: RunState) => r.cronica.map((e) => e.tipo);
const parada = (tipo: Parada["tipo"], acto = 1): Parada => ({
  id: `a${acto}e2p0`,
  acto,
  etapa: 2,
  tipo,
  siguientes: [],
  entrada: null,
});

describe("TC-592 muerte permanente: quien cae muere y la plaza se conserva", () => {
  it("TC-592 la caída sale de compania, pasa a muertas y hay unidadMuerta sin unidadCaida ni cicatriz", () => {
    const run = toBattle(ctx, newRun(ctx, 1));
    expect(run.muertePermanente).toBe(true);
    const antes = run.compania.find((u) => u.key === "u2");
    const fin = resolve(ctx, run, fakeOutcome(ctx, run, { winner: "A", time: 30, caidas: ["u2"] }));
    expect(fin.compania.some((u) => u.key === "u2")).toBe(false);
    const muerta = fin.muertas.find((u) => u.key === "u2");
    expect(muerta?.pv).toBe(0);
    expect(muerta?.historial.caidas).toBe(antes?.historial.caidas);
    const ev = fin.cronica.find((e) => e.tipo === "unidadMuerta");
    expect(ev).toMatchObject({ unidad: "u2", causa: "muertePermanente" });
    expect(tipos(fin)).not.toContain("unidadCaida");
    expect(tipos(fin)).not.toContain("cicatrizRecibida");
    expect(fin.plazas).toBe(run.plazas);
    expect(fin.diaEnCurso.bajas).toBe(1);
    evidence("TC-592", "muerte.json", { muertas: fin.muertas, evento: ev, plazas: fin.plazas });
  });

  it("TC-592 una muerta no cobra experiencia aunque participara", () => {
    const run = toBattle(ctx, newRun(ctx, 2));
    const fin = resolve(ctx, run, fakeOutcome(ctx, run, { winner: "A", time: 30, caidas: ["u1"] }));
    expect(fin.cronica.some((e) => e.tipo === "experienciaGanada" && e.unidad === "u1")).toBe(
      false,
    );
  });
});

describe("TC-593 modo clásico: las caídas vuelven", () => {
  it("TC-593 sin muerte permanente la caída vuelve con pvRetorno, hay unidadCaida y cobra si participó", () => {
    const run = toBattle(ctx, newRun(ctx, 3, "guardia", { muertePermanente: false }));
    expect(run.muertePermanente).toBe(false);
    const fin = resolve(ctx, run, fakeOutcome(ctx, run, { winner: "A", time: 30, caidas: ["u2"] }));
    const u2 = fin.compania.find((u) => u.key === "u2");
    expect(u2).toBeDefined();
    expect(u2?.historial.caidas).toBe(1);
    expect(fin.muertas).toEqual([]);
    expect(fin.cronica.find((e) => e.tipo === "unidadCaida")).toMatchObject({ unidad: "u2" });
    expect(fin.cronica.some((e) => e.tipo === "experienciaGanada" && e.unidad === "u2")).toBe(true);
    expect(fin.cronica.some((e) => e.tipo === "unidadMuerta")).toBe(false);
    evidence("TC-593", "modo-clasico.json", {
      u2,
      caida: fin.cronica.find((e) => e.tipo === "unidadCaida"),
    });
  });

  it("TC-593 en el modo clásico el campamento no ofrece recluta", () => {
    const run = enterStop(
      ctx,
      newRun(ctx, 4, "guardia", { muertePermanente: false }),
      parada("campamento"),
      [],
    );
    expect(run.pendiente?.fase === "campamento" ? run.pendiente.recluta : "x").toBeNull();
  });
});

describe("TC-594 [alternativo] derrota en los dos modos y modo inmutable", () => {
  it("TC-594 [alternativo] derrota, empate o atascada terminan la senda en los dos modos sin resolver caídas", () => {
    const filas: string[] = [];
    for (const muertePermanente of [true, false]) {
      for (const o of [
        { winner: "B" as const, ended: true },
        { winner: null, ended: true },
        { winner: null, ended: false },
      ]) {
        const run = toBattle(ctx, newRun(ctx, 5, "guardia", { muertePermanente }));
        const fin = resolve(ctx, run, fakeOutcome(ctx, run, { ...o, time: 30, caidas: ["u1"] }));
        expect(fin.fase).toBe("fin");
        expect(fin.resultado).toBe("derrota");
        expect(fin.reloj).toBe(run.reloj);
        expect(tipos(fin)).not.toContain("unidadMuerta");
        expect(tipos(fin)).not.toContain("unidadCaida");
        filas.push(
          `${muertePermanente ? "permanente" : "clasico"} ${String(o.winner)} ${o.ended} → ${fin.resultado}`,
        );
      }
    }
    evidence("TC-594", "derrotas.json", filas);
  });

  it("TC-594 [alternativo] el modo por defecto es el de modos.porDefecto y no cambia durante la senda", () => {
    const c = withConfig(base, (x) => (x.modos.porDefecto = "clasico"));
    const r = createRun(c, { seed: 6, companyId: "guardia" });
    expect(r.ok && r.run.muertePermanente).toBe(false);
    const r2 = createRun(base, { seed: 6, companyId: "guardia" });
    expect(r2.ok && r2.run.muertePermanente).toBe(base.config.modos.porDefecto === "permanente");
    expect(r2.ok && r2.eventos[0]).toMatchObject({ tipo: "sendaIniciada", muertePermanente: true });
    for (const muertePermanente of [true, false]) {
      randomRun(
        base,
        7,
        "guardia",
        (run) => expect(run.muertePermanente).toBe(muertePermanente),
        false,
        { muertePermanente },
      );
    }
  });
});

describe("TC-595 recluta de campamento, soloModo, Último aliento, puntuación y compartir", () => {
  it("TC-595 con muerte permanente el campamento ofrece un recluta del rango del acto que se compra con su id", () => {
    const run = enterStop(
      ctx,
      { ...newRun(ctx, 8), provisiones: 1000 },
      parada("campamento", 2),
      [],
    );
    const p = run.pendiente;
    if (p?.fase !== "campamento") throw new Error("fase");
    expect(p.recluta?.id).toBe("recluta.campamento");
    expect(p.recluta?.unidad?.rank).toBe(2);
    expect(legalActions(ctx, run)).toContainEqual({
      type: "comprar",
      articuloId: "recluta.campamento",
    });
    const r = applyAction(ctx, run, { type: "comprar", articuloId: "recluta.campamento" });
    if (!r.ok) throw new Error(r.code);
    expect(r.run.compania).toHaveLength(run.compania.length + 1);
    expect(r.run.fase).toBe("campamento");
    const otro = applyAction(ctx, run, { type: "comprar", articuloId: "plaza" });
    expect(otro.ok ? "" : otro.code).toBe("OPCION_DESCONOCIDA");
    const sin = withConfig(ctx, (c) => (c.modos.muertePermanente.reclutaEnCampamento = 0));
    const r0 = enterStop(sin, newRun(sin, 8), parada("campamento"), []);
    expect(r0.pendiente?.fase === "campamento" ? r0.pendiente.recluta : "x").toBeNull();
    evidence("TC-595", "recluta-campamento.json", p.recluta);
  });

  it("TC-595 con muerte permanente el mercado ofrece al menos reclutasMinMercado reclutas", () => {
    const c = withConfig(ctx, (x) => (x.mercado.reclutas.ofertas = 0));
    const run = { ...newRun(c, 9), fase: "mercado" as const };
    const p = marketPending(c, run, parada("mercado"));
    const n = p.fase === "mercado" ? p.articulos.filter((a) => a.tipo === "recluta").length : 0;
    expect(n).toBe(c.config.modos.muertePermanente.reclutasMinMercado);
    const clasico = { ...run, muertePermanente: false };
    const p2 = marketPending(c, clasico, parada("mercado"));
    expect(
      p2.fase === "mercado" ? p2.articulos.filter((a) => a.tipo === "recluta").length : -1,
    ).toBe(0);
  });

  it("TC-595 soloModo: las reliquias de pvRetorno solo en el clásico y Último aliento solo con muerte permanente", () => {
    const lista = base.config.reliquias.lista;
    const pvRetorno = lista.filter((r) => r.efectos.some((e) => e.kind === "pvRetorno"));
    expect(pvRetorno.length).toBeGreaterThan(0);
    expect(pvRetorno.every((r) => r.soloModo === "clasico")).toBe(true);
    expect(lista.find((r) => r.id === "ultimo_aliento")?.soloModo).toBe("permanente");
    const perm = newRun(base, 10);
    const clas = newRun(base, 10, "guardia", { muertePermanente: false });
    const todas = (r: RunState) => [
      ...availableRelics(base, r, "reliquia"),
      ...availableRelics(base, r, "pacto"),
      ...availableRelics(base, r, "maldicion"),
    ];
    expect(todas(perm)).toContain("ultimo_aliento");
    expect(todas(clas)).not.toContain("ultimo_aliento");
    for (const r of pvRetorno) {
      expect(todas(perm)).not.toContain(r.id);
      expect(todas(clas)).toContain(r.id);
    }
  });

  it("TC-595 Último aliento salva con 1 PV a la primera unidad caída (por orden de evento)", () => {
    const run = { ...toBattle(ctx, newRun(ctx, 11)), reliquias: ["ultimo_aliento"] };
    const fin = resolve(
      ctx,
      run,
      fakeOutcome(ctx, run, { winner: "A", time: 30, caidas: ["u3", "u1"] }),
    );
    expect(fin.compania.find((u) => u.key === "u3")?.pv).toBe(1);
    expect(fin.compania.some((u) => u.key === "u1")).toBe(false);
    expect(fin.muertas.map((u) => u.key)).toEqual(["u1"]);
  });

  it("TC-595 la puntuación del mismo recorrido es multPuntuacion veces mayor y shareText nombra el modo", () => {
    const run = randomRun(base, 12, "guardia", undefined, true);
    expect(run.resultado).not.toBe("en_curso");
    const clasico = { ...run, muertePermanente: false };
    const sp = runScore(base, run);
    const sc = runScore(base, clasico);
    const mult = base.config.modos.muertePermanente.multPuntuacion;
    expect(sp.multiplicador).toBe(mult);
    expect(sc.multiplicador).toBe(1);
    expect(sp.total).toBe(Math.round(sc.total * mult));
    const l1p = shareText(base, run).split("\n")[0];
    const l1c = shareText(base, clasico).split("\n")[0];
    expect(l1p).toContain("muerte permanente");
    expect(l1p).not.toContain("sin muerte permanente");
    expect(l1c).toContain("sin muerte permanente");
    evidence("TC-595", "puntuacion-y-compartir.json", { permanente: sp, clasico: sc, l1p, l1c });
  });

  it("TC-595 runUnlocks no depende del modo", () => {
    const run = randomRun(base, 13, "guardia", undefined, true);
    expect(runUnlocks(base, run)).toEqual(
      runUnlocks(base, { ...run, muertePermanente: !run.muertePermanente }),
    );
  });
});

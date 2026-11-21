/**
 * Experiencia (ESP-012 §4.4, reglas 4 y 5; reglas cerradas 7, 8, 9 y 21 del carril N; DEC-066): TC-582 (renombrado
 * galón → experiencia), TC-587 (reparto por participación, botín y encuentro de pago) y TC-588 [alternativo].
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { DomainEvent } from "@perfectday/rules-core";
import { battleSetup, participants } from "../src/battle";
import { applyAction, legalActions } from "../src/run";
import { enterStop } from "../src/stops";
import type { Parada, RunEvent, RunState, SendaCtx } from "../src/types";
import {
  act,
  fakeOutcome,
  lineal,
  newRun,
  resolve,
  resolverAscensos,
  strike,
  toBattle,
  withConfig,
} from "./helpers";
import { evidence, sendaCtx } from "./support";

const base = sendaCtx();
const PROJECT = join(__dirname, "../../..");
const ganadas = (eventos: readonly RunEvent[], key: string) =>
  eventos
    .filter(
      (e): e is Extract<RunEvent, { tipo: "experienciaGanada" }> => e.tipo === "experienciaGanada",
    )
    .filter((e) => e.unidad === key);
const total = (run: RunState, key: string) =>
  run.compania.find((u) => u.key === key)?.experiencia ?? 0;

/** Contexto lineal con umbrales inalcanzables (los ascensos no interfieren) y un botín solo de «Experiencia». */
const ctxExp: SendaCtx = withConfig(lineal(base), (c) => {
  c.experiencia.umbrales = { "2": 100000, "3": 200000, "4": 300000, "5": 400000 };
  c.botin.tabla = c.botin.tabla.filter((b: { id: string }) => b.id === "experiencia");
  c.botin.opciones = 1;
});

/** Golpe con daño de una unidad de la compañía a la primera rival: la hace la más valiosa. */
function golpe(run: RunState, key: string): DomainEvent {
  const setup = battleSetup(ctxExp, run);
  const id = Object.entries(setup.unidades).find(([, k]) => k === key)?.[0] ?? "A1";
  return { ...(strike(id, "B1") as object), damage: 5 } as unknown as DomainEvent;
}

describe("TC-582 renombrado de galones a experiencia", () => {
  it("TC-582 no queda «galón» en el núcleo, el esquema ni los datos (salvo bots/, del carril S)", () => {
    const ficheros = [
      ...readdirSync(join(PROJECT, "packages/senda/src"))
        .filter((f) => f.endsWith(".ts"))
        .map((f) => join(PROJECT, "packages/senda/src", f)),
      join(PROJECT, "packages/content/src/senda.ts"),
      join(PROJECT, "packages/content/data/senda.json"),
    ];
    const hallados = ficheros.filter((f) => /gal[oó]n/i.test(readFileSync(f, "utf8")));
    expect(hallados).toEqual([]);
    evidence("TC-582", "sin-galones.json", {
      revisados: ficheros.map((f) => f.slice(PROJECT.length + 1)),
    });
  });

  it("TC-582 la configuración, la unidad, el botín, la aflicción y el evento usan «experiencia»", () => {
    const c = base.config as unknown as Record<string, unknown>;
    expect(c.galones).toBeUndefined();
    expect(base.config.experiencia.umbrales).toBeDefined();
    const run = newRun(base, 1);
    expect(run.compania.every((u) => u.experiencia === 0)).toBe(true);
    const botin = base.config.botin.tabla.find((b) => b.id === "experiencia");
    expect(botin?.name).toBe("Experiencia");
    expect(botin?.efectos.some((e) => e.kind === "experiencia")).toBe(true);
    expect(base.config.aflicciones.lista.some((a) => a.efecto.kind === "sinExperiencia")).toBe(
      true,
    );
    const r = toBattle(ctxExp, newRun(ctxExp, 2));
    const fin = resolve(ctxExp, r, fakeOutcome(ctxExp, r, { winner: "A", time: 30 }));
    expect(fin.cronica.some((e) => e.tipo === "experienciaGanada")).toBe(true);
  });

  it("TC-582 la experiencia es acumulada: no se reinicia al ascender", () => {
    const ctx = withConfig(lineal(base), (c) => {
      c.experiencia.umbrales = { "2": 1, "3": 100000, "4": 200000, "5": 300000 };
    });
    const r = toBattle(ctx, newRun(ctx, 3));
    const botin = resolve(ctx, r, fakeOutcome(ctx, r, { winner: "A", time: 30 }));
    const eleccion = legalActions(ctx, botin).find((x) => x.type === "elegirBotin");
    if (!eleccion) throw new Error("sin botín");
    const fin = resolverAscensos(ctx, act(ctx, botin, eleccion));
    expect(fin.cronica.some((e) => e.tipo === "ascenso")).toBe(true);
    const u = fin.compania.find((x) => x.rank === 2);
    expect(u?.experiencia).toBeGreaterThanOrEqual(ctx.config.experiencia.porBatalla);
  });
});

describe("TC-587 experiencia por participación, botín y encuentro de pago", () => {
  it("TC-587 participants: ataques, contraataques, hechizos y ser objetivo del bando B; moverse no cuenta", () => {
    const run = toBattle(ctxExp, newRun(ctxExp, 4));
    const setup = battleSetup(ctxExp, run);
    const ids = Object.keys(setup.unidades);
    const [a1, a2, a3] = ids;
    const evs = [
      strike(a1 ?? "A1", "B1"),
      { ...(strike("B1", a2 ?? "A2") as object), type: "CounterAttackResolved" },
      { type: "UnitMoved", unitId: a3 ?? "A3" },
    ] as unknown as DomainEvent[];
    const p = participants(setup, evs);
    expect(p).toEqual([setup.unidades[a1 ?? ""], setup.unidades[a2 ?? ""]].sort());
    const hechizo = [
      { type: "SpellEffectResolved", casterId: a3, targetId: "B1" },
    ] as unknown as DomainEvent[];
    expect(participants(setup, hechizo)).toEqual([setup.unidades[a3 ?? ""]]);
  });

  it("TC-587 reparto: porBatalla a las participantes, masValiosa a la más valiosa si participó; elite y jefe suman lo suyo", () => {
    const run0 = newRun(ctxExp, 5);
    const run = toBattle(ctxExp, run0, ["u1", "u2"]);
    const cfg = ctxExp.config.experiencia;
    const out = resolve(
      ctxExp,
      run,
      fakeOutcome(ctxExp, run, { winner: "A", time: 30, participantes: ["u1"] }),
    );
    expect(total(out, "u1")).toBe(cfg.porBatalla);
    expect(total(out, "u2")).toBe(0); // desplegada sin eventos
    expect(total(out, "u3")).toBe(0); // reserva
    const br = out.cronica.find((e) => e.tipo === "batallaResuelta");
    expect(br?.tipo === "batallaResuelta" ? br.participantes : []).toEqual(["u1"]);
    // La más valiosa, con un golpe con daño.
    const o = fakeOutcome(ctxExp, run, { winner: "A", time: 30 });
    const conMvp = resolve(ctxExp, run, { ...o, events: [...o.events, golpe(run, "u2")] });
    expect(total(conMvp, "u2")).toBe(cfg.porBatalla + cfg.masValiosa);
    // Élite y jefe.
    const p = run.pendiente;
    if (p?.fase !== "batalla") throw new Error("fase");
    const tabla: Record<string, number> = {};
    for (const tipo of ["elite", "jefe"] as const) {
      const r = { ...run, pendiente: { ...p, tipo } };
      const x = resolve(
        ctxExp,
        r,
        fakeOutcome(ctxExp, r, { winner: "A", time: 30, participantes: ["u1"] }),
      );
      tabla[tipo] = total(x, "u1");
      expect(total(x, "u1")).toBe(cfg.porBatalla + cfg[tipo]);
    }
    evidence("TC-587", "reparto.json", {
      cfg,
      u1: total(out, "u1"),
      conMvp: total(conMvp, "u2"),
      tabla,
    });
  });

  it("TC-587 botín «Experiencia»: solo a las participantes de la batalla recién ganada", () => {
    const run = toBattle(ctxExp, newRun(ctxExp, 6), ["u1", "u2"]);
    const r = resolve(
      ctxExp,
      run,
      fakeOutcome(ctxExp, run, { winner: "A", time: 30, participantes: ["u2"] }),
    );
    expect(r.fase).toBe("botin");
    expect(r.pendiente?.fase === "botin" ? r.pendiente.participantes : []).toEqual(["u2"]);
    const acciones = legalActions(ctxExp, r).filter((a) => a.type === "elegirBotin");
    expect(acciones.map((a) => (a.type === "elegirBotin" ? a.unidad : null))).toEqual(["u2"]);
    const antes = total(r, "u2");
    const fin = act(ctxExp, r, { type: "elegirBotin", opcionId: "experiencia", unidad: "u2" });
    const cant = ctxExp.config.botin.tabla[0]?.efectos.find((e) => e.kind === "experiencia");
    expect(total(fin, "u2")).toBe(antes + (cant?.kind === "experiencia" ? cant.cantidad : 0));
  });

  it("TC-587 encuentro de entrenamiento: cobra sus provisiones y da la experiencia a la unidad elegida, también de la reserva", () => {
    const ctx = withConfig(ctxExp, (c) => {
      c.encuentros = c.encuentros.filter((e: { id: string }) => e.id === "entrenamiento_alba");
    });
    const def = ctx.config.encuentros[0];
    const op = def?.opciones.find((o) => o.id === "entrenar");
    const coste = op?.coste?.provisiones ?? 0;
    const exp = op?.efectos.find((e) => e.kind === "experiencia");
    expect(coste).toBeGreaterThan(0);
    const run = encrucijada(ctx, { ...newRun(ctx, 7), provisiones: coste + 5 });
    const legales = legalActions(ctx, run).filter(
      (a) => a.type === "elegirOpcion" && a.opcionId === "entrenar",
    );
    expect(legales.length).toBe(run.compania.length);
    const fin = act(ctx, run, { type: "elegirOpcion", opcionId: "entrenar", unidad: "u3" });
    expect(fin.provisiones).toBe(5);
    expect(total(fin, "u3")).toBe(exp?.kind === "experiencia" ? exp.cantidad : -1);
  });

  it("TC-587 ningún encuentro ni mal encuentro de senda.json da experiencia sin coste", () => {
    const opciones = [...base.config.encuentros, ...base.config.malosEncuentros.lista].flatMap(
      (e) => e.opciones,
    );
    const conExp = opciones.filter((o) => o.efectos.some((e) => e.kind === "experiencia"));
    expect(conExp.map((o) => o.id).sort()).toEqual(["entrenar", "escuchar"]);
    expect(conExp.every((o) => (o.coste?.provisiones ?? 0) > 0)).toBe(true);
  });
});

/** Senda en una encrucijada del primer encuentro de la configuración (entrada directa en la parada). */
function encrucijada(ctx: SendaCtx, run: RunState): RunState {
  const parada: Parada = {
    id: "a1e2p0",
    acto: 1,
    etapa: 2,
    tipo: "encrucijada",
    siguientes: [],
    entrada: null,
  };
  return enterStop(ctx, run, parada, []);
}

describe("TC-588 [alternativo] quién no gana experiencia", () => {
  it("TC-588 [alternativo] una desplegada sin eventos, la reserva y una con sinExperiencia reciben 0", () => {
    const ctx = withConfig(ctxExp, (c) => {
      c.aflicciones.lista.push({
        id: "prueba_sin_exp",
        name: "Sin experiencia",
        description: "Prueba.",
        duracion: 5,
        efecto: { kind: "sinExperiencia" },
      });
    });
    const run0 = newRun(ctx, 8);
    const conAfl = {
      ...run0,
      compania: run0.compania.map((u) =>
        u.key === "u1" ? { ...u, aflicciones: [{ id: "prueba_sin_exp", restantes: 5 }] } : u,
      ),
    };
    const run = toBattle(ctx, conAfl, ["u1", "u2"]);
    const out = resolve(
      ctx,
      run,
      fakeOutcome(ctx, run, { winner: "A", time: 30, participantes: ["u1"] }),
    );
    expect(total(out, "u1")).toBe(0);
    expect(total(out, "u2")).toBe(0);
    expect(total(out, "u3")).toBe(0);
    expect(ganadas(out.cronica, "u1")).toEqual([]);
  });

  it("TC-588 [alternativo] botín «Experiencia» a una no participante: OBJETIVO_INVALIDO y no está entre las legales", () => {
    const run = toBattle(ctxExp, newRun(ctxExp, 9), ["u1", "u2"]);
    const r = resolve(
      ctxExp,
      run,
      fakeOutcome(ctxExp, run, { winner: "A", time: 30, participantes: ["u1"] }),
    );
    const res = applyAction(ctxExp, r, {
      type: "elegirBotin",
      opcionId: "experiencia",
      unidad: "u3",
    });
    expect(res.ok ? "" : res.code).toBe("OBJETIVO_INVALIDO");
    const res2 = applyAction(ctxExp, r, {
      type: "elegirBotin",
      opcionId: "experiencia",
      unidad: "u2",
    });
    expect(res2.ok ? "" : res2.code).toBe("OBJETIVO_INVALIDO");
    expect(legalActions(ctxExp, r).some((a) => a.type === "elegirBotin" && a.unidad === "u3")).toBe(
      false,
    );
    evidence("TC-588", "botin-no-participante.json", {
      u3: res.ok ? null : res.code,
      u2: res2.ok ? null : res2.code,
    });
  });

  it("TC-588 [alternativo] sin provisiones, el encuentro de entrenamiento no es legal", () => {
    const ctx = withConfig(ctxExp, (c) => {
      c.encuentros = c.encuentros.filter((e: { id: string }) => e.id === "entrenamiento_alba");
    });
    const run = encrucijada(ctx, { ...newRun(ctx, 10), provisiones: 0 });
    const op =
      run.pendiente?.fase === "encrucijada"
        ? run.pendiente.opciones.find((o) => o.id === "entrenar")
        : null;
    expect(op?.disponible).toBe(false);
    expect(op?.motivo).toBe("PROVISIONES_INSUFICIENTES");
    expect(
      legalActions(ctx, run).some((a) => a.type === "elegirOpcion" && a.opcionId === "entrenar"),
    ).toBe(false);
    const res = applyAction(ctx, run, { type: "elegirOpcion", opcionId: "entrenar", unidad: "u1" });
    expect(res.ok ? "" : res.code).toBe("PROVISIONES_INSUFICIENTES");
  });
});

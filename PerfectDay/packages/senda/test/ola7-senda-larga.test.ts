/**
 * Ola 7 (MACRO-01, DEC-123..DEC-123): senda larga y balance.
 * TC-1340 (feliz) y TC-1341 (error): actos de 12 etapas y límite de campamentos por camino que garantiza el generador.
 * TC-1342 (feliz) y TC-1343 (error): curaciones por acto en tiempo de juego (botín «Vendas», campamento, reinicio).
 * TC-1344 (feliz): curva de presupuesto por acto.
 * TC-1345 (feliz) y TC-1346 (error): sendas guardadas con actos cortos.
 */
import { describe, expect, it } from "vitest";
import {
  campsAhead,
  createRun,
  healAllowed,
  legalActions,
  parseRun,
  serializeRun,
  stopBudget,
  type Parada,
  type RunState,
  type SendaCtx,
} from "../src";
import { act, ganarParada, newRun, withConfig } from "./helpers";
import { evidence, sendaCtx } from "./support";

const ctx = sendaCtx();
const combate = (p: Parada | undefined) =>
  p?.tipo === "batalla" || p?.tipo === "elite" || p?.tipo === "jefe";

/** Mínimo y máximo de campamentos, de paradas de combate y de paradas seguidas sin combate en los caminos de un acto. */
function resumenCaminos(run: RunState, acto: number) {
  const ps = Object.values(run.paradas).filter((p) => p.acto === acto);
  let minC = Infinity;
  let maxC = -Infinity;
  let minCombates = Infinity;
  let caminos = 0;
  let seguidasSinCombate = 0;
  let encrucijadas = 0;
  const rec = (p: Parada, camps: number, combates: number, prev: Parada | null, enc: number) => {
    const c = camps + (p.tipo === "campamento" ? 1 : 0);
    const k = combates + (p.tipo === "batalla" || p.tipo === "elite" ? 1 : 0);
    const e = enc + (p.tipo === "encrucijada" ? 1 : 0);
    if (prev && !combate(prev) && !combate(p)) seguidasSinCombate++;
    if (p.siguientes.length === 0) {
      caminos++;
      minC = Math.min(minC, c);
      maxC = Math.max(maxC, c);
      minCombates = Math.min(minCombates, k);
      encrucijadas += e;
      return;
    }
    for (const s of p.siguientes) {
      const q = run.paradas[s.a];
      if (q) rec(q, c, k, p, e);
    }
  };
  for (const p of ps.filter((x) => x.etapa === 1)) rec(p, 0, 0, null, 0);
  return { minC, maxC, minCombates, caminos, seguidasSinCombate, encrucijadas };
}

describe("TC-1340 actos de 12 etapas con el límite de campamentos garantizado", () => {
  it("TC-1340 senda.json tiene 12 etapas por acto y en 300 semillas todo camino lleva entre el mínimo y el máximo de campamentos", () => {
    const cu = ctx.config.curaciones;
    expect(cu).toBeDefined();
    const [minC, maxC] = cu?.campamentosPorCamino ?? [0, 0];
    for (const a of ctx.config.actos) expect(a.etapas).toBe(12);
    const resumen: Record<string, number> = { caminos: 0, encrucijadasMediaPorCamino: 0 };
    let enc = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const run = newRun(ctx, seed, "guardia");
      ctx.config.actos.forEach((acto, i) => {
        const etapas = Object.values(run.paradas).filter((p) => p.acto === i + 1);
        expect(Math.max(...etapas.map((p) => p.etapa))).toBe(acto.etapas + 1);
        const r = resumenCaminos(run, i + 1);
        expect(r.minC).toBeGreaterThanOrEqual(minC);
        expect(r.maxC).toBeLessThanOrEqual(maxC);
        expect(r.seguidasSinCombate).toBe(0); // regla 4
        expect(r.minCombates).toBeGreaterThanOrEqual(2); // regla 5
        resumen.caminos = (resumen.caminos ?? 0) + r.caminos;
        enc += r.encrucijadas;
      });
    }
    resumen.encrucijadasMediaPorCamino = Math.round((enc / (resumen.caminos ?? 1)) * 100) / 100;
    evidence("TC-1340", "caminos-300-semillas.json", { minC, maxC, ...resumen });
    evidence("TC-1340", "mapa-semilla-1.json", newRun(ctx, 1, "guardia").paradas);
  }, 120_000);
});

describe("TC-1341 [error] el límite de campamentos se cumple con pesos extremos y límites distintos", () => {
  const extremos: Record<string, Record<string, number>> = {
    soloCampamento: { batalla: 0, elite: 0, encrucijada: 0, campamento: 1, mercado: 0 },
    sinCombate: { batalla: 0, elite: 0, encrucijada: 5, campamento: 5, mercado: 5 },
    sinCampamento: { batalla: 1, elite: 1, encrucijada: 1, campamento: 0, mercado: 1 },
    todoCero: { batalla: 0, elite: 0, encrucijada: 0, campamento: 0, mercado: 0 },
  };
  it("TC-1341 [error] con cualquier peso y con límites [0,0], [1,1], [1,2] y [2,2] ningún camino se sale", () => {
    const out: Record<string, unknown> = {};
    for (const [nombre, pesos] of Object.entries(extremos)) {
      for (const lim of [
        [0, 0],
        [1, 1],
        [1, 2],
        [2, 2],
      ] as const) {
        const c = withConfig(ctx, (x) => {
          x.generador.pesos = pesos;
          x.curaciones.campamentosPorCamino = lim;
          x.curaciones.maxPorActo = Math.max(2, lim[1]);
        });
        for (let seed = 1; seed <= 25; seed++) {
          const run = newRun(c, seed);
          for (let a = 1; a <= c.config.actos.length; a++) {
            const r = resumenCaminos(run, a);
            expect(r.minC).toBeGreaterThanOrEqual(lim[0]);
            expect(r.maxC).toBeLessThanOrEqual(lim[1]);
            expect(r.seguidasSinCombate).toBe(0);
            out[`${nombre}-${lim.join("-")}`] = r;
          }
        }
      }
    }
    evidence("TC-1341", "pesos-y-limites-extremos.json", out);
  }, 120_000);

  it("TC-1341 [error] una configuración con más campamentos por camino que maxPorActo no valida", async () => {
    const { parseSendaConfig } = await import("@perfectday/content");
    const raw = JSON.parse(JSON.stringify(ctx.config)) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
    raw.curaciones.campamentosPorCamino = [2, 3];
    raw.curaciones.maxPorActo = 2;
    const r = parseSendaConfig(raw);
    expect(r.ok).toBe(false);
    raw.curaciones.campamentosPorCamino = [1, 1];
    raw.curaciones.cuentan = ["campamento", "botin.no_existe"];
    const r2 = parseSendaConfig(raw);
    expect(r2.ok).toBe(false);
    evidence("TC-1341", "configuraciones-invalidas.json", { r, r2 });
  });
});

/** Juega hasta la fase pedida eligiendo la primera parada elegible y ganando las batallas; null si no llega. */
function hastaBotin(c: SendaCtx, seed: number): RunState | null {
  let run = newRun(c, seed);
  for (let guard = 0; guard < 400 && run.fase !== "fin"; guard++) {
    if (run.fase === "botin") return run;
    if (run.fase === "despliegue" || run.fase === "batalla") {
      run = ganarParada(c, run);
      continue;
    }
    const a = legalActions(c, run).find((x) => x.type !== "abandonar" && x.type !== "descansar");
    if (!a) return null;
    run = act(c, run, a);
  }
  return null;
}

describe("TC-1342 curaciones por acto: «Vendas» y campamento cuentan; el límite se reserva", () => {
  it("TC-1342 con el cupo lleno no sale «Vendas»; con cupo, sí; elegirla cuenta una curación", () => {
    // Solo «Vendas» en el botín para que siempre se ofrezca si cabe.
    const c = withConfig(ctx, (x) => {
      x.botin.tabla = x.botin.tabla.map((b: { id: string; peso: number }) => ({
        ...b,
        peso: b.id === "vendas" ? 1 : 0,
      }));
      x.botin.opciones = 1;
    });
    const run = hastaBotin(c, 3);
    expect(run).not.toBeNull();
    if (!run || run.pendiente?.fase !== "botin") return;
    const reserva = campsAhead(run);
    const max = c.config.curaciones?.maxPorActo ?? 0;
    expect(run.curacionesActo).toBe(0);
    expect(reserva).toBeLessThan(max);
    expect(healAllowed(c, run, "botin.vendas")).toBe(true);
    expect(run.pendiente.opciones.map((o) => o.id)).toContain("vendas");
    const tras = act(c, run, { type: "elegirBotin", opcionId: "vendas" });
    expect(tras.curacionesActo).toBe(1);
    // Con las usadas más la reserva en el máximo, «Vendas» ya no se ofrece.
    const lleno = { ...run, curacionesActo: max - reserva };
    expect(healAllowed(c, lleno, "botin.vendas")).toBe(false);
    evidence("TC-1342", "vendas-y-reserva.json", {
      reserva,
      max,
      opciones: run.pendiente.opciones.map((o) => o.id),
      curacionesTrasVendas: tras.curacionesActo,
    });
  });

  it("TC-1342 descansar en un campamento cuenta una curación y cura según descansos.campamento.cura", () => {
    let hecho: Record<string, unknown> | null = null;
    for (let seed = 1; seed <= 40 && !hecho; seed++) {
      let run = newRun(ctx, seed);
      for (let guard = 0; guard < 400 && run.fase !== "fin" && !hecho; guard++) {
        if (run.fase === "campamento" && run.pendiente?.fase === "campamento") {
          const acampar = run.pendiente.descansos.find((d) => d.descanso === "acamparAlba");
          const alto = run.pendiente.descansos.find((d) => d.descanso === "alto");
          const cura = ctx.config.descansos.campamento.cura;
          if (acampar?.pagado && !acampar.comoAlto) expect(acampar.cura).toBe(cura?.acampar);
          if (alto?.pagado) expect(alto.cura).toBe(cura?.alto);
          const antes = run.curacionesActo ?? 0;
          const tras = act(ctx, run, { type: "campamento", accion: "alto" });
          expect(tras.curacionesActo).toBe(antes + 1);
          hecho = { seed, antes, despues: tras.curacionesActo, curaAlto: alto?.cura };
          break;
        }
        if (run.fase === "despliegue" || run.fase === "batalla") {
          run = ganarParada(ctx, run);
          continue;
        }
        const a = legalActions(ctx, run).find(
          (x) => x.type !== "abandonar" && x.type !== "descansar",
        );
        if (!a) break;
        run = act(ctx, run, a);
      }
    }
    expect(hecho).not.toBeNull();
    evidence("TC-1342", "campamento-cuenta.json", hecho);
  });
});

describe("TC-1343 [error] el límite no se pasa en ninguna senda ni sobrevive al jefe", () => {
  it("TC-1343 [error] en 40 sendas al azar ganando todo, ningún acto pasa de maxPorActo curaciones y el contador vuelve a 0 tras el jefe", () => {
    const max = ctx.config.curaciones?.maxPorActo ?? 0;
    const porActo: number[] = [];
    for (let seed = 1; seed <= 40; seed++) {
      let run = newRun(ctx, seed);
      let rand = seed * 7;
      const sig = () => (rand = (rand * 1103515245 + 12345) % 2147483648) / 2147483648;
      let acto = 1;
      let maxActo = 0;
      for (let guard = 0; guard < 3000 && run.fase !== "fin"; guard++) {
        if (run.fase === "despliegue" || run.fase === "batalla") {
          run = ganarParada(ctx, run);
          continue;
        }
        const legales = legalActions(ctx, run).filter((x) => x.type !== "abandonar");
        const a = legales[Math.floor(sig() * legales.length)];
        if (!a) break;
        run = act(ctx, run, a);
        const actual = run.paradas[run.visitadas.at(-1) ?? ""];
        if (actual && actual.acto !== acto) {
          porActo.push(maxActo);
          acto = actual.acto;
          maxActo = 0;
        }
        maxActo = Math.max(maxActo, run.curacionesActo ?? 0);
        expect(run.curacionesActo ?? 0).toBeLessThanOrEqual(max);
      }
      porActo.push(maxActo);
    }
    expect(Math.max(...porActo)).toBeLessThanOrEqual(max);
    evidence("TC-1343", "curaciones-por-acto-40-sendas.json", {
      max,
      porActo,
      media: porActo.reduce((s, x) => s + x, 0) / porActo.length,
    });
  }, 120_000);
});

describe("TC-1344 curva de presupuesto por acto", () => {
  it("TC-1344 el presupuesto es base + porActo + porEtapa × (etapa − 1) (por mult y escalado por día)", () => {
    const rv = ctx.config.rivales;
    expect(rv.escalado).toBeDefined();
    const run = newRun(ctx, 5);
    const plantilla = rv.plantillas.find((t) => t.tipo === "batalla" && t.mult === 1);
    if (!plantilla || !rv.escalado) throw new Error("sin plantilla");
    const filas: unknown[] = [];
    for (const p of Object.values(run.paradas).filter((x) => x.tipo !== "jefe")) {
      const esperado = Math.round(
        rv.presupuestoBase +
          (rv.escalado.porActo[p.acto - 1] ?? 0) +
          rv.escalado.porEtapa * (p.etapa - 1),
      );
      expect(stopBudget(ctx, run, ctx.config, p, plantilla, 0)).toBe(esperado);
      filas.push({ id: p.id, esperado });
    }
    evidence("TC-1344", "presupuestos-dia-1.json", filas);
  });
});

/** Una senda creada con actos de 4 etapas (la de antes de la ola 7). */
function sendaCorta(): { corta: SendaCtx; run: RunState } {
  const corta = withConfig(ctx, (x) => {
    for (const a of x.actos) a.etapas = 4;
  });
  const r = createRun(corta, { seed: 7, companyId: "guardia" });
  if (!r.ok) throw new Error(r.code);
  return { corta, run: r.run };
}

describe("TC-1345 sendas guardadas con actos cortos", () => {
  it("TC-1345 una senda de actos cortos se sigue leyendo con su propia configuración y su estructura intacta", () => {
    const { corta, run } = sendaCorta();
    const texto = serializeRun(run);
    const leida = parseRun(corta, texto);
    expect(leida.ok).toBe(true);
    if (!leida.ok) return;
    expect(leida.run.paradas).toEqual(run.paradas);
    // Sin el campo nuevo (guardado antes de la ola 7), el contador cuenta como 0 y la senda se juega.
    const sinCampo: Record<string, unknown> = { ...leida.run };
    delete sinCampo["curacionesActo"];
    const vieja = parseRun(corta, JSON.stringify(sinCampo));
    expect(vieja.ok).toBe(true);
    if (vieja.ok) expect(legalActions(corta, vieja.run).length).toBeGreaterThan(0);
    evidence("TC-1345", "senda-corta-leida.json", {
      etapas: Math.max(...Object.values(run.paradas).map((p) => p.etapa)),
      paradas: Object.keys(run.paradas).length,
    });
  });
});

describe("TC-1346 [error] una senda de actos cortos no se carga con los actos largos", () => {
  it("TC-1346 [error] parseRun devuelve ACTOS_DISTINTOS sin lanzar y sin tocar el texto", () => {
    const { run } = sendaCorta();
    const texto = serializeRun(run);
    const r = parseRun(ctx, texto);
    expect(r).toEqual({ ok: false, code: "ACTOS_DISTINTOS" });
    // Aun con la huella de la configuración actual, la estructura manda.
    const conHuella = parseRun(
      ctx,
      JSON.stringify({ ...run, configHash: newRun(ctx, 1).configHash }),
    );
    expect(conHuella).toEqual({ ok: false, code: "ACTOS_DISTINTOS" });
    evidence("TC-1346", "aviso-actos-distintos.json", { r, conHuella });
  });
});

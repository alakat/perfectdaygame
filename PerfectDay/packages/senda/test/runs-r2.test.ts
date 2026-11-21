/**
 * Sendas completas de R2 (N2-13): TC-704 (60 sendas al azar por modo con todo: plantillas, asaltos, relevos,
 * Sentencia, ascensiones, muertes y plazas) y TC-705 (menos del 1 % de batallas atascadas con playBattle en 300).
 */
import { describe, expect, it } from "vitest";
import { battleSetup, playBattle } from "../src/battle";
import { createRun, legalActions } from "../src/run";
import { parseRun, serializeRun } from "../src/score";
import { mulberry32 } from "../src/rng";
import type { RunState, SendaCtx } from "../src/types";
import { act, fakeOutcome, resolve, resolverAscensos } from "./helpers";
import { evidence, sendaCtx } from "./support";

const ctx = sendaCtx();
const companias = ctx.config.companias.map((c) => c.id);
const todos = ctx.config.desbloqueos.map((d) => d.id);

/**
 * Senda al azar ganando cada asalto con un resultado fabricado; en cada asalto cae al azar alguna desplegada (nunca
 * todas). `onBatalla` recibe cada estado en fase "batalla".
 */
function sendaConTodo(
  c: SendaCtx,
  seed: number,
  muertePermanente: boolean,
  onBatalla?: (run: RunState) => void,
): RunState {
  const rand = mulberry32(seed * 6151 + 3);
  const r0 = createRun(c, {
    seed,
    companyId: companias[seed % companias.length] ?? "guardia",
    ascension: seed % (c.config.ascensiones.length + 1),
    desbloqueos: todos,
    muertePermanente,
  });
  if (!r0.ok) throw new Error(`${r0.code}: ${r0.message}`);
  let run = r0.run;
  for (let guard = 0; guard < 3000 && run.fase !== "fin"; guard++) {
    if (run.fase === "batalla" && run.pendiente?.fase === "batalla") {
      onBatalla?.(run);
      const desplegadas = run.pendiente.desplegadas;
      const caidas = desplegadas.filter((_, i) => i > 0 && rand() < 0.15);
      run = resolve(
        c,
        run,
        fakeOutcome(c, run, { winner: "A", time: 30 + Math.floor(rand() * 60), caidas }),
      );
      run = resolverAscensos(c, run);
      continue;
    }
    const legales = legalActions(c, run).filter((a) => a.type !== "abandonar");
    const a = legales[Math.floor(rand() * legales.length)];
    if (!a) throw new Error(`sin acciones legales en fase ${run.fase}`);
    run = act(c, run, a);
  }
  return run;
}

function resumen(muertePermanente: boolean) {
  const out = {
    resultados: {} as Record<string, number>,
    plantillas: {} as Record<string, number>,
    asaltosPorParada: {} as Record<string, number>,
    relevos: 0,
    conSentencia: 0,
    fueraDeZona: 0,
    muertes: 0,
    caidas: 0,
    plazasCompradas: 0,
    ascensiones: {} as Record<string, number>,
  };
  for (let seed = 1; seed <= 60; seed++) {
    const run = sendaConTodo(ctx, seed, muertePermanente, (r) => {
      if (r.pendiente?.fase !== "batalla") return;
      if (r.pendiente.asalto > 1) out.relevos++;
      else {
        if (r.pendiente.rival.avisos.includes("sentencia")) out.conSentencia++;
        if (r.pendiente.rival.avisos.includes("fueraDeZona")) out.fueraDeZona++;
      }
    });
    expect(run.fase).toBe("fin");
    expect(run.muertePermanente).toBe(muertePermanente);
    out.resultados[run.resultado ?? ""] = (out.resultados[run.resultado ?? ""] ?? 0) + 1;
    out.ascensiones[String(run.ascension)] = (out.ascensiones[String(run.ascension)] ?? 0) + 1;
    for (const e of run.cronica) {
      if (e.tipo === "batallaResuelta") {
        out.plantillas[e.plantillaId] = (out.plantillas[e.plantillaId] ?? 0) + 1;
        out.asaltosPorParada[String(e.asaltos)] =
          (out.asaltosPorParada[String(e.asaltos)] ?? 0) + 1;
      }
      if (e.tipo === "unidadMuerta") out.muertes++;
      if (e.tipo === "unidadCaida") out.caidas++;
      if (e.tipo === "plazaComprada") out.plazasCompradas++;
    }
    // El guardado de la senda terminada vuelve igual.
    const g = parseRun(ctx, serializeRun(run));
    expect(g.ok ? "ok" : g.code).toBe("ok");
    if (muertePermanente) expect(run.cronica.some((e) => e.tipo === "unidadCaida")).toBe(false);
  }
  return out;
}

describe("TC-704 sendas completas con todo", () => {
  it("TC-704 60 sendas al azar con muerte permanente terminan sin errores: plantillas, asaltos, relevos, muertes y ascensiones", () => {
    const r = resumen(true);
    expect(r.relevos).toBeGreaterThan(0);
    expect(r.muertes).toBeGreaterThan(0);
    expect(r.conSentencia).toBeGreaterThan(0);
    expect(r.fueraDeZona).toBeGreaterThan(0);
    expect(Object.keys(r.asaltosPorParada).length).toBeGreaterThan(1);
    evidence("TC-704", "sendas-permanente.json", r);
  }, 300_000);

  it("TC-704 60 sendas al azar en el modo clásico terminan sin errores", () => {
    const r = resumen(false);
    expect(r.caidas).toBeGreaterThan(0);
    evidence("TC-704", "sendas-clasico.json", r);
  }, 300_000);
});

describe("TC-705 batallas atascadas", () => {
  it("TC-705 menos del 1 % de 300 batallas jugadas con playBattle se atascan", () => {
    let batallas = 0;
    let atascadas = 0;
    const porPlantilla: Record<string, { jugadas: number; atascadas: number }> = {};
    const ejemplos: unknown[] = [];
    for (let seed = 1; batallas < 300 && seed <= 300; seed++) {
      sendaConTodo(ctx, seed, seed % 2 === 0, (r) => {
        if (batallas >= 300 || r.pendiente?.fase !== "batalla") return;
        const setup = battleSetup(ctx, r);
        const b = playBattle(ctx, setup);
        batallas++;
        const fila = (porPlantilla[setup.plantillaId] ??= { jugadas: 0, atascadas: 0 });
        fila.jugadas++;
        if (b.atascada) {
          atascadas++;
          fila.atascadas++;
          if (ejemplos.length < 5)
            ejemplos.push({ seed, paradaId: setup.paradaId, asalto: setup.asalto });
        }
      });
    }
    expect(batallas).toBe(300);
    expect(atascadas / batallas).toBeLessThan(0.01);
    evidence("TC-705", "atascadas.json", { batallas, atascadas, porPlantilla, ejemplos });
  }, 600_000);
});

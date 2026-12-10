/**
 * Llegadas y modificadores v2 (ESP-012 §4.2 `Llegada`, §4.4 regla 15; ESP-010 §4.6 y §6.2): TC-697 (rival de la
 * llegada y los cuatro avisos) y TC-698 (modificadores: probabilidad, «Enemigo exhausto» fuera del sorteo y
 * «Refuerzos» con morralla).
 */
import { describe, expect, it } from "vitest";
import { deploySlots } from "../src/core";
import { templateType } from "../src/rival";
import { arrivals } from "../src/run";
import { stopRival } from "../src/stops";
import type { AvisoRival, Parada, RunState, SendaCtx } from "../src/types";
import { newRun, withConfig } from "./helpers";
import { clone, evidence, sendaCtx } from "./support";

const base = sendaCtx();
const ORDEN: readonly AvisoRival[] = ["sentencia", "fueraDeZona", "refuerzos", "superioridad"];

/** Senda con todas las paradas del primer nivel de cada acto alcanzables a la vez (para recorrer muchas llegadas). */
function conLlegadas(c: SendaCtx, seed: number, reloj: number): RunState[] {
  const run = newRun(c, seed);
  const out: RunState[] = [run];
  for (const p of Object.values(run.paradas) as Parada[]) {
    if (p.siguientes.length === 0) continue;
    const r = clone(run);
    r.visitadas = [p.id];
    r.reloj = reloj;
    r.ultimaAcampada = reloj;
    out.push(r as RunState);
  }
  return out;
}

describe("TC-697 llegadas y avisos del rival", () => {
  it("TC-697 en 1 000 semillas cada aviso sale exactamente cuando se cumple su condición, sin repetir y en su orden", () => {
    const vistos: Record<string, number> = {};
    let llegadas = 0;
    for (let seed = 1; seed <= 1000; seed++) {
      // Un tercio de las sendas llega pasado el plazo, para ver refuerzos.
      const reloj = seed % 3 === 0 ? base.config.reloj.plazo + (seed % 20) : seed % 37;
      for (const run of conLlegadas(base, seed, reloj)) {
        for (const l of arrivals(base, run)) {
          const parada = run.paradas[l.paradaId] as Parada;
          const combate = ["batalla", "elite", "jefe"].includes(parada.tipo);
          if (!combate) {
            expect(l.rival).toBeNull();
            continue;
          }
          const r = l.rival;
          expect(r).not.toBeNull();
          if (!r) continue;
          llegadas++;
          expect(r.asaltos.length).toBeGreaterThan(0);
          expect(r.plantillaId).not.toBe("");
          const { modificador } = stopRival(base, run, parada, l.reloj);
          const mod = base.config.modificadores.find((m) => m.id === modificador);
          const tipo = templateType(base.config, parada);
          const esperado: AvisoRival[] = [];
          if (r.asaltos.some((a) => a.units.some((u) => u.sentencia))) esperado.push("sentencia");
          if (r.asaltos.some((a) => a.despliegue !== "zona")) esperado.push("fueraDeZona");
          if (r.refuerzosPlazo > 0 || (mod?.efectos ?? []).some((e) => e.kind === "refuerzo"))
            esperado.push("refuerzos");
          if (r.asaltos.some((a) => a.units.length > deploySlots(base, run, tipo)))
            esperado.push("superioridad");
          expect(r.avisos).toEqual(esperado);
          expect(r.avisos).toEqual(ORDEN.filter((a) => r.avisos.includes(a)));
          expect(l.refuerzosPlazo).toBe(r.refuerzosPlazo);
          for (const a of r.avisos) vistos[a] = (vistos[a] ?? 0) + 1;
        }
      }
    }
    for (const a of ORDEN) expect(vistos[a], a).toBeGreaterThan(0);
    evidence("TC-697", "avisos.json", { llegadas, vistos });
  }, 360_000); // ola 7: actos de 12 etapas
});

describe("TC-698 modificadores v2", () => {
  it("TC-698 «Enemigo exhausto» no entra en el sorteo y «Refuerzos» añade la unidad del recargo (morralla)", () => {
    const exhausto = base.config.modificadores.find((m) => m.id === "enemigo_exhausto");
    expect(exhausto?.peso).toBe(0);
    const c = withConfig(base, (x) => (x.generador.probModificador = 1));
    const sorteados: Record<string, number> = {};
    for (let seed = 1; seed <= 300; seed++) {
      const run = newRun(c, seed);
      for (const parada of Object.values(run.paradas)) {
        if (!["batalla", "elite", "jefe"].includes(parada.tipo)) continue;
        const { rival, modificador } = stopRival(c, run, parada, 1);
        if (parada.tipo === "jefe") {
          expect(modificador).toBeNull();
          continue;
        }
        expect(modificador).not.toBeNull();
        expect(modificador).not.toBe("enemigo_exhausto");
        const mod = c.config.modificadores.find((m) => m.id === modificador);
        expect(mod?.peso).toBeGreaterThan(0);
        sorteados[modificador ?? ""] = (sorteados[modificador ?? ""] ?? 0) + 1;
        for (const e of mod?.efectos ?? []) {
          if (e.kind !== "refuerzo") continue;
          const u = rival.asaltos[0]?.units ?? [];
          expect(u.slice(u.length - e.unidades)).toEqual(
            Array.from({ length: e.unidades }, () => ({
              unitId: c.config.reloj.recargo.unidad,
              rank: e.rank,
              sentencia: false,
            })),
          );
        }
      }
    }
    expect(sorteados.refuerzos).toBeGreaterThan(0);
    evidence("TC-698", "modificadores.json", sorteados);
  });

  it("TC-698 con probModificador 0 ninguna batalla lleva modificador; el modificador sigue la probabilidad de los datos", () => {
    const cero = withConfig(base, (x) => (x.generador.probModificador = 0));
    let con = 0;
    let total = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const run = newRun(cero, seed);
      const run2 = newRun(base, seed);
      for (const parada of Object.values(run.paradas)) {
        if (parada.tipo !== "batalla" && parada.tipo !== "elite") continue;
        expect(stopRival(cero, run, parada, 1).modificador).toBeNull();
        total++;
        if (stopRival(base, run2, parada, 1).modificador !== null) con++;
      }
    }
    // Con la probabilidad de los datos (entre 0 y 1, excluidos) hay batallas con y sin modificador.
    expect(con).toBeGreaterThan(0);
    expect(con).toBeLessThan(total);
    evidence("TC-698", "probabilidad.json", {
      total,
      conModificador: con,
      prob: base.config.generador.probModificador,
    });
  });
});

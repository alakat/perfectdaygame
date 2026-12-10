/**
 * TC-482 (HU-042, feliz) y TC-483 (HU-042, error): mapa ramificado de tres actos con sus marchas, las cinco reglas
 * del generador en 1 000 semillas y bajo pesos extremos, y el paso de acto.
 */
import { describe, expect, it } from "vitest";
import { clockParts, type Parada, type RunState, type SendaCtx } from "../src";
import { newRun, randomRun, withConfig } from "./helpers";
import { evidence, sendaCtx } from "./support";

const ctx = sendaCtx();
const combate = (p: Parada | undefined) =>
  p?.tipo === "batalla" || p?.tipo === "elite" || p?.tipo === "jefe";

/** Todos los caminos de un acto (listas de paradas desde la etapa 1 hasta el jefe). */
function caminos(run: RunState, acto: number): Parada[][] {
  const ps = Object.values(run.paradas).filter((p) => p.acto === acto);
  const out: Parada[][] = [];
  const rec = (p: Parada, acc: Parada[]) => {
    const next = [...acc, p];
    if (p.siguientes.length === 0) out.push(next);
    for (const c of p.siguientes) {
      const q = run.paradas[c.a];
      if (q) rec(q, next);
    }
  };
  for (const p of ps.filter((x) => x.etapa === 1)) rec(p, []);
  return out;
}

/** Comprueba las cinco reglas de ESP-008 §5.2 y la estructura del mapa; devuelve un resumen. */
function checkRules(c: SendaCtx, run: RunState) {
  const [minP, maxP] = c.config.generador.paradasPorEtapa;
  const tipos: Record<string, number> = {};
  c.config.actos.forEach((acto, ai) => {
    const a = ai + 1;
    const ps = Object.values(run.paradas).filter((p) => p.acto === a);
    for (let e = 1; e <= acto.etapas; e++) {
      const etapa = ps.filter((p) => p.etapa === e);
      expect(etapa.length).toBeGreaterThanOrEqual(minP);
      expect(etapa.length).toBeLessThanOrEqual(maxP);
      // Regla 1: la primera etapa es de batallas. Regla 3: sin élites en la primera etapa del primer acto.
      if (e === 1) for (const p of etapa) expect(p.tipo).toBe("batalla");
      if (e === 1 && a === 1) for (const p of etapa) expect(p.tipo).not.toBe("elite");
      // Regla 2: la cuarta (última) etapa tiene al menos un campamento.
      if (e === acto.etapas) expect(etapa.some((p) => p.tipo === "campamento")).toBe(true);
      for (const p of etapa) {
        tipos[p.tipo] = (tipos[p.tipo] ?? 0) + 1;
        expect(p.siguientes.length).toBeGreaterThanOrEqual(1);
        expect(p.siguientes.length).toBeLessThanOrEqual(e === acto.etapas ? 1 : 2);
        // Caminos solo entre paradas contiguas de la etapa siguiente, cada uno con su marcha.
        const idx = (id: string) => Number(id.split("p")[1]);
        const destinos = p.siguientes.map((x) => idx(x.a));
        if (destinos.length === 2)
          expect(Math.abs((destinos[0] ?? 0) - (destinos[1] ?? 0))).toBe(1);
        for (const x of p.siguientes) {
          expect(run.paradas[x.a]?.etapa).toBe(e + 1);
          expect(c.config.reloj.marchas).toContain(x.tramos);
        }
        if (e === 1) expect(c.config.reloj.marchas).toContain(p.entrada);
        else expect(p.entrada).toBeNull();
      }
    }
    const jefes = ps.filter((p) => p.tipo === "jefe");
    expect(jefes).toHaveLength(1);
    // Toda parada es alcanzable y toda parada llega al jefe de su acto.
    const enCaminos = new Set(
      caminos(run, a)
        .flat()
        .map((p) => p.id),
    );
    for (const p of ps) expect(enCaminos.has(p.id)).toBe(true);
    for (const camino of caminos(run, a)) {
      expect(camino[camino.length - 1]?.tipo).toBe("jefe");
      // Regla 4: nunca dos paradas seguidas sin combate.
      for (let i = 0; i + 1 < camino.length; i++) {
        expect(combate(camino[i]) || combate(camino[i + 1])).toBe(true);
      }
      // Regla 5: al menos 2 batallas (una élite cuenta) además del jefe.
      expect(
        camino.filter((p) => p.tipo === "batalla" || p.tipo === "elite").length,
      ).toBeGreaterThanOrEqual(2);
    }
  });
  return tipos;
}

describe("TC-482 mapa de tres actos con marchas", () => {
  it("TC-482 1 000 semillas cumplen las cinco reglas; caminos contiguos y marchas entre reloj.marchas", () => {
    const total: Record<string, number> = {};
    for (let seed = 1; seed <= 1000; seed++) {
      const run = newRun(ctx, seed, "guardia");
      expect(new Set(Object.values(run.paradas).map((p) => p.acto)).size).toBe(
        ctx.config.actos.length,
      );
      const t = checkRules(ctx, run);
      for (const [k, v] of Object.entries(t)) total[k] = (total[k] ?? 0) + v;
    }
    evidence("TC-482", "tipos-1000-semillas.json", total);
    evidence("TC-482", "mapa-semilla-1.json", newRun(ctx, 1, "guardia").paradas);
  }, 360_000); // ola 7: actos de 12 etapas

  it("TC-482 una senda al azar recorre los tres actos y su reloj pasa del día 1", () => {
    // Días cortos fijados en el test (2 tramos por franja, 8 por día): las marchas de los tres actos, de al menos
    // marchaMin = 1 tramo cada una, pasan seguro del día 1 sea cual sea el valor del fichero.
    const c = withConfig(ctx, (x) => {
      x.reloj.tramosPorFranja = 2;
      x.reloj.marchaMin = 1;
    });
    const run = randomRun(c, 21, "guardia", undefined, true);
    const actos = run.visitadas.map((id) => run.paradas[id]?.acto);
    expect(new Set(actos).size).toBe(c.config.actos.length);
    // El primer paso a un acto nuevo entra por una parada de la etapa 1, tras el jefe del anterior.
    run.visitadas.forEach((id, i) => {
      const prev = run.paradas[run.visitadas[i - 1] ?? ""];
      const p = run.paradas[id];
      if (prev && p && p.acto !== prev.acto) {
        expect(prev.tipo).toBe("jefe");
        expect(p.etapa).toBe(1);
      }
    });
    // Tras el jefe de un acto no final hay botín de reliquias y pacto.
    const botinTrasJefe = run.cronica.some(
      (e, i) => e.tipo === "botinElegido" && run.paradas[e.paradaId]?.tipo === "jefe" && i > 0,
    );
    expect(botinTrasJefe).toBe(true);
    const marchas = run.cronica.filter((e) => e.tipo === "relojAvanzado" && e.causa === "marcha");
    expect(run.reloj).toBeGreaterThanOrEqual(marchas.length * c.config.reloj.marchaMin);
    expect(clockParts(c.config, run.reloj).dia).toBe(Math.floor(run.reloj / 8) + 1);
    expect(clockParts(c.config, run.reloj).dia).toBeGreaterThan(1);
    evidence("TC-482", "recorrido-tres-actos.json", {
      visitadas: run.visitadas,
      reloj: run.reloj,
      dia: clockParts(c.config, run.reloj),
    });
  });
});

describe("TC-483 [alternativo] reglas del generador bajo pesos extremos", () => {
  const extremos: Record<string, Record<string, number>> = {
    soloCampamento: { batalla: 0, elite: 0, encrucijada: 0, campamento: 1, mercado: 0 },
    soloMercado: { batalla: 0, elite: 0, encrucijada: 0, campamento: 0, mercado: 1 },
    soloEncrucijada: { batalla: 0, elite: 0, encrucijada: 1, campamento: 0, mercado: 0 },
    soloElite: { batalla: 0, elite: 1, encrucijada: 0, campamento: 0, mercado: 0 },
    soloBatalla: { batalla: 1, elite: 0, encrucijada: 0, campamento: 0, mercado: 0 },
    todoCero: { batalla: 0, elite: 0, encrucijada: 0, campamento: 0, mercado: 0 },
    sinCombate: { batalla: 0, elite: 0, encrucijada: 5, campamento: 5, mercado: 5 },
  };
  it("TC-483 [alternativo] con cualquier combinación de pesos el generador impone las cinco reglas", () => {
    const out: Record<string, unknown> = {};
    for (const [nombre, pesos] of Object.entries(extremos)) {
      for (const paradas of [
        [1, 1],
        [2, 3],
        [3, 3],
      ]) {
        const c = withConfig(ctx, (x) => {
          x.generador.pesos = pesos;
          x.generador.paradasPorEtapa = paradas;
        });
        for (let seed = 1; seed <= 60; seed++)
          out[`${nombre}-${paradas.join("-")}`] = checkRules(c, newRun(c, seed));
      }
    }
    evidence("TC-483", "pesos-extremos.json", out);
  }, 360_000); // ola 7: actos de 12 etapas
});

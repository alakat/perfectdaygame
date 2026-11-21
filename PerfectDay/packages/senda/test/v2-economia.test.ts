/**
 * Economía y compañías v2 (ESP-010 §5.5 y §6.2; DEC-073): TC-699 (regla del generador y paradas por acto), TC-700
 * (Los Cazadores, compañías e hito de Los Noctámbulos), TC-701 (mercado con un recluta de otra afinidad) y TC-702
 * [alternativo] (bordes: sin otra afinidad, día no perfecto, menos de cuatro etapas).
 */
import { describe, expect, it } from "vitest";
import { buildStops } from "../src/map";
import { closeDay } from "../src/core";
import { majorityAffinity, marketPending } from "../src/market";
import { unitAffinity } from "../src/attrs";
import { runUnlocks } from "../src/score";
import { createRun } from "../src/run";
import type { Parada, RunEvent, RunState } from "../src/types";
import { act, newRun, withConfig } from "./helpers";
import { clone, evidence, sendaCtx } from "./support";

const base = sendaCtx();
const servicio = (t: string | undefined) => t === "mercado" || t === "campamento";

/** Todos los recorridos de un acto: de cada parada de la etapa 1 al jefe siguiendo los caminos. */
function recorridos(paradas: Record<string, Parada>, acto: number): Parada[][] {
  const out: Parada[][] = [];
  const ir = (p: Parada, camino: Parada[]) => {
    const c = [...camino, p];
    if (p.siguientes.length === 0) out.push(c);
    for (const s of p.siguientes) {
      const q = paradas[s.a];
      if (q) ir(q, c);
    }
  };
  for (const p of Object.values(paradas)) if (p.acto === acto && p.etapa === 1) ir(p, []);
  return out;
}

describe("TC-699 regla del generador y paradas por acto", () => {
  it("TC-699 en 1 000 semillas todo recorrido de un acto pasa por un mercado o un campamento antes de la cuarta etapa y visita etapas + 1 paradas", () => {
    const cfg = base.config;
    let caminos = 0;
    const tipos: Record<string, number> = {};
    for (let seed = 1; seed <= 1000; seed++) {
      const paradas = buildStops(cfg, seed);
      cfg.actos.forEach((acto, i) => {
        for (const c of recorridos(paradas, i + 1)) {
          caminos++;
          expect(c).toHaveLength(acto.etapas + 1);
          expect(c.at(-1)?.tipo).toBe("jefe");
          expect(c.map((p) => p.etapa)).toEqual(
            Array.from({ length: acto.etapas + 1 }, (_, k) => k + 1),
          );
          expect(c.slice(0, 3).some((p) => servicio(p.tipo))).toBe(true);
          // Las demás reglas siguen valiendo: la etapa 1 es de batallas y no hay dos paradas seguidas sin combate.
          expect(c[0]?.tipo).toBe("batalla");
          for (let k = 0; k + 1 < c.length; k++) {
            const sin = (t: string | undefined) => t !== "batalla" && t !== "elite" && t !== "jefe";
            expect(sin(c[k]?.tipo) && sin(c[k + 1]?.tipo)).toBe(false);
          }
        }
      });
      for (const p of Object.values(paradas)) tipos[p.tipo] = (tipos[p.tipo] ?? 0) + 1;
    }
    evidence("TC-699", "recorridos.json", { caminos, tipos });
  }, 120_000);
});

describe("TC-700 compañías e hito de Los Noctámbulos", () => {
  it("TC-700 Los Cazadores: arquero, asesino, lancero y druida, en ese orden y de rango 1, con las plazas iniciales", () => {
    const r = createRun(base, { seed: 11, companyId: "cazadores" });
    if (!r.ok) throw new Error(r.code);
    expect(r.run.compania.map((u) => u.unitId)).toEqual([
      "unit.archer",
      "unit.assassin",
      "unit.lancer",
      "unit.druid",
    ]);
    expect(r.run.compania.every((u) => u.rank === 1)).toBe(true);
    expect(r.run.plazas).toBe(base.config.compania.plazasIniciales);
    // En su primera batalla el máximo es el de las plazas: el druida queda en la reserva si no se cambia.
    const paso = act(base, r.run, {
      type: "elegirParada",
      paradaId: Object.values(r.run.paradas).find((p) => p.acto === 1 && p.etapa === 1)?.id ?? "",
    });
    const p = paso.pendiente;
    if (p?.fase !== "despliegue") throw new Error(`fase ${paso.fase}`);
    expect(p.maximo).toBe(base.config.compania.plazasIniciales);
    expect(paso.compania).toHaveLength(4);
    expect(paso.compania.slice(0, p.maximo).map((u) => u.unitId)).not.toContain("unit.druid");
    // Todas las compañías iniciales se crean.
    for (const c of base.config.companias.filter((x) => x.desbloqueo === undefined)) {
      expect(createRun(base, { seed: 1, companyId: c.id }).ok, c.id).toBe(true);
    }
    evidence("TC-700", "cazadores.json", { compania: r.run.compania, maximo: p.maximo });
  });

  it("TC-700 el hito de Los Noctámbulos se cumple con una senda construida a mano con suficientes batallas con su luz", () => {
    const d = base.config.desbloqueos.find(
      (x) => x.otorga.kind === "compania" && x.otorga.id === "noctambulos",
    );
    const h = d?.hito;
    if (h?.kind !== "victoria" || !h.batallasConLuz) throw new Error("hito sin batallasConLuz");
    const { luces, minimo } = h.batallasConLuz;
    const run = clone(newRun(base, 3));
    const batalla = (i: number, luz: string): RunEvent =>
      ({
        tipo: "batallaResuelta",
        paradaId: `x${i}`,
        ganada: true,
        motivo: "victoria",
        ut: 50,
        rival: "r",
        masValiosa: null,
        reloj: 0,
        luz,
        tramos: 5,
        asaltos: 1,
        plantillaId: "patrulla",
        unidadesRival: 3,
        participantes: [],
      }) as unknown as RunEvent;
    const con = (n: number): RunState => ({
      ...run,
      fase: "fin",
      resultado: "victoria",
      cronica: Array.from({ length: minimo + 2 }, (_, i) =>
        batalla(i, i < n ? (luces[i % luces.length] ?? "noche") : "dia"),
      ),
    });
    expect(runUnlocks(base, con(minimo))).toContain(d?.id);
    expect(runUnlocks(base, con(minimo - 1))).not.toContain(d?.id);
    evidence("TC-700", "noctambulos.json", { luces, minimo, con: runUnlocks(base, con(minimo)) });
  });
});

describe("TC-701 mercado con otra afinidad", () => {
  it("TC-701 en 1 000 semillas el mercado ofrece al menos un recluta de afinidad distinta a la mayoritaria de la compañía", () => {
    const filas: Record<string, number> = {};
    for (let seed = 1; seed <= 1000; seed++) {
      const companyId = ["guardia", "cazadores", "circulo"][seed % 3] ?? "guardia";
      const run = newRun(base, seed, companyId);
      const mercado: Parada = {
        id: `m${seed}`,
        acto: 1 + (seed % base.config.actos.length),
        etapa: 2,
        tipo: "mercado",
        siguientes: [],
        entrada: null,
      };
      const p = marketPending(base, run, mercado);
      if (p.fase !== "mercado") throw new Error("sin mercado");
      const may = majorityAffinity(base, run);
      const reclutas = p.articulos.filter((a) => a.tipo === "recluta");
      expect(reclutas.length).toBeGreaterThan(0);
      const otras = reclutas.filter(
        (a) => a.unidad && unitAffinity(base, a.unidad.unitId).afinidad !== may,
      );
      expect(otras.length, `${seed} ${companyId}`).toBeGreaterThan(0);
      filas[`${companyId}:${may}`] = (filas[`${companyId}:${may}`] ?? 0) + 1;
    }
    evidence("TC-701", "mercados.json", filas);
  });
});

describe("TC-702 [alternativo] bordes de la economía v2", () => {
  it("TC-702 [alternativo] si ninguna unidad tiene otra afinidad, el mercado no fuerza nada y no falla", () => {
    const c = withConfig(base, (x) => {
      for (const id of Object.keys(x.luz.porUnidad))
        x.luz.porUnidad[id] = { afinidad: "diurna", attr: "ATQ" };
    });
    const run = newRun(c, 5);
    const p = marketPending(c, run, {
      id: "m",
      acto: 1,
      etapa: 2,
      tipo: "mercado",
      siguientes: [],
      entrada: null,
    });
    expect(
      p.fase === "mercado" && p.articulos.filter((a) => a.tipo === "recluta").length,
    ).toBeGreaterThan(0);
  });

  it("TC-702 [alternativo] el día no es perfecto con menos batallas o con más bajas que las de la configuración", () => {
    const c = withConfig(
      base,
      (x) => (x.reloj.diaPerfecto = { batallas: 2, maxBajas: 1, provisiones: 5 }),
    );
    const run = newRun(c, 2);
    const cerrar = (batallas: number, bajas: number) => {
      const ev: RunEvent[] = [];
      const r = closeDay(c, { ...run, diaEnCurso: { dia: 1, batallas, bajas } }, ev, true);
      return {
        perfecto: ev.find((e) => e.tipo === "diaCerrado"),
        provisiones: r.provisiones - run.provisiones,
      };
    };
    expect(cerrar(2, 1)).toMatchObject({ perfecto: { perfecto: true }, provisiones: 5 });
    expect(cerrar(1, 0)).toMatchObject({ perfecto: { perfecto: false }, provisiones: 0 });
    expect(cerrar(3, 2)).toMatchObject({ perfecto: { perfecto: false }, provisiones: 0 });
    evidence("TC-702", "dia-perfecto.json", { a: cerrar(2, 1), b: cerrar(1, 0), c: cerrar(3, 2) });
  });

  it("TC-702 [alternativo] con menos de cuatro etapas la regla del mercado o campamento no se aplica", () => {
    const c = withConfig(base, (x) => {
      x.actos = [{ ...x.actos[0], etapas: 3 }];
      x.generador.paradasPorEtapa = [1, 1];
      x.generador.pesos = { batalla: 1, elite: 0, encrucijada: 0, campamento: 0, mercado: 0 };
    });
    const paradas = buildStops(c.config, 9);
    const tipos = Object.values(paradas)
      .sort((a, b) => a.etapa - b.etapa)
      .map((p) => p.tipo);
    expect(tipos).toEqual(["batalla", "batalla", "campamento", "jefe"]);
  });
});

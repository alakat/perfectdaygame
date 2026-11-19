/**
 * TC-573 (feliz) y TC-574 (alternativo): runSenda con ascensión y desbloqueos (R3). REQ-075, ESP-009 §6,
 * BRIEF-S §7 (R3).
 */
import { describe, expect, it } from "vitest";
import { POLITICAS, runSenda } from "../src";
import { evidence, sendaCtx } from "./support";

const ctx = sendaCtx();
const DESBLOQUEOS = ["errantes", "ascension_5"];

describe("TC-573 runSenda con ascensión y desbloqueos", () => {
  it("TC-573 10 sendas por política con ascensión 5 y «Los Errantes» terminan con error null", () => {
    const resumen: Record<string, unknown> = {};
    for (const [nombre, politica] of Object.entries(POLITICAS)) {
      const r = { victoria: 0, derrota: 0, batallas: 0, companias: [] as string[][] };
      for (let seed = 1; seed <= 10; seed++) {
        const s = runSenda(ctx, {
          seed,
          companyId: "errantes",
          politica,
          ascension: 5,
          desbloqueos: DESBLOQUEOS,
        });
        expect(s.error).toBeNull();
        expect(s.run?.fase).toBe("fin");
        expect(s.run?.ascension).toBe(5);
        expect(s.run?.companyId).toBe("errantes");
        expect(s.acciones.some((a) => a.type === "abandonar")).toBe(false);
        r[s.run?.resultado as "victoria" | "derrota"] += 1;
        r.batallas += s.batallas.length;
        if (seed <= 3) r.companias.push(s.run?.compania.map((u) => u.unitId) ?? []);
      }
      resumen[nombre] = r;
    }
    evidence("TC-573", "ascension-5-errantes.json", { desbloqueos: DESBLOQUEOS, resumen });
  }, 180_000);
});

describe("TC-574 runSenda sin el desbloqueo", () => {
  it("TC-574 [alternativo] sin el desbloqueo de la compañía o de la ascensión, runSenda devuelve el error de createRun sin lanzar", () => {
    const cauto = POLITICAS.cauto;
    if (!cauto) throw new Error("sin cauto");
    const sinCompania = runSenda(ctx, {
      seed: 1,
      companyId: "errantes",
      politica: cauto,
      ascension: 5,
      desbloqueos: ["ascension_5"],
    });
    expect(sinCompania).toEqual({
      run: null,
      batallas: [],
      acciones: [],
      error: "COMPANIA_BLOQUEADA",
    });
    const sinNada = runSenda(ctx, { seed: 1, companyId: "noctambulos", politica: cauto });
    expect(sinNada.error).toBe("COMPANIA_BLOQUEADA");
    const sinAscension = runSenda(ctx, {
      seed: 1,
      companyId: "errantes",
      politica: cauto,
      ascension: 5,
      desbloqueos: ["errantes"],
    });
    expect(sinAscension.error).toBe("ASCENSION_BLOQUEADA");
    expect(sinAscension.run).toBeNull();
    evidence("TC-574", "sin-desbloqueo.json", {
      sinCompania: sinCompania.error,
      sinNada: sinNada.error,
      sinAscension: sinAscension.error,
    });
  });
});

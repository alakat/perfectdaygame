/** TC-474 (feliz) y TC-475 (alternativo): runSenda con los jugadores automáticos, en los dos modos. REQ-075, ESP-009 §6. */
import { stableHash } from "@perfectday/content";
import { describe, expect, it } from "vitest";
import { POLITICAS, primeraLegal, runSenda, type Politica, type RunEvent } from "../src";
import { evidence, sendaCtx } from "./support";

const ctx = sendaCtx();
// Compañías iniciales: las que no exigen desbloqueo (las desbloqueables se prueban en TC-573).
const companias = ctx.config.companias.filter((c) => c.desbloqueo === undefined).map((c) => c.id);

describe("TC-474 jugadores automáticos y runSenda", () => {
  it("TC-474 dos ejecuciones con la misma entrada dan el mismo stableHash", () => {
    const hashes: Record<string, string> = {};
    for (const [nombre, politica] of Object.entries(POLITICAS)) {
      const a = runSenda(ctx, { seed: 7, companyId: "guardia", politica });
      const b = runSenda(ctx, { seed: 7, companyId: "guardia", politica });
      expect(stableHash(a)).toBe(stableHash(b));
      expect(a.acciones.length).toBeGreaterThan(0);
      hashes[nombre] = stableHash(a);
    }
    expect(Object.keys(hashes).sort()).toEqual([
      "aleatorio",
      "alto",
      "ancho",
      "cauto",
      "codicioso",
      "nocturno",
    ]);
    evidence("TC-474", "determinismo.json", hashes);
  });

  it("TC-474 50 sendas por política y modo terminan en victoria o derrota con error null y sin abandonar", () => {
    const resumen: Record<string, Record<string, number>> = {};
    for (const [nombre, politica] of Object.entries(POLITICAS)) {
      for (const muertePermanente of [true, false]) {
        const r = { victoria: 0, derrota: 0, batallas: 0, atascadas: 0, descansos: 0 };
        for (let seed = 1; seed <= 50; seed++) {
          const companyId = companias[(seed - 1) % companias.length] ?? "guardia";
          const s = runSenda(ctx, { seed, companyId, politica, muertePermanente });
          expect(s.run?.muertePermanente).toBe(muertePermanente);
          expect(s.error).toBeNull();
          expect(s.run?.fase).toBe("fin");
          expect(["victoria", "derrota"]).toContain(s.run?.resultado);
          expect(s.acciones.some((a) => a.type === "abandonar")).toBe(false);
          r[s.run?.resultado as "victoria" | "derrota"] += 1;
          r.batallas += s.batallas.length;
          r.atascadas += s.batallas.filter((b) => b.atascada).length;
          r.descansos += s.run?.cronica.filter((e) => e.tipo === "descansoHecho").length ?? 0;
        }
        resumen[`${nombre}/${muertePermanente ? "permanente" : "clasico"}`] = r;
      }
    }
    evidence("TC-474", "sendas.json", resumen);
  }, 1_200_000); // ola 7: sendas tres veces más largas
});

/**
 * Descansos al raso por tramo: entre dos llegadas a una parada no hay más de un descanso en el mapa (el del campamento
 * es de la parada y no cuenta).
 */
function descansosPorTramo(cronica: readonly RunEvent[]): number[] {
  const tramos = [0];
  for (const e of cronica) {
    if (e.tipo === "paradaVisitada") tramos.push(0);
    if (e.tipo === "descansoHecho" && e.lugar === "raso")
      tramos[tramos.length - 1] = (tramos[tramos.length - 1] ?? 0) + 1;
  }
  return tramos;
}

describe("TC-475 cortes de runSenda", () => {
  it("TC-475 [alternativo] con un maxEvents menor que los eventos de una batalla (10) la batalla queda atascada y la senda termina en derrota", () => {
    const s = runSenda(ctx, {
      seed: 3,
      companyId: "circulo",
      politica: POLITICAS.cauto as Politica,
      maxEvents: 10,
    });
    expect(s.error).toBeNull();
    expect(s.batallas).toHaveLength(1);
    expect(s.batallas[0]?.atascada).toBe(true);
    expect(s.batallas[0]?.ganada).toBe(false);
    expect(s.run?.resultado).toBe("derrota");
    const ev = s.run?.cronica.find((e) => e.tipo === "batallaResuelta");
    expect(ev?.tipo === "batallaResuelta" && ev.motivo).toBe("atascada");
    evidence("TC-475", "atascada.json", { batallas: s.batallas, resultado: s.run?.resultado });
  });

  it("TC-475 [alternativo] una política que devuelve una acción ilegal corta con su código, sin lanzar", () => {
    const ilegal: Politica = () => ({ type: "elegirParada", paradaId: "a9e9p9" });
    const s = runSenda(ctx, { seed: 1, companyId: "guardia", politica: ilegal });
    expect(s.error).toBe("PARADA_NO_CONECTADA");
    expect(s.run?.fase).toBe("mapa");
    expect(s.acciones).toHaveLength(1);
    const fueraDeFase: Politica = () => ({ type: "asignarAscenso", unidad: "u1", attr: "ATQ" });
    const t = runSenda(ctx, { seed: 1, companyId: "guardia", politica: fueraDeFase });
    expect(t.error).toBe("FASE_INCORRECTA");
    const companiaRara = runSenda(ctx, { seed: 1, companyId: "nadie", politica: fueraDeFase });
    expect(companiaRara.error).toBe("COMPANIA_DESCONOCIDA");
    expect(companiaRara.run).toBeNull();
    evidence("TC-475", "ilegal.json", {
      ilegal: s.error,
      fueraDeFase: t.error,
      createRun: companiaRara.error,
    });
  });

  it("TC-475 [alternativo] una política que solo descansa no entra en bucle: un descanso por tramo y la senda sigue", () => {
    const dormilona: Politica = (_c, _r, legales) =>
      legales.find((a) => a.type === "descansar" && a.descanso === "acamparOcaso") ??
      primeraLegal(legales);
    const s = runSenda(ctx, { seed: 5, companyId: "guardia", politica: dormilona });
    expect(s.error).toBeNull();
    expect(s.run?.fase).toBe("fin");
    const tramos = descansosPorTramo(s.run?.cronica ?? []);
    expect(Math.max(...tramos)).toBe(1);
    expect(s.batallas.length).toBeGreaterThan(0);
    evidence("TC-475", "solo-descansa.json", {
      resultado: s.run?.resultado,
      acciones: s.acciones.length,
      descansosPorTramo: tramos,
      relojFinal: s.run?.reloj,
    });
  }, 60_000);
});

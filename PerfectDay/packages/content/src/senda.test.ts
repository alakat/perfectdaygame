/** TC-441 (HU-041, camino de error): validaciones de parseSendaConfig sobre el senda.json real y alterado. */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { evidence, PKG } from "../test/support";
import { parseSendaConfig } from "./senda";

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- los tests mutan el JSON libremente
const raw = (): Record<string, any> =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  JSON.parse(readFileSync(join(PKG, "data/senda.json"), "utf8")) as Record<string, any>;

describe("TC-441 [alternativo] parseSendaConfig rechaza datos no válidos", () => {
  const casos: Record<string, string[]> = {};

  it("TC-441 [alternativo] el senda.json real pasa la validación", () => {
    const r = parseSendaConfig(raw());
    expect(r.ok ? [] : r.errors).toEqual([]);
    expect(r.ok).toBe(true);
  });

  it("TC-441 [alternativo] un campo que falta se rechaza nombrando el campo", () => {
    const c = raw();
    delete c.reloj.plazo;
    const r = parseSendaConfig(c);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      casos.campoQueFalta = [...r.errors];
      expect(r.errors.some((e) => e.startsWith("reloj.plazo"))).toBe(true);
    }
  });

  it("TC-441 [alternativo] un id repetido se rechaza nombrando la lista", () => {
    const c = raw();
    c.companias.push({ ...c.companias[0] });
    const r = parseSendaConfig(c);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      casos.idRepetido = [...r.errors];
      const ultima = `companias.${c.companias.length - 1}`;
      expect(r.errors.some((e) => e.startsWith(ultima) && e.includes("repetido"))).toBe(true);
    }
  });

  it("TC-441 [alternativo] una referencia a un id inexistente se rechaza nombrando el campo", () => {
    const c = raw();
    c.reloj.vigilia.afliccion = "no_existe";
    const r = parseSendaConfig(c);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      casos.referencia = [...r.errors];
      expect(r.errors.some((e) => e.startsWith("reloj.vigilia.afliccion"))).toBe(true);
    }
  });

  it("TC-441 [alternativo] unas franjas que no son exactamente alba, dia, ocaso y noche en ese orden se rechazan nombrando reloj.franjas", () => {
    const franjas: Record<string, (f: { id: string; luz: string }[]) => unknown> = {
      desordenadas: (f) => f.reverse(),
      unaDeMenos: (f) => f.pop(),
      unaDeMas: (f) => f.push({ id: "alba", luz: "crepusculo" }),
    };
    for (const [nombre, mutar] of Object.entries(franjas)) {
      const c = raw();
      mutar(c.reloj.franjas);
      const r = parseSendaConfig(c);
      expect(r.ok).toBe(false);
      if (!r.ok) {
        casos[`franjas.${nombre}`] = [...r.errors];
        expect(
          r.errors.some(
            (e) => e.startsWith("reloj.franjas") && e.includes("alba, dia, ocaso y noche"),
          ),
        ).toBe(true);
      }
    }
  });

  it("TC-441 [alternativo] un ajuste de luz sobre VIT se rechaza nombrando el ajuste", () => {
    const c = raw();
    c.luz.reglas.diurna[0].attr = "VIT";
    const r = parseSendaConfig(c);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      casos.luzVit = [...r.errors];
      expect(r.errors.some((e) => e.startsWith("luz.reglas.diurna.0.attr"))).toBe(true);
    }
    evidence("TC-441", "parse-senda-config.json", casos);
  });
});

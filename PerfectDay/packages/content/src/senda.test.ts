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
    delete c.reloj.marchaMin;
    const r = parseSendaConfig(c);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      casos.campoQueFalta = [...r.errors];
      expect(r.errors.some((e) => e.startsWith("reloj.marchaMin"))).toBe(true);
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
    c.companias[0].desbloqueo = "no_existe";
    const r = parseSendaConfig(c);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      casos.referencia = [...r.errors];
      expect(r.errors.some((e) => e.startsWith("companias.0.desbloqueo"))).toBe(true);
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

/** TC-1417 (DEC-137, ESP-015 §3): el esquema y los datos de La Senda sin plazo, recargo ni vigilia. */
describe("TC-1417 esquema y datos sin plazo ni vigilia", () => {
  it("TC-1417 el esquema rechaza reloj.plazo, reloj.recargo y reloj.vigilia", () => {
    const claves: Record<string, unknown> = {
      plazo: 330,
      recargo: { tramosPorUnidad: 6, maxUnidades: 3, unidad: "unit.rival_morralla" },
      vigilia: { tramos: 40, afliccion: "agotamiento" },
    };
    const errores: Record<string, string[]> = {};
    for (const [k, v] of Object.entries(claves)) {
      const c = raw();
      c.reloj[k] = v;
      const r = parseSendaConfig(c);
      errores[k] = r.ok ? [] : [...r.errors];
      expect(r.ok, `reloj.${k} debería rechazarse`).toBe(false);
    }
    const real = raw();
    for (const k of ["plazo", "recargo", "vigilia"]) expect(real.reloj).not.toHaveProperty(k);
    for (const k of ["tramoDeMargen", "tramosDeMargenMax"])
      expect(real.puntuacion).not.toHaveProperty(k);
    evidence("TC-1417", "esquema-sin-plazo.json", errores);
  });

  it("TC-1417 ninguna ascensión apunta a una ruta inexistente", () => {
    const c = raw();
    const rutas: Record<string, unknown> = {};
    for (const a of c.ascensiones as { nivel: number; ajustes: { ruta: string }[] }[]) {
      for (const aj of a.ajustes) {
        let v: unknown = c;
        for (const k of aj.ruta.split(".")) {
          v = v !== null && typeof v === "object" ? (v as Record<string, unknown>)[k] : undefined;
        }
        rutas[`${a.nivel}:${aj.ruta}`] = v;
        expect(typeof v, `ascensión ${a.nivel}: ${aj.ruta}`).toBe("number");
      }
    }
    const a1 = (c.ascensiones as { nivel: number }[]).find((a) => a.nivel === 1);
    expect(a1).toEqual({
      nivel: 1,
      name: "Ascensión 1",
      description: "Los rivales se refuerzan más deprisa cada día.",
      ajustes: [{ ruta: "rivales.escaladoPorDia", op: "sumar", valor: 0.01 }],
    });
    const r = parseSendaConfig(c);
    expect(r.ok ? [] : r.errors).toEqual([]);
    evidence("TC-1417", "rutas-de-ascension.json", rutas);
  });
});

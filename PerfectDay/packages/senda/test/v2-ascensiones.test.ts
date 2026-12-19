/**
 * Ascensiones v2 (ESP-010 §4.6; ESP-012 §4.4, regla 18; DEC-072): TC-703 (las siete ascensiones como ajustes
 * numéricos por ruta) y TC-708 [alternativo] (configuraciones que parseSendaConfig rechaza; asalto extra de más).
 */
import { describe, expect, it } from "vitest";
import { parseSendaConfig } from "@perfectday/content";
import { effectiveConfig } from "../src/clock";
import { generateRival, templateType } from "../src/rival";
import type { Parada, RunState, SendaCtx } from "../src/types";
import { newRun, withConfig } from "./helpers";
import { clone, evidence, sendaCtx } from "./support";

const base = sendaCtx();

/** Rutas de cada ascensión según la tabla de ESP-010 §4.6 (columna «Ajustes en datos»). */
const RUTAS: Readonly<Record<number, readonly string[]>> = {
  1: ["rivales.escaladoPorDia"], // DEC-137: antes reloj.plazo
  2: [
    "rivales.unidadesExtra.elite.0",
    "rivales.unidadesExtra.elite.1",
    "rivales.unidadesExtra.elite.2",
    "rivales.unidadesExtra.jefe.0",
    "rivales.unidadesExtra.jefe.1",
    "rivales.unidadesExtra.jefe.2",
  ],
  3: ["caidas.pvRetorno", "modos.muertePermanente.reclutaEnCampamento"],
  4: ["mercado.multPrecio", "descansos.multPrecio", "compania.multPrecioPlaza"],
  5: ["rivales.jefeFinal.rangoGuardiaExtra", "rivales.jefeFinal.asaltosExtra"],
  6: ["rivales.unidadesExtra.batalla.2"],
  7: ["rivales.rangoMin.0"],
};

/** Hojas numéricas de un objeto, por ruta con puntos. */
function hojas(x: unknown, pre = "", out: Record<string, unknown> = {}): Record<string, unknown> {
  if (x !== null && typeof x === "object") {
    for (const [k, v] of Object.entries(x)) hojas(v, pre ? `${pre}.${k}` : k, out);
  } else out[pre] = x;
  return out;
}
const conAscension = (c: SendaCtx, seed: number, n: number): RunState => {
  const r = clone(newRun(c, seed));
  r.ascension = n;
  return r as RunState;
};
const combate = (run: RunState): Parada[] =>
  Object.values(run.paradas)
    .filter((p) => p.tipo === "batalla" || p.tipo === "elite" || p.tipo === "jefe")
    .sort((a, b) => a.id.localeCompare(b.id));

describe("TC-703 las siete ascensiones", () => {
  it("TC-703 cada nivel difiere del anterior exactamente en las rutas de su fila de ESP-010 §4.6", () => {
    const tabla: Record<number, string[]> = {};
    expect(base.config.ascensiones.map((a) => a.nivel)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    for (let n = 1; n <= 7; n++) {
      const antes = hojas(effectiveConfig(base, n - 1));
      const despues = hojas(effectiveConfig(base, n));
      const cambian = Object.keys(despues)
        .filter((k) => despues[k] !== antes[k])
        .sort();
      expect(cambian, `ascensión ${n}`).toEqual([...(RUTAS[n] ?? [])].sort());
      const def = base.config.ascensiones.find((a) => a.nivel === n);
      expect(def?.ajustes.map((a) => a.ruta).sort()).toEqual([...(RUTAS[n] ?? [])].sort());
      expect(def?.name).toBe(`Ascensión ${n}`);
      expect(def?.description).not.toBe("");
      // Ninguna ruta apunta a una plantilla.
      for (const a of def?.ajustes ?? [])
        expect(a.ruta.startsWith("rivales.plantillas")).toBe(false);
      tabla[n] = cambian;
    }
    // Desbloqueos de las ascensiones 6 y 7.
    for (const n of [6, 7]) {
      expect(
        base.config.desbloqueos.some((d) => d.otorga.kind === "ascension" && d.otorga.nivel === n),
      ).toBe(true);
    }
    evidence("TC-703", "rutas.json", tabla);
  });

  it("TC-703 effectiveConfig admite rutas con índices de lista sin tocar el resto de la lista", () => {
    const c = effectiveConfig(base, 6);
    const b = base.config.rivales.unidadesExtra.batalla;
    expect(c.rivales.unidadesExtra.batalla.slice(0, 2)).toEqual(b.slice(0, 2));
    expect(c.rivales.unidadesExtra.batalla[2]).not.toBe(b[2]);
    expect(Array.isArray(c.rivales.unidadesExtra.batalla)).toBe(true);
  });

  it("TC-703 ascensión 2: élites y jefes con una unidad más en su primer asalto; ascensión 5: jefe final de 3 asaltos con la guardia más alta", () => {
    let elites = 0;
    let jefes = 0;
    for (let seed = 1; seed <= 100; seed++) {
      const a1 = conAscension(base, seed, 1);
      const a2 = conAscension(base, seed, 2);
      for (const parada of combate(a1)) {
        const tipo = templateType(base.config, parada);
        if (tipo !== "elite" && tipo !== "jefe" && tipo !== "jefeFinal") continue;
        const x = generateRival(base, a1, parada, 1);
        const y = generateRival(base, a2, parada, 1);
        expect(y.asaltos[0]?.units.length).toBe((x.asaltos[0]?.units.length ?? 0) + 1);
        if (tipo === "elite") elites++;
        else jefes++;
      }
      const a4 = conAscension(base, seed, 4);
      const a5 = conAscension(base, seed, 5);
      const final = combate(a4).find((p) => templateType(base.config, p) === "jefeFinal") as Parada;
      const f4 = generateRival(base, a4, final, 1);
      const f5 = generateRival(base, a5, final, 1);
      expect(f4.asaltos).toHaveLength(2);
      expect(f5.asaltos).toHaveLength(3);
      const plantilla = base.config.rivales.plantillas.find((t) => t.id === f5.plantillaId);
      const guardia = plantilla?.asaltos[1]?.nucleo.findIndex((u) => u.guardia === true) ?? -1;
      expect(guardia).toBeGreaterThanOrEqual(0);
      expect(f5.asaltos[1]?.units[guardia]?.rank).toBeGreaterThan(
        f4.asaltos[1]?.units[guardia]?.rank ?? 0,
      );
      expect(f5.asaltos[1]?.units[guardia]?.rank).toBeLessThan(base.config.compania.rangoHeroe);
    }
    expect(elites + jefes).toBeGreaterThan(0);
  });

  it("TC-703 ascensión 7: ningún rival de rango 1 en el acto 1, salvo la unidad de relleno", () => {
    const recargo = base.config.rivales.unidadDeRelleno;
    for (let seed = 1; seed <= 200; seed++) {
      const run = conAscension(base, seed, 7);
      for (const parada of combate(run).filter((p) => p.acto === 1)) {
        for (const u of generateRival(base, run, parada, 1).asaltos.flatMap((a) => a.units)) {
          if (u.unitId === recargo && u.rank === 1) continue;
          expect(u.rank).toBeGreaterThan(1);
        }
      }
    }
  });
});

describe("TC-708 [alternativo] configuraciones de ascensión no válidas", () => {
  const rechaza = (mutar: (c: ReturnType<typeof clone>) => void, ruta: string) => {
    const c = clone(base.config);
    mutar(c);
    const r = parseSendaConfig(c);
    expect(r.ok).toBe(false);
    if (!r.ok)
      expect(
        r.errors.some((e) => e.startsWith(ruta)),
        r.errors.join("; "),
      ).toBe(true);
    return r;
  };

  it("TC-708 [alternativo] parseSendaConfig rechaza asaltosExtra de más, extra o guardia fuera del jefe final y una ruta que no apunta a un número", () => {
    const out = {
      asaltosExtra: rechaza(
        (c) => (c.rivales.jefeFinal.asaltosExtra = 2),
        "rivales.jefeFinal.asaltosExtra",
      ),
      extra: rechaza((c) => {
        const t = c.rivales.plantillas.find((x: { id: string }) => x.id === "patrulla");
        t.asaltos[0].fraccion = 0.6;
        t.asaltos.push({ ...t.asaltos[0], fraccion: 0.4 });
        t.asaltos.push({ ...t.asaltos[0], extra: true, fraccion: 0.3 });
      }, "rivales.plantillas"),
      guardia: rechaza((c) => {
        const t = c.rivales.plantillas.find((x: { id: string }) => x.id === "patrulla");
        t.asaltos[0].nucleo[0].guardia = true;
      }, "rivales.plantillas"),
      ruta: rechaza(
        (c) => (c.ascensiones[0].ajustes[0].ruta = "rivales.plantillas.0.nombre"),
        "ascensiones",
      ),
      rutaInexistente: rechaza(
        (c) => (c.ascensiones[6].ajustes[0].ruta = "rivales.rangoMin.9"),
        "ascensiones",
      ),
    };
    evidence("TC-708", "rechazos.json", out);
  });

  it("TC-708 [alternativo] si una ascensión deja asaltosExtra por encima de los disponibles, generateRival juega solo los que hay", () => {
    const c = withConfig(base, (x) => {
      const a5 = x.ascensiones.find((a: { nivel: number }) => a.nivel === 5);
      a5.ajustes = a5.ajustes.map((a: { ruta: string }) =>
        a.ruta === "rivales.jefeFinal.asaltosExtra" ? { ...a, op: "fijar", valor: 3 } : a,
      );
    });
    expect(effectiveConfig(c, 5).rivales.jefeFinal.asaltosExtra).toBe(3);
    const run = conAscension(c, 2, 5);
    const final = combate(run).find((p) => templateType(c.config, p) === "jefeFinal") as Parada;
    const r = generateRival(c, run, final, 1);
    const t = c.config.rivales.plantillas.find((x) => x.id === r.plantillaId);
    expect(r.asaltos).toHaveLength(t?.asaltos.length ?? 0);
    evidence("TC-708", "asaltos-de-mas.json", { asaltos: r.asaltos.map((a) => a.nombre) });
  });
});

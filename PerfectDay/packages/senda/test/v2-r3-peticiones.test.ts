/**
 * Peticiones de R3 (N3-01): TC-770 — `rivalDeployment` exportada y coincidente con battleSetup, recluta tipo con su
 * precio, textos de encuentros sin números escritos e `iconId` en todas las reliquias, pactos y maldiciones.
 */
import { describe, expect, it } from "vitest";
import { unitCost } from "@perfectday/protocol";
import { battleSetup, recruitPrice, rivalDeployment, typicalRecruit } from "../src";
import type { DespliegueRival } from "../src";
import { enFase, newRun, withConfig } from "./helpers";
import { evidence, sendaCtx } from "./support";

const real = sendaCtx();

describe("TC-770 peticiones de R3", () => {
  it("TC-770 rivalDeployment (exportada) da las casillas rivales del asalto en curso, las mismas que battleSetup", () => {
    const filas: unknown[] = [];
    for (const despliegue of ["zona", "flancos", "dosBordes", "adelantado"] as DespliegueRival[]) {
      const c = withConfig(real, (cfg) => {
        for (const t of cfg.rivales.plantillas)
          for (const a of t.asaltos) a.despliegue = despliegue;
      });
      for (const seed of [1, 2, 3]) {
        const run = enFase(c, "batalla", { seed });
        const p = run.pendiente;
        if (p?.fase !== "batalla") throw new Error("sin batalla");
        const setup = battleSetup(c, run);
        const b = setup.armies.find((x) => x.side === "B");
        const n = p.rival.asaltos[p.asalto - 1]?.units.length ?? 0;
        const casillas = rivalDeployment(setup.catalog, setup.map, despliegue, n);
        expect(casillas).toEqual(b?.units.map((u) => u.pos));
        filas.push({ despliegue, seed, casillas });
      }
    }
    evidence("TC-770", "despliegue-rival.json", filas);
  });

  it("TC-770 typicalRecruit: la unidad del rival tipo a rango 1 con su precio de mercado (multiplicador incluido)", () => {
    const c = withConfig(real, (cfg) => (cfg.mercado.multPrecio = 1.25));
    const run = newRun(c, 4);
    const t = typicalRecruit(c, run);
    expect(t.unitId).toBe(c.config.rivales.rivalTipo);
    expect(t.rank).toBe(1);
    const coste = unitCost(c.catalog, t.unitId, 1) ?? 0;
    expect(t.precio).toBe(Math.ceil(coste * 1.25 - 1e-9));
    expect(t.precio).toBe(recruitPrice(c, run, t.unitId, 1));
    expect(typicalRecruit(real, newRun(real, 4)).precio).toBe(
      Math.ceil(coste * real.config.mercado.multPrecio - 1e-9),
    );
    evidence("TC-770", "recluta-tipo.json", { multPrecio: 1.25, coste, recluta: t });
  });

  it("TC-770 los textos de encuentros y malos encuentros no llevan números escritos", () => {
    const textos: string[] = [];
    for (const e of [...real.config.encuentros, ...real.config.malosEncuentros.lista]) {
      textos.push(e.name, e.texto, ...e.opciones.map((o) => o.texto));
    }
    expect(textos.filter((t) => /\d/.test(t))).toEqual([]);
    evidence("TC-770", "textos-encuentros.json", textos);
  });

  it("TC-770 toda reliquia, pacto y maldición lleva iconId ui.reliquia.<id>, sin repetir", () => {
    const lista = real.config.reliquias.lista;
    for (const r of lista) expect(r.iconId, r.id).toBe(`ui.reliquia.${r.id}`);
    expect(new Set(lista.map((r) => r.iconId)).size).toBe(lista.length);
    evidence(
      "TC-770",
      "iconos-reliquias.json",
      lista.map((r) => ({ id: r.id, clase: r.clase, iconId: r.iconId })),
    );
  });
});

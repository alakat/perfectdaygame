// Ola 4, A-22 (DEC-117 propuesta): reglas de La Senda generadas de la configuración efectiva. TC-1150 (entradas y
// cifras), TC-1151 (cambiar senda.json cambia el texto), TC-1152 (búsqueda) y TC-1153 (reglas v1: sin refuerzo diario).
import { describe, expect, it } from "vitest";
import { effectiveConfig } from "@perfectday/senda";
import sendaJson from "../../../packages/content/data/senda.json";
import { buildSendaContext, sendaContext } from "../src/game/senda/context";
import { buscarReglas, IDS_REGLAS_SENDA, reglasSenda } from "../src/game/senda/reglasSenda";
import { evidence } from "./support";

function config(raw: unknown = sendaJson) {
  const r = raw === sendaJson ? sendaContext() : buildSendaContext(raw);
  if (!r.ok) throw new Error(r.errors.join("; "));
  return r.ctx.config;
}
const texto = (c = config(), id?: string) =>
  reglasSenda(c)
    .filter((r) => !id || r.id === id)
    .flatMap((r) => [r.titulo, ...r.parrafos])
    .join("\n");

describe("TC-1150 reglas de La Senda con las cifras de la configuración", () => {
  it("TC-1150 una entrada por id, con título, icono y párrafos sin huecos", () => {
    const reglas = reglasSenda(config());
    expect(reglas.map((r) => r.id)).toEqual([...IDS_REGLAS_SENDA]);
    for (const r of reglas) {
      expect(r.titulo.length).toBeGreaterThan(3);
      expect(r.icono).toMatch(/^ui\./);
      expect(r.parrafos.length).toBeGreaterThan(0);
      for (const p of r.parrafos) expect(p).not.toMatch(/undefined|NaN|null|\[object/);
    }
    evidence("TC-1150", "reglas-senda-v1.json", reglas);
  });

  it("TC-1150 cita las cifras: tramos, día perfecto, descansos, experiencia y puntuación", () => {
    const c = config();
    const t = texto(c);
    expect(t).toContain(`${c.reloj.tramosPorFranja * 4} tramos por día`);
    // DEC-137: sin entradas de plazo ni de vigilia (TC-1424).
    expect(texto(c, "dia-perfecto")).toContain(`${c.reloj.diaPerfecto.provisiones} provisiones`);
    expect(texto(c, "descansos")).toContain(`${Math.round(c.descansos.acampar.cura * 100)} %`);
    for (const exp of Object.values(c.experiencia.umbrales))
      expect(texto(c, "experiencia")).toContain(String(exp));
    expect(texto(c, "puntuacion")).toContain(`+${c.puntuacion.batalla}`);
    expect(texto(c, "puntuacion")).toContain(`−${-c.puntuacion.muerte}`);
  });

  it("TC-1150 con una ascensión, la configuración efectiva (no la base)", () => {
    const ctx = sendaContext();
    if (!ctx.ok) throw new Error();
    // DEC-137: antes se comprobaba con el plazo; ahora con el escalado por día que sube la ascensión 1.
    const pct = (x: number) => `${Math.round(x * 100)} %`;
    const ef = effectiveConfig(ctx.ctx, 1);
    expect(ef.rivales.escaladoPorDia).toBeGreaterThan(ctx.ctx.config.rivales.escaladoPorDia);
    expect(texto(ef, "refuerzo")).toContain(
      `un ${pct(ef.rivales.escaladoPorDia)} más de presupuesto`,
    );
    expect(texto(ef, "refuerzo")).not.toBe(texto(ctx.ctx.config, "refuerzo"));
  });
});

describe("TC-1151 cambiar senda.json cambia el texto", () => {
  it("TC-1151 tramos por franja, plazas, día perfecto y multiplicador del modo salen de los datos", () => {
    const raw = structuredClone(sendaJson) as typeof sendaJson;
    raw.reloj.tramosPorFranja = 7;
    raw.reloj.diaPerfecto.provisiones = 123;
    raw.modos.muertePermanente.multPuntuacion = 3.5;
    raw.compania.preciosPlaza = raw.compania.preciosPlaza.map(() => 999);
    const c = config(raw);
    expect(texto(c, "reloj")).toContain(`${7 * raw.reloj.franjas.length} tramos por día`);
    expect(texto(c, "dia-perfecto")).toContain("123 provisiones");
    expect(texto(c, "modos")).toContain("× 3,5");
    expect(texto(c, "plazas")).toContain("999");
  });
});

describe("TC-1152 búsqueda en las reglas", () => {
  it("TC-1152 sin acentos ni mayúsculas; vacía devuelve todas; sin resultados, lista vacía", () => {
    const reglas = reglasSenda(config());
    expect(buscarReglas(reglas, "")).toHaveLength(reglas.length);
    expect(buscarReglas(reglas, "CICATRIZ").map((r) => r.id)).toContain("modos");
    expect(buscarReglas(reglas, "relevo").map((r) => r.id)).toContain("asaltos");
    expect(buscarReglas(reglas, "campamento").map((r) => r.id)).toContain("descansos");
    expect(buscarReglas(reglas, "dia perfecto").map((r) => r.id)).toContain("dia-perfecto");
    expect(buscarReglas(reglas, "zzzz-no-existe")).toEqual([]);
  });
});

describe("TC-1153 [alternativo] reglas v1: sin refuerzo diario de vida", () => {
  it("TC-1153 con el conjunto v1 la entrada del refuerzo dice que la vida no sube", () => {
    const c = config();
    expect(c.rivales.refuerzoDiario).toBeUndefined();
    expect(texto(c, "refuerzo")).toContain("la vida de los rivales no sube");
  });
});

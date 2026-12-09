// Ola 4, A-22 (DEC-117 propuesta): con el conjunto de reglas v2, la entrada del refuerzo diario cita DEC-097 con sus
// cifras de senda.json. TC-1154.
import { describe, expect, it } from "vitest";
import { sendaContext } from "../src/game/senda/context";
import { reglasSenda } from "../src/game/senda/reglasSenda";

describe("TC-1154 reglas de La Senda con v2", () => {
  it("TC-1154 el refuerzo diario sale con su porcentaje y su tope", () => {
    const r = sendaContext();
    if (!r.ok) throw new Error(r.errors.join("; "));
    const ref = r.ctx.config.rivales.refuerzoDiario;
    expect(ref).toBeDefined();
    const t = reglasSenda(r.ctx.config)
      .find((x) => x.id === "refuerzo")
      ?.parrafos.join(" ");
    expect(t).toContain(`${Math.round((ref?.porDia ?? 0) * 100)} % por día`);
    expect(t).toContain(`× ${String(ref?.max ?? 0).replace(".", ",")}`);
    for (const x of reglasSenda(r.ctx.config))
      for (const p of x.parrafos) expect(p).not.toMatch(/undefined|NaN/);
  });
});

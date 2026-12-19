// DEC-137 (ESP-015 §3): La Senda no tiene plazo ni vigilia. TC-1424: ningún texto que el cliente genera para la
// senda (reglas de `reglasSenda.ts`, tabla de ayuda de `ayuda.ts` y la enciclopedia) nombra el plazo ni la vigilia.
// Los textos del borrador en línea (`DraftConnection`, `lobby.ts`) no son de la senda y no entran.
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { effectiveConfig } from "@perfectday/senda";
import { AYUDA, ayudaDe, IDS_AYUDA } from "../src/game/ayuda";
import { sendaContext } from "../src/game/senda/context";
import { IDS_REGLAS_SENDA, reglasSenda } from "../src/game/senda/reglasSenda";
import { evidence } from "./support";

const PROHIBIDO = /plazo|vigilia/i;
const CLIENTE = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function ctx() {
  const r = sendaContext();
  if (!r.ok) throw new Error(r.errors.join("; "));
  return r.ctx;
}

describe("TC-1424 reglas, ayuda y enciclopedia no nombran el plazo ni la vigilia", () => {
  it("TC-1424 las reglas de la senda (base y con cada ascensión) no tienen entradas ni textos de plazo o vigilia", () => {
    const c = ctx();
    const niveles = [0, ...c.config.ascensiones.map((a) => a.nivel)];
    const hallazgos: string[] = [];
    for (const nivel of niveles) {
      for (const r of reglasSenda(effectiveConfig(c, nivel))) {
        for (const t of [r.id, r.titulo, r.icono, ...r.parrafos])
          if (PROHIBIDO.test(t)) hallazgos.push(`asc ${nivel} · ${r.id}: ${t}`);
      }
    }
    evidence("TC-1424", "reglas-con-plazo-o-vigilia.json", hallazgos);
    expect(IDS_REGLAS_SENDA.filter((id) => PROHIBIDO.test(id))).toEqual([]);
    expect(hallazgos).toEqual([]);
  });

  it("TC-1424 la ayuda de los iconos (con y sin cifras) no nombra el plazo ni la vigilia", () => {
    const config = ctx().config;
    const hallazgos: string[] = [];
    for (const id of IDS_AYUDA) {
      for (const e of [AYUDA[id], ayudaDe(id), ayudaDe(id, { config })])
        if (e && PROHIBIDO.test(`${e.id} ${e.nombre} ${e.texto}`))
          hallazgos.push(`${e.id}: ${e.nombre} · ${e.texto}`);
    }
    evidence("TC-1424", "ayuda-con-plazo-o-vigilia.json", hallazgos);
    expect(hallazgos).toEqual([]);
  });

  it("TC-1424 la enciclopedia de la senda no sugiere ni enlaza el plazo o la vigilia", () => {
    const fuente = readFileSync(resolve(CLIENTE, "src/ui/senda/EnciclopediaSenda.tsx"), "utf8");
    const lineas = fuente.split("\n").filter((l) => PROHIBIDO.test(l));
    evidence("TC-1424", "enciclopedia-con-plazo-o-vigilia.json", lineas);
    expect(lineas).toEqual([]);
  });
});

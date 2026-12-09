// Ola 4, P-12 (DEC-111 propuesta): la crónica de la senda viaja comprimida en el fragmento del enlace (#v1.…), sin
// servidor. TC-1106 (codificar y decodificar), TC-1107 (enlaces dañados: error amable, nunca una excepción) y TC-1108
// (textos de la web).
import { describe, expect, it } from "vitest";
import {
  POLITICAS,
  runSenda,
  sendaChronicle,
  type CronicaSenda,
  type HechoCronica,
} from "@perfectday/senda";
import {
  cabeceraParada,
  iconoHecho,
  nombreDe,
  subtituloCronica,
  textoErrorCronica,
  textoHecho,
  tituloCronica,
  unidadDeHecho,
} from "../src/game/senda/cronicaTextos";
import {
  codificarCronica,
  decodificarCronica,
  enlaceCronica,
  fragmentoDeEnlace,
  MAX_ENLACE,
} from "../src/game/senda/cronicaWeb";
import { sendaContext } from "../src/game/senda/context";
import { evidence } from "./support";

const r = sendaContext();
if (!r.ok) throw new Error(r.errors.join("; "));
const ctx = r.ctx;

function politicaDe(nombre: keyof typeof POLITICAS) {
  const p = POLITICAS[nombre];
  if (!p) throw new Error(`sin política ${nombre}`);
  return p;
}

function cronica(seed: number, politica: keyof typeof POLITICAS = "cauto"): CronicaSenda {
  const s = runSenda(ctx, { seed, companyId: "guardia", politica: politicaDe(politica) });
  if (!s.run) throw new Error("sin senda");
  return sendaChronicle(ctx, s.run);
}

/** La senda más larga de unas cuantas semillas (la que más ocupa en el enlace). */
function larga(): CronicaSenda {
  let mejor: CronicaSenda | null = null;
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) {
    const c = cronica(seed, "codicioso");
    if (!mejor || c.paradas.length > mejor.paradas.length) mejor = c;
  }
  if (!mejor) throw new Error("sin sendas");
  return mejor;
}

describe("TC-1106 crónica en el enlace", () => {
  it("TC-1106 codificar y decodificar devuelve la misma crónica", async () => {
    for (const seed of [7, 11]) {
      const c = cronica(seed);
      const f = await codificarCronica(c);
      expect(f.startsWith("v1.")).toBe(true);
      expect(f).toMatch(/^v1\.[A-Za-z0-9_-]+$/);
      const r = await decodificarCronica(f);
      expect(r).toEqual({ ok: true, cronica: c });
    }
  });

  it("TC-1106 la senda más larga cabe en un enlace razonable (< 4 KB)", async () => {
    const c = larga();
    const url = enlaceCronica("https://perfectday.example", await codificarCronica(c));
    expect(url.startsWith("https://perfectday.example/cronica#v1.")).toBe(true);
    expect(url.length).toBeLessThan(MAX_ENLACE);
    evidence("TC-1106", "longitud-enlace.json", {
      paradas: c.paradas.length,
      hechos: c.paradas.reduce((n, p) => n + p.hechos.length, 0),
      json: JSON.stringify(c).length,
      enlace: url.length,
    });
    expect(MAX_ENLACE).toBeLessThanOrEqual(4096);
  });

  it("TC-1106 el fragmento se lee de un enlace completo o del hash", async () => {
    const f = await codificarCronica(cronica(7));
    expect(fragmentoDeEnlace(`#${f}`)).toBe(f);
    expect(fragmentoDeEnlace(f)).toBe(f);
    expect(fragmentoDeEnlace("")).toBe("");
  });
});

describe("TC-1107 [error] enlaces de crónica dañados", () => {
  it("TC-1107 vacío, sin versión, versión desconocida, base64 roto o datos que no son una crónica", async () => {
    const buena = await codificarCronica(cronica(7));
    const casos: [string, string][] = [
      ["", "vacia"],
      ["hola", "formato"],
      ["v9.AAAA", "version"],
      ["v1.$$$***", "formato"],
      ["v1.AAAA", "formato"],
      [buena.slice(0, Math.floor(buena.length / 2)), "formato"],
    ];
    for (const [f, error] of casos) {
      const r = await decodificarCronica(f);
      expect(r, f).toEqual({ ok: false, error });
    }
    // JSON válido comprimido que no es una crónica.
    const raro = await codificarCronica({ hola: 1 } as unknown as CronicaSenda).catch(() => null);
    if (raro) expect((await decodificarCronica(raro)).ok).toBe(false);
  });
});

describe("TC-1108 textos de la web de la crónica", () => {
  it("TC-1108 título, subtítulo, cabeceras y una frase por hecho, sin ids internos", () => {
    const c = cronica(11, "codicioso");
    expect(tituloCronica(c)).toContain(c.compania.nombre);
    expect(subtituloCronica(c)).toContain(c.dia ? c.dia : String(c.seed));
    for (const p of c.paradas) {
      expect(cabeceraParada(p)).toMatch(/· Día \d+, /);
      for (const h of p.hechos) {
        const t = textoHecho(c, h);
        expect(t.length).toBeGreaterThan(5);
        expect(t).not.toMatch(/\bu\d+\b|undefined|null|reliquia\.|ensenanza\./);
        expect(iconoHecho(h)).toMatch(/^ui\./);
      }
    }
  });

  it("TC-1108 una batalla perdida dice ante quién; el título de una derrota nombra al rival", () => {
    const c = cronica(7);
    const h: HechoCronica = {
      k: "batalla",
      rival: "Patrulla",
      ganada: false,
      motivo: "empate",
      luz: "noche",
      asaltos: 2,
      unidad: null,
      participantes: [],
    };
    expect(textoHecho(c, h)).toBe(
      "Contra Patrulla: empate (cuenta como derrota) en 2 asaltos, con luz de noche.",
    );
    expect(unidadDeHecho(h)).toBeNull();
    const primera = c.paradas[0];
    if (!primera) throw new Error("sin paradas");
    const d = { ...c, resultado: "derrota" as const, paradas: [{ ...primera, hechos: [h] }] };
    expect(tituloCronica(d)).toBe(`${c.compania.nombre} cayó ante Patrulla`);
  });

  it("TC-1108 [error] cada error de enlace tiene su aviso amable; una unidad que falta es «alguien»", () => {
    for (const e of ["vacia", "formato", "version"] as const) {
      const t = textoErrorCronica(e);
      expect(t.titulo.length).toBeGreaterThan(10);
      expect(t.texto).toMatch(/senda/);
    }
    const c = cronica(7);
    expect(nombreDe(c, "no-existe")).toBe("alguien");
  });
});

/**
 * TC-580 (HU-052, camino feliz) y TC-581 (HU-052, camino de error): el esquema v2 de senda.json (ESP-012 §4.1) y sus
 * validaciones nuevas. DEC-065, DEC-066, DEC-067, DEC-068, DEC-069, DEC-080.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { evidence, PKG } from "../test/support";
import { parseSendaConfig } from "./senda";

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- los tests mutan el JSON libremente
type Json = Record<string, any>;
const raw = (): Json => JSON.parse(readFileSync(join(PKG, "data/senda.json"), "utf8")) as Json;

describe("TC-580 esquema v2 de senda.json", () => {
  it("TC-580 el senda.json real es la versión 2 y pasa parseSendaConfig", () => {
    const r = parseSendaConfig(raw());
    expect(r.ok ? [] : r.errors).toEqual([]);
    if (!r.ok) return;
    const c = r.config;
    expect(c.version).toBe(2);
    expect(c.reloj.franjas.map((f) => f.id)).toEqual(["alba", "dia", "ocaso", "noche"]);
    expect(c.compania.preciosPlaza).toHaveLength(c.compania.plazasMax - c.compania.plazasIniciales);
    expect(["permanente", "clasico"]).toContain(c.modos.porDefecto);
    evidence("TC-580", "resumen-v2.json", {
      version: c.version,
      reloj: c.reloj,
      modos: c.modos,
      compania: c.compania,
      experiencia: c.experiencia,
      plantillas: c.rivales.plantillas.map((t) => ({
        id: t.id,
        tipo: t.tipo,
        familia: t.familia ?? null,
        asaltos: t.asaltos.length,
      })),
      catalogoRivales: Object.keys(c.rivales.catalogo.units),
      ascensiones: c.ascensiones.map((a) => a.ajustes.map((x) => x.ruta)),
    });
  });

  it("TC-580 las plantillas de ESP-010 §4.4: 11 de batalla, 6 élites, 8 jefes de cuatro familias y el jefe final", () => {
    const r = parseSendaConfig(raw());
    if (!r.ok) throw new Error(r.errors.join("; "));
    const c = r.config;
    const n = c.actos.length;
    const de = (tipo: string) => c.rivales.plantillas.filter((t) => t.tipo === tipo);
    expect(de("batalla")).toHaveLength(11);
    expect(de("elite").map((t) => t.id)).toEqual([
      "elite_furia",
      "elite_guardiana",
      "elite_cazadora",
      "elite_hechicera",
      "elite_sereno",
      "elite_alborada",
    ]);
    expect(de("jefe")).toHaveLength(8);
    expect([...new Set(de("jefe").map((t) => t.familia))]).toEqual([
      "furia",
      "guardiana",
      "cazadora",
      "hechicera",
    ]);
    expect(c.rivales.plantillas.some((t) => t.id.startsWith("v1_"))).toBe(false);
    const final = de("jefeFinal");
    expect(final.map((t) => t.id)).toEqual(["jefe_final"]);
    expect(final[0]?.actos).toEqual([n]);
    // «Columna» es la única plantilla con tres asaltos; el tercero del jefe final es el asalto extra.
    expect(
      de("batalla")
        .filter((t) => t.asaltos.length === 3)
        .map((t) => t.id),
    ).toEqual(["columna"]);
    expect(final[0]?.asaltos.map((a) => a.extra === true)).toEqual([false, false, true]);
    // Todo jefe de acto: dos asaltos; el segundo arrastra a las supervivientes y su núcleo es la figura, una sola
    // unidad; sus escoltas salen de la cantera según el presupuesto (DEC-083).
    for (const t of de("jefe")) {
      expect(t.asaltos).toHaveLength(2);
      expect(t.asaltos[1]?.arrastraSupervivientes).toBe(true);
      expect(t.asaltos[1]?.nucleo).toHaveLength(1);
      expect(t.asaltos[1]?.cantera.length).toBeGreaterThan(0);
      expect([...t.luces].sort()).toEqual(["crepusculo", "dia", "noche"]);
    }
  });

  it("TC-580 los efectos de reloj son tramos enteros y ningún encuentro regala experiencia", () => {
    const c = raw();
    const opciones = [
      ...c.encuentros.flatMap((e: Json) => e.opciones),
      ...c.malosEncuentros.lista.flatMap((e: Json) => e.opciones),
    ] as Json[];
    for (const o of opciones) {
      for (const e of o.efectos as Json[]) {
        if (e.kind === "reloj") expect(Number.isInteger(e.tramos) && e.tramos >= 1).toBe(true);
        if (e.kind === "experiencia") expect(o.coste?.provisiones ?? 0).toBeGreaterThan(0);
      }
    }
  });
});

/** Aplica una mutación y devuelve los errores (la configuración debe quedar inválida). */
function errores(mutar: (c: Json) => void): string[] {
  const c = raw();
  mutar(c);
  const r = parseSendaConfig(c);
  return r.ok ? [] : [...r.errors];
}
const casos: Record<string, string[]> = {};
function rechaza(nombre: string, mutar: (c: Json) => void, prefijo: string): void {
  const e = errores(mutar);
  casos[nombre] = e;
  expect(e.length).toBeGreaterThan(0);
  expect(e.some((x) => x.startsWith(prefijo))).toBe(true);
}
const plantilla = (c: Json, id: string): Json =>
  c.rivales.plantillas.find((t: Json) => t.id === id) as Json;

describe("TC-581 [alternativo] validaciones nuevas del esquema v2", () => {
  it("TC-581 [alternativo] version distinta de 2", () => {
    rechaza("version", (c) => (c.version = 1), "version");
  });

  it("TC-581 [alternativo] franjas que no son exactamente alba, dia, ocaso y noche", () => {
    rechaza("franjasOrden", (c) => c.reloj.franjas.reverse(), "reloj.franjas");
    rechaza("franjasTres", (c) => c.reloj.franjas.pop(), "reloj.franjas");
  });

  it("TC-581 [alternativo] números del reloj que deben ser enteros mayores que 0", () => {
    for (const k of ["tramosPorFranja", "utPorTramo", "utPorTramoMin", "marchaMin"]) {
      rechaza(`reloj.${k}`, (c) => (c.reloj[k] = 0), `reloj.${k}`);
      rechaza(`reloj.${k}.decimal`, (c) => (c.reloj[k] = 2.5), `reloj.${k}`);
    }
    rechaza("marchas", (c) => (c.reloj.marchas = [2, 0]), "reloj.marchas.1");
    rechaza("diaPerfecto.batallas", (c) => (c.reloj.diaPerfecto.batallas = 0), "reloj.diaPerfecto");
    rechaza(
      "diaPerfecto.provisiones",
      (c) => (c.reloj.diaPerfecto.provisiones = 0),
      "reloj.diaPerfecto",
    );
  });

  it("TC-581 [alternativo] números del reloj que deben ser enteros mayores o iguales que 0", () => {
    rechaza("tramosMinBatalla", (c) => (c.reloj.tramosMinBatalla = -1), "reloj.tramosMinBatalla");
    rechaza(
      "diaPerfecto.maxBajas",
      (c) => (c.reloj.diaPerfecto.maxBajas = 0.5),
      "reloj.diaPerfecto",
    );
  });

  it("TC-581 [alternativo] preciosPlaza con una longitud distinta de plazasMax − plazasIniciales", () => {
    rechaza("preciosPlaza", (c) => c.compania.preciosPlaza.push(999), "compania.preciosPlaza");
  });

  it("TC-581 [alternativo] unidadesMin y unidadesMax sin una entrada por acto o con min > max", () => {
    rechaza("unidadesMinLongitud", (c) => c.rivales.unidadesMin.pop(), "rivales.unidadesMin");
    rechaza("unidadesMaxLongitud", (c) => c.rivales.unidadesMax.push(6), "rivales.unidadesMax");
    rechaza(
      "minMayor",
      (c) => (c.rivales.unidadesMin[0] = c.rivales.unidadesMax[0] + 1),
      "rivales.unidadesMin.0",
    );
  });

  it("TC-581 [alternativo] asaltos: de 1 a 3 y fracciones que suman 1", () => {
    rechaza(
      "sinAsaltos",
      (c) => (plantilla(c, "patrulla").asaltos = []),
      "rivales.plantillas.0.asaltos",
    );
    rechaza(
      "cuatroAsaltos",
      (c) => {
        const t = plantilla(c, "patrulla");
        const a = t.asaltos[0];
        t.asaltos = [0, 1, 2, 3].map(() => ({ ...a, fraccion: 0.25 }));
      },
      "rivales.plantillas.0.asaltos",
    );
    rechaza(
      "fracciones",
      (c) => (plantilla(c, "patrulla").asaltos[0].fraccion = 0.5),
      "rivales.plantillas.0.asaltos",
    );
  });

  it("TC-581 [alternativo] extra solo en la jefeFinal, al final, con fracción en (0, 1] y un asalto sin extra", () => {
    rechaza(
      "extraFueraDelJefeFinal",
      (c) => {
        const t = plantilla(c, "patrulla");
        t.asaltos.push({ ...t.asaltos[0], extra: true, fraccion: 0.3 });
      },
      "rivales.plantillas.0.asaltos.1.extra",
    );
    rechaza(
      "extraAntes",
      (c) => {
        const t = plantilla(c, "jefe_final");
        t.asaltos.unshift({ ...t.asaltos[0], extra: true, fraccion: 0.3 });
      },
      "rivales.plantillas",
    );
    rechaza(
      "extraFraccion",
      (c) => {
        const t = plantilla(c, "jefe_final");
        t.asaltos.push({ ...t.asaltos[0], extra: true, fraccion: 0 });
      },
      "rivales.plantillas",
    );
    rechaza(
      "todoExtra",
      (c) => {
        const t = plantilla(c, "jefe_final");
        t.asaltos.forEach((a: Json) => (a.extra = true));
      },
      "rivales.plantillas",
    );
  });

  it("TC-581 [alternativo] guardia fuera de la jefeFinal; núcleo mayor que unidadesMax; dos héroes de núcleo", () => {
    rechaza(
      "guardia",
      (c) =>
        (plantilla(c, "patrulla").asaltos[0].nucleo = [
          { unitId: "unit.soldier", rank: 1, guardia: true },
        ]),
      "rivales.plantillas.0.asaltos.0.nucleo.0.guardia",
    );
    rechaza(
      "nucleoGrande",
      (c) => {
        const n = c.rivales.unidadesMax[0] + 1;
        plantilla(c, "patrulla").asaltos[0].nucleo = Array.from({ length: n }, () => ({
          unitId: "unit.soldier",
          rank: 1,
        }));
      },
      "rivales.plantillas.0.asaltos.0.nucleo",
    );
    rechaza(
      "dosHeroes",
      (c) => {
        const h = c.compania.rangoHeroe;
        plantilla(c, "patrulla").asaltos[0].nucleo = [
          { unitId: "unit.soldier", rank: h },
          { unitId: "unit.lancer", rank: h },
        ];
      },
      "rivales.plantillas.0.asaltos",
    );
  });

  it("TC-581 [alternativo] actos inexistentes y menos de 4 batallas o ninguna élite por acto y luz", () => {
    rechaza(
      "actoInexistente",
      (c) => plantilla(c, "patrulla").actos.push(99),
      "rivales.plantillas.0.actos",
    );
    rechaza(
      "tresBatallas",
      (c) => (plantilla(c, "patrulla").luces = ["dia"]),
      "rivales.plantillas",
    );
    rechaza("pesoCero", (c) => (plantilla(c, "horda").peso = 0), "rivales.plantillas");
    rechaza(
      "sinElite",
      (c) =>
        c.rivales.plantillas
          .filter((t: Json) => t.tipo === "elite")
          .forEach((t: Json) => (t.luces = ["dia", "crepusculo"])),
      "rivales.plantillas",
    );
  });

  it("TC-581 [alternativo] jefes: familia obligatoria y solo en jefe; familias suficientes y por acto y luz; una jefeFinal", () => {
    rechaza(
      "jefeSinFamilia",
      (c) => delete c.rivales.plantillas.find((t: Json) => t.tipo === "jefe").familia,
      "rivales.plantillas",
    );
    rechaza(
      "familiaEnBatalla",
      (c) => (plantilla(c, "patrulla").familia = "furia"),
      "rivales.plantillas.0.familia",
    );
    rechaza(
      "unaFamilia",
      (c) =>
        c.rivales.plantillas
          .filter((t: Json) => t.tipo === "jefe")
          .forEach((t: Json) => (t.familia = "furia")),
      "rivales.plantillas",
    );
    rechaza(
      "familiaSinLuz",
      (c) => (c.rivales.plantillas.find((t: Json) => t.tipo === "jefe").luces = ["dia"]),
      "rivales.plantillas",
    );
    rechaza(
      "dosFinales",
      (c) => c.rivales.plantillas.push({ ...plantilla(c, "jefe_final"), id: "otro_final" }),
      "rivales.plantillas",
    );
    rechaza(
      "finalSinUltimoActo",
      (c) => (plantilla(c, "jefe_final").actos = [1]),
      "rivales.plantillas",
    );
  });

  it("TC-581 [alternativo] unidadesExtra, rangoMin y jefeFinal fuera de rango", () => {
    rechaza(
      "unidadesExtra",
      (c) => (c.rivales.unidadesExtra.elite = [0, 0]),
      "rivales.unidadesExtra.elite",
    );
    rechaza(
      "unidadesExtraNegativa",
      (c) => (c.rivales.unidadesExtra.batalla[0] = -1),
      "rivales.unidadesExtra",
    );
    rechaza("rangoMin", (c) => (c.rivales.rangoMin[0] = 0), "rivales.rangoMin");
    rechaza(
      "asaltosExtra",
      (c) => (c.rivales.jefeFinal.asaltosExtra = 2),
      "rivales.jefeFinal.asaltosExtra",
    );
    rechaza(
      "rangoGuardiaExtra",
      (c) => (c.rivales.jefeFinal.rangoGuardiaExtra = -1),
      "rivales.jefeFinal",
    );
  });

  it("TC-581 [alternativo] catálogo de rivales sin prefijo; soloModo no válido; rivalTipo vacío", () => {
    rechaza(
      "prefijo",
      (c) => {
        const m = c.rivales.catalogo.units["unit.rival_morralla"];
        c.rivales.catalogo.units["unit.morralla"] = { ...m, id: "unit.morralla" };
      },
      "rivales.catalogo.units.unit.morralla",
    );
    rechaza(
      "soloModo",
      (c) => (c.reliquias.lista[0].soloModo = "otro"),
      "reliquias.lista.0.soloModo",
    );
    rechaza("rivalTipo", (c) => (c.rivales.rivalTipo = ""), "rivales.rivalTipo");
  });

  it("TC-581 [alternativo] Sentencia con números distintos de 0 sin el hechizo en el catálogo de rivales", () => {
    const sinHechizo = (c: Json) => {
      const id: string = c.rivales.sentencia.spellId;
      c.rivales.catalogo.spells = Object.fromEntries(
        Object.entries(c.rivales.catalogo.spells).filter(([k]) => k !== id),
      );
    };
    rechaza(
      "sentencia",
      (c) => (sinHechizo(c), (c.rivales.sentencia.maxPorBatalla = 1)),
      "rivales.sentencia",
    );
    rechaza(
      "sentenciaProb",
      (c) => (sinHechizo(c), (c.rivales.sentencia.probElite = 0.25)),
      "rivales.sentencia",
    );
  });

  it("TC-581 [alternativo] Sentencia en una plantilla que no es de batalla; apoyo de luz inexistente", () => {
    rechaza(
      "sentenciaPlantilla",
      (c) => (c.rivales.sentencia.plantillasBatalla = ["elite_furia"]),
      "rivales.sentencia.plantillasBatalla.0",
    );
    rechaza(
      "apoyoDeLuz",
      (c) =>
        (c.luz.apoyosDeLuz["support.rival_fantasma"] = {
          luces: ["dia"],
          inactivo: "support.rival_guardia_del_alba_inactiva",
        }),
      "luz.apoyosDeLuz",
    );
  });

  it("TC-581 [alternativo] un encuentro o mal encuentro que da experiencia sin costar provisiones", () => {
    rechaza(
      "encuentroGratis",
      (c) => {
        const e = c.encuentros.find((x: Json) => x.id === "entrenamiento_alba");
        delete e.opciones.find((o: Json) => o.id === "entrenar").coste;
      },
      "encuentros",
    );
    rechaza(
      "malEncuentro",
      (c) =>
        c.malosEncuentros.lista[0].opciones[0].efectos.push({
          kind: "experiencia",
          cantidad: 1,
          a: "elegida",
        }),
      "malosEncuentros.lista.0.opciones.0",
    );
  });

  it("TC-581 [alternativo] una ascensión que apunta a una clave de v1 ya no es un número", () => {
    rechaza(
      "ascensionV1",
      (c) =>
        (c.ascensiones[1].ajustes = [
          { ruta: "rivales.multElite", op: "multiplicar", valor: 1.15 },
        ]),
      "ascensiones.1.ajustes.0.ruta",
    );
    evidence("TC-581", "validaciones-v2.json", casos);
  });
});

// DEC-141
describe("TC-1425 Tier de reliquia y efectos nuevos", () => {
  const primera = (c: Json): Json => c.reliquias.lista[0] as Json;
  const errores = (c: Json): readonly string[] => {
    const r = parseSendaConfig(c);
    return r.ok ? [] : r.errors;
  };

  it("TC-1425 las reliquias traen tier y el esquema admite los efectos nuevos", () => {
    const c = raw();
    const lista = c.reliquias.lista as Json[];
    // Las 32 originales son de Tier B (DEC-133); las 19 de la tarea 11 las comprueba TC-1430.
    expect(lista.slice(0, 32).every((r) => r.tier === "B")).toBe(true);
    expect(lista.every((r) => ["C", "B", "A", "S"].includes(r.tier))).toBe(true);

    const sinTier = raw();
    delete primera(sinTier).tier;
    const eSinTier = errores(sinTier);
    expect(eSinTier.some((e) => e.includes("tier"))).toBe(true);

    const tierMalo = raw();
    primera(tierMalo).tier = "X";
    expect(errores(tierMalo).some((e) => e.includes("tier"))).toBe(true);

    // `encargo: true` admite `efectos: []`; sin él se exige al menos un efecto.
    const encargo = raw();
    Object.assign(primera(encargo), { encargo: true, efectos: [] });
    expect(errores(encargo)).toEqual([]);
    const vacia = raw();
    primera(vacia).efectos = [];
    expect(errores(vacia).some((e) => e.includes("efectos"))).toBe(true);
    const encargoFalso = raw();
    Object.assign(primera(encargoFalso), { encargo: false, efectos: [] });
    expect(errores(encargoFalso).some((e) => e.includes("encargo"))).toBe(true);

    // Efectos nuevos y familia nueva.
    const nuevos = raw();
    Object.assign(primera(nuevos), {
      familia: "mercado",
      efectos: [
        { kind: "precioMercado", factor: 0.9 },
        { kind: "quitaAfliccionTrasBatalla", cantidad: 1 },
        { kind: "afliccionAlEmpezar", afliccion: c.aflicciones.lista[0].id, luz: "noche" },
        { kind: "sinCicatrices" },
      ],
    });
    expect(errores(nuevos)).toEqual([]);

    // La aflicción debe existir.
    const inexistente = raw();
    Object.assign(primera(inexistente), {
      efectos: [{ kind: "afliccionAlEmpezar", afliccion: "no_existe" }],
    });
    const eInex = errores(inexistente);
    expect(eInex.some((e) => e.includes("aflicción inexistente"))).toBe(true);

    evidence("TC-1425", "tier-y-efectos-nuevos.json", {
      reliquias: lista.length,
      tiers: [...new Set(lista.map((r) => r.tier))],
      sinTier: eSinTier,
      tierMalo: errores(tierMalo),
      vaciaSinEncargo: errores(vacia),
      aflicionInexistente: eInex,
    });
  });
});

// DEC-141, ESP-015 §9: las 19 piezas nuevas de PLAN-015a (tarea 11).
const PIEZAS_015A: readonly (readonly [string, "C" | "B" | "A" | "S", string])[] = [
  ["hebilla_de_laton", "C", "reliquia"],
  ["silbato_de_trampero", "C", "reliquia"],
  ["saquito_de_sal", "C", "reliquia"],
  ["odre_remendado", "C", "reliquia"],
  ["zurron_de_buhonero", "C", "reliquia"],
  ["yesca_seca", "C", "reliquia"],
  ["sello_del_baron", "C", "reliquia"],
  ["moneda_falsa", "C", "maldicion"],
  ["frio_en_los_huesos", "C", "maldicion"],
  ["diente_de_huargo", "B", "pacto"],
  ["vasija_sellada", "B", "pacto"],
  ["yelmo_del_vigia", "A", "reliquia"],
  ["hoja_de_torrenegra", "A", "reliquia"],
  ["lampara_de_santa_irsa", "A", "reliquia"],
  ["relicario_de_sal", "A", "reliquia"],
  ["arca_de_la_capataz", "A", "reliquia"],
  ["metal_especial", "A", "reliquia"],
  ["corona_del_vigia", "S", "reliquia"],
  ["sudario_de_santa_irsa", "S", "reliquia"],
];

describe("TC-1430 las 19 piezas nuevas del catálogo", () => {
  it("TC-1430 el catálogo tiene 51 piezas (32 + 19) con el Tier y la clase de ESP-015 §9", () => {
    const c = raw();
    const r = parseSendaConfig(c);
    expect(r.ok ? [] : r.errors).toEqual([]);
    const lista = c.reliquias.lista as Json[];
    expect(lista).toHaveLength(51);
    const porId = new Map(lista.map((x) => [x.id as string, x]));
    const filas = PIEZAS_015A.map(([id, tier, clase]) => {
      const p = porId.get(id);
      expect(p, id).toBeDefined();
      expect(p?.tier, id).toBe(tier);
      expect(p?.clase, id).toBe(clase);
      expect(p?.iconId, id).toBe(`ui.reliquia.${id}`);
      expect(String(p?.name ?? "").length, id).toBeGreaterThan(0);
      expect(String(p?.description ?? "").length, id).toBeGreaterThan(0);
      return { id, tier, clase, name: p?.name, efectos: (p?.efectos as Json[]).length };
    });
    // Solo el Metal especial es de encargo y solo él no tiene efectos.
    expect(lista.filter((x) => x.encargo === true).map((x) => x.id)).toEqual(["metal_especial"]);
    expect(lista.filter((x) => (x.efectos as Json[]).length === 0).map((x) => x.id)).toEqual([
      "metal_especial",
    ]);
    // Los ids de clase del Silbato de trampero existen en el catálogo de unidades.
    const catalogo = JSON.parse(readFileSync(join(PKG, "data/catalog.json"), "utf8")) as Json;
    const clases = new Set(
      Object.values(catalogo.units as Record<string, Json>).map((u) => u.classId as string),
    );
    const silbato = porId.get("silbato_de_trampero")?.efectos[0] as Json;
    for (const k of silbato.filtro.classIds as string[]) expect(clases.has(k), k).toBe(true);
    const cuenta = (t: string) => lista.filter((x) => x.tier === t).length;
    evidence("TC-1430", "catalogo-51-piezas.json", {
      total: lista.length,
      porTier: { C: cuenta("C"), B: cuenta("B"), A: cuenta("A"), S: cuenta("S") },
      nuevas: filas,
    });
  });
});

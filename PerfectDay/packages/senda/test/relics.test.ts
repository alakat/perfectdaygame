/**
 * TC-490 (HU-044, feliz) y TC-491 (HU-044, feliz): las reliquias (un `it` por cada kind de EfectoReliquia de v1 y
 * de FiltroUnidad; los de v2 —utPorTramo, tramosBatalla, plazas, provisionesBatallaFactor, ultimoAliento— los prueban
 * sus casos de ESP-012 §7.1) y los pactos. Configuraciones de prueba con reliquias a medida.
 */
import { unitCost } from "@perfectday/protocol";
import { describe, expect, it } from "vitest";
import {
  deploySlots,
  fallRisks,
  legalActions,
  recruitPrice,
  relicPool,
  type Efecto,
  arrivals,
  battleSetup,
  playBattle,
  restOptions,
  unitAttrs,
  unitMaxPv,
  type EfectoReliquia,
  type FiltroUnidad,
  type RunState,
  type SendaCtx,
} from "../src";
import { addScar } from "../src/core";
import { lootOffer } from "../src/stops";
import { act, fakeOutcome, lineal, newRun, resolve, toBattle, withConfig } from "./helpers";
import { clone, evidence, sendaCtx } from "./support";

const real = sendaCtx();
const base = lineal(real);
const cfg = base.config;

/** Contexto con una reliquia «r» con esos efectos (y «r2» opcional). */
function relic(
  efectos: readonly EfectoReliquia[],
  efectos2?: readonly EfectoReliquia[],
  from: SendaCtx = base,
): SendaCtx {
  return withConfig(from, (c) => {
    c.reliquias.lista = [
      {
        id: "r",
        name: "R",
        description: "",
        clase: "reliquia",
        tier: "B",
        familia: "atributos",
        efectos,
      },
      ...(efectos2
        ? [
            {
              id: "r2",
              name: "R2",
              description: "",
              clase: "reliquia",
              tier: "B",
              familia: "curacion",
              efectos: efectos2,
            },
          ]
        : []),
    ];
  });
}
const withRelics = (run: RunState, ids: string[]): RunState => ({ ...run, reliquias: ids });
const run0 = newRun(base, 6, "guardia");
const log: Record<string, unknown> = {};

describe("TC-490 reliquias", () => {
  it("TC-490 el senda.json real trae reliquias, pactos y maldiciones con ids únicos; pvRetorno solo en clásico y ultimoAliento solo en permanente", () => {
    const lista = real.config.reliquias.lista;
    const n = (c: string) => lista.filter((r) => r.clase === c).length;
    expect(n("reliquia")).toBeGreaterThan(0);
    expect(n("pacto")).toBeGreaterThan(0);
    expect(n("maldicion")).toBeGreaterThan(0);
    expect(n("reliquia") + n("pacto") + n("maldicion")).toBe(lista.length);
    expect(new Set(lista.map((r) => r.id)).size).toBe(lista.length);
    for (const r of lista) {
      if (r.efectos.some((e) => e.kind === "pvRetorno")) expect(r.soloModo).toBe("clasico");
      if (r.efectos.some((e) => e.kind === "ultimoAliento")) expect(r.soloModo).toBe("permanente");
    }
  });

  const filtros: Record<
    FiltroUnidad["kind"],
    (r: ReturnType<typeof clone>) => { filtro: FiltroUnidad; esperadas: string[] }
  > = {
    todas: (r) => ({
      filtro: { kind: "todas" },
      esperadas: r.compania.map((u: { key: string }) => u.key),
    }),
    clases: (r) => ({
      filtro: {
        kind: "clases",
        classIds: [base.catalog.units[r.compania[1].unitId]?.classId ?? ""],
      },
      esperadas: ["u2"],
    }),
    rangoMin: (r) => (
      (r.compania[0].rank = 3),
      { filtro: { kind: "rangoMin", rank: 3 }, esperadas: ["u1"] }
    ),
    rangoMax: (r) => (
      (r.compania[0].rank = 2),
      {
        filtro: { kind: "rangoMax", rank: 1 },
        esperadas: r.compania
          .filter((u: { rank: number }) => u.rank <= 1)
          .map((u: { key: string }) => u.key),
      }
    ),
    atributoMax: (r) => {
      r.compania[0].attrs.MOV = 1;
      r.compania[1].attrs.MOV = 50;
      r.compania[2].attrs.MOV = 50;
      return { filtro: { kind: "atributoMax", attr: "MOV", valor: 2 }, esperadas: ["u1"] };
    },
    conHechizo: (r) => ({
      filtro: { kind: "conHechizo" },
      esperadas: r.compania
        .filter((u: { unitId: string }) =>
          (base.catalog.units[u.unitId]?.actions ?? []).some(
            (a) => base.catalog.spells[a] !== undefined,
          ),
        )
        .map((u: { key: string }) => u.key),
    }),
  };
  for (const [kind, prep] of Object.entries(filtros)) {
    it(`TC-490 atributo con filtro ${kind}: solo suma a las unidades que lo cumplen`, () => {
      const r = clone(run0);
      const { filtro, esperadas } = prep(r);
      const c = relic([{ kind: "atributo", attr: "DEF", delta: 1, filtro }]);
      const sin = r as RunState;
      const con = withRelics(sin, ["r"]);
      const suben = con.compania.filter(
        (u) => unitAttrs(c, con, u.key).DEF === unitAttrs(c, sin, u.key).DEF + 1,
      );
      expect(suben.map((u) => u.key)).toEqual(esperadas);
      log[`filtro-${kind}`] = esperadas;
    });
  }

  it("TC-490 atributo con luz: solo en batallas de esa luz", () => {
    const c = relic([
      { kind: "atributo", attr: "INI", delta: 1, filtro: { kind: "todas" }, luz: "crepusculo" },
    ]);
    const con = withRelics(run0, ["r"]);
    expect(unitAttrs(c, con, "u1", "crepusculo").INI).toBe(
      unitAttrs(c, run0, "u1", "crepusculo").INI + 1,
    );
    expect(unitAttrs(c, con, "u1", "dia").INI).toBe(unitAttrs(c, run0, "u1", "dia").INI);
    expect(unitAttrs(c, con, "u1").INI).toBe(unitAttrs(c, run0, "u1").INI);
  });

  it("TC-490 sinPenaDeLuz: anula el ajuste negativo de su afinidad y no el positivo", () => {
    const c = relic([{ kind: "sinPenaDeLuz", afinidad: "diurna" }]);
    const con = withRelics(run0, ["r"]);
    const attr = c.config.luz.porUnidad[run0.compania[0]?.unitId ?? ""]?.attr ?? "ATQ";
    expect(c.config.luz.porUnidad[run0.compania[0]?.unitId ?? ""]?.afinidad).toBe("diurna");
    expect(unitAttrs(c, con, "u1", "noche")[attr]).toBe(unitAttrs(c, con, "u1")[attr]);
    expect(unitAttrs(c, con, "u1", "dia")[attr]).toBe(unitAttrs(c, run0, "u1", "dia")[attr]);
  });

  it("TC-490 curaTrasBatalla: tras ganar, toda la compañía recupera esa fracción", () => {
    const c = relic([{ kind: "curaTrasBatalla", fraccion: 0.5 }]);
    const run = toBattle(c, withRelics(newRun(c, 6), ["r"]));
    const after = resolve(
      c,
      run,
      fakeOutcome(c, run, { winner: "A", time: 50, pv: { u1: 1, u2: 1, u3: 1 } }),
    );
    for (const u of after.compania) {
      expect(u.pv).toBe(
        Math.min(unitMaxPv(c, after, u.key), 1 + Math.round(0.5 * unitMaxPv(c, after, u.key))),
      );
    }
  });

  it("TC-490 pvRetorno (modo clásico): la caída vuelve con su fracción; con dos, vale la menor", () => {
    const c = relic([{ kind: "pvRetorno", fraccion: 0.5 }], [{ kind: "pvRetorno", fraccion: 0.1 }]);
    for (const [ids, f] of [
      [["r"], 0.5],
      [["r", "r2"], 0.1],
    ] as const) {
      const run = toBattle(
        c,
        withRelics(newRun(c, 6, "guardia", { muertePermanente: false }), [...ids]),
      );
      const after = resolve(c, run, fakeOutcome(c, run, { winner: "A", time: 50, dead: ["u1"] }));
      expect(after.compania[0]?.pv).toBe(Math.max(1, Math.round(f * unitMaxPv(c, after, "u1"))));
    }
  });

  it("TC-490 provisionesPorBatalla: suma (o resta) a las provisiones de cada batalla ganada", () => {
    const c = relic([{ kind: "provisionesPorBatalla", cantidad: 4 }]);
    const sin = toBattle(c, newRun(c, 6));
    const con = withRelics(sin, ["r"]);
    const a = resolve(c, sin, fakeOutcome(c, sin, { winner: "A", time: 50 }));
    const b = resolve(c, con, fakeOutcome(c, con, { winner: "A", time: 50 }));
    expect(b.provisiones - a.provisiones).toBe(4);
  });

  it("TC-490 experienciaMasValiosa: sustituye a experiencia.masValiosa para la unidad más valiosa", () => {
    // Una cantidad distinta de la del fichero, para que la diferencia no sea 0.
    const cantidad = cfg.experiencia.masValiosa + 7;
    const c = relic([{ kind: "experienciaMasValiosa", cantidad }]);
    let hecho = false;
    for (let seed = 1; seed <= 40 && !hecho; seed++) {
      const sin = toBattle(c, newRun(c, seed));
      const b = playBattle(c, battleSetup(c, sin));
      if (b.state.winner !== "A") continue;
      const a1 = resolve(c, sin, b);
      const a2 = resolve(c, withRelics(sin, ["r"]), b);
      const mvp = a1.cronica.find((e) => e.tipo === "batallaResuelta");
      const key = mvp?.tipo === "batallaResuelta" ? mvp.masValiosa : null;
      if (!key) continue;
      const g = (r: RunState) => r.compania.find((u) => u.key === key)?.experiencia ?? 0;
      expect(g(a2) - g(a1)).toBe(cantidad - cfg.experiencia.masValiosa);
      hecho = true;
    }
    expect(hecho).toBe(true);
  }, 60_000);

  it("TC-490 costeDescanso y curaDescanso multiplican coste y cura de los descansos", () => {
    const c = relic(
      [{ kind: "costeDescanso", factor: 0.5 }],
      [{ kind: "curaDescanso", factor: 0.5 }],
    );
    const sin = restOptions(c, run0);
    const con = restOptions(c, withRelics(run0, ["r", "r2"]));
    const d = cfg.descansos;
    con.forEach((o, i) => {
      const t = o.descanso === "alto" || o.comoAlto ? d.alto : d.acampar;
      expect(o.coste.provisiones).toBe(
        Math.ceil(t.costePorUnidad * run0.compania.length * d.multPrecio * 0.5 - 1e-9),
      );
      expect(o.cura).toBeCloseTo((sin[i]?.cura ?? 0) * 0.5);
    });
  });

  it("TC-490 costeCurar multiplica el precio de curar en el mercado", () => {
    const c = relic([{ kind: "costeCurar", factor: 2 }]);
    const r = clone(withRelics(newRun(c, 6), ["r"]));
    r.visitadas = ["a1e1p0"];
    r.paradas.a1e2p0.tipo = "mercado";
    const m = act(c, r as RunState, { type: "elegirParada", paradaId: "a1e2p0" });
    const curar =
      m.pendiente?.fase === "mercado"
        ? m.pendiente.articulos.find((a) => a.tipo === "curar")
        : undefined;
    expect(curar?.coste.provisiones).toBe(
      Math.ceil(cfg.mercado.curar * cfg.mercado.multPrecio * 2 - 1e-9),
    );
  });

  it("TC-490 marcha: ceil((base + tramos) × factor), nunca por debajo de reloj.marchaMin", () => {
    // Marchas fijadas en el test: la entrada a a1e1p0 vale `entrada` tramos y el mínimo, 1.
    const entrada = 7;
    const fija = (c0: SendaCtx) => withConfig(c0, (x) => (x.reloj.marchaMin = 1));
    const c = fija(
      relic(
        [{ kind: "marcha", tramos: -1, factor: 1 }],
        [{ kind: "marcha", tramos: 0, factor: 0.5 }],
      ),
    );
    const r = clone(run0);
    r.paradas.a1e1p0.entrada = entrada;
    const run = r as RunState;
    expect(arrivals(c, withRelics(run, ["r"]))[0]?.tramos).toBe(entrada - 1);
    expect(arrivals(c, withRelics(run, ["r", "r2"]))[0]?.tramos).toBe(
      Math.ceil((entrada - 1) * 0.5),
    );
    const enorme = fija(relic([{ kind: "marcha", tramos: -10_000, factor: 1 }]));
    expect(arrivals(enorme, withRelics(run, ["r"]))[0]?.tramos).toBe(1);
  });

  it("TC-490 herirPorMarcha: cada marcha quita esa fracción a toda la compañía, sin bajar de 1 PV", () => {
    const c = relic([{ kind: "herirPorMarcha", fraccion: 0.05 }]);
    const run = withRelics(run0, ["r"]);
    const next = act(c, run, { type: "elegirParada", paradaId: "a1e1p0" });
    for (const u of next.compania) {
      const max = unitMaxPv(c, next, u.key);
      expect(u.pv).toBe(Math.max(1, max - Math.round(0.05 * max)));
    }
  });

  it("TC-490 sinRiesgoAlRaso: acampar al raso deja de tener riesgo", () => {
    const c = relic([{ kind: "sinRiesgoAlRaso" }], undefined, real);
    const r = newRun(c, 6);
    const riesgo = (x: RunState) =>
      restOptions(c, x).find((o) => o.descanso === "acamparAlba")?.riesgo;
    expect(riesgo(r)).toBe(real.config.malosEncuentros.probAlRaso);
    expect(riesgo(withRelics(r, ["r"]))).toBe(0);
  });

  it("TC-490 al perder un filtro (ascender con Amuleto del novato) los PV se recortan al máximo", () => {
    const c = relic([
      { kind: "atributo", attr: "VIT", delta: 1, filtro: { kind: "rangoMax", rank: 1 } },
    ]);
    const r = clone(withRelics(newRun(c, 6), ["r"]));
    r.compania[0].pv = unitMaxPv(c, r as RunState, "u1");
    r.fase = "ascenso";
    r.pendiente = {
      fase: "ascenso",
      unidad: "u1",
      rangoNuevo: 2,
      punto: 1,
      puntos: 1,
      opciones: ["ATQ", "DEF"],
    };
    const next = act(c, r as RunState, { type: "asignarAscenso", unidad: "u1", attr: "ATQ" });
    expect(next.compania[0]?.rank).toBe(2);
    expect(next.compania[0]?.pv).toBe(unitMaxPv(c, next, "u1"));
    expect(next.compania[0]?.pv).toBeLessThan(r.compania[0].pv);
    expect(next.cronica.some((e) => e.tipo === "pvCambiados" && e.causa === "recorte")).toBe(true);

    evidence("TC-490", "reliquias.json", log);
  });
});

describe("TC-491 pactos", () => {
  /** Victoria en una élite a medida (a1e2p0) con las reliquias dadas. */
  function eliteLoot(c: SendaCtx, reliquias: string[]): RunState {
    const r = clone(newRun(c, 6));
    r.visitadas = ["a1e1p0"];
    r.paradas.a1e2p0.tipo = "elite";
    r.reliquias = reliquias;
    const run = toBattle(c, act(c, r as RunState, { type: "elegirParada", paradaId: "a1e2p0" }));
    return resolve(c, run, fakeOutcome(c, run, { winner: "A", time: 50 }));
  }
  const clase = (id: string) => cfg.reliquias.lista.find((r) => r.id === id)?.clase;

  it("TC-491 tras una élite se ofrecen reliquias y pactos; siempre hay alguna opción que no es un pacto", () => {
    const run = eliteLoot(base, []);
    const ops = run.pendiente?.fase === "botin" ? run.pendiente.opciones : [];
    const rec = cfg.recompensaElite;
    expect(ops.filter((o) => clase(o.id) === "reliquia")).toHaveLength(rec.reliquias);
    expect(ops.filter((o) => clase(o.id) === "pacto")).toHaveLength(rec.pactos);
    expect(ops.some((o) => clase(o.id) !== "pacto")).toBe(true);
    for (const o of ops) expect(o.descripcion).not.toBe("");
    evidence("TC-491", "oferta-elite.json", ops);
  });

  it("TC-491 sin reliquias por conseguir la oferta se completa con botin.tabla", () => {
    const todas = cfg.reliquias.lista.filter((r) => r.clase === "reliquia").map((r) => r.id);
    const run = eliteLoot(base, todas);
    const ops = run.pendiente?.fase === "botin" ? run.pendiente.opciones : [];
    expect(ops.filter((o) => clase(o.id) === "reliquia")).toHaveLength(0);
    const tabla = cfg.botin.tabla.map((t) => t.id);
    expect(ops.filter((o) => tabla.includes(o.id)).length).toBeGreaterThanOrEqual(
      cfg.recompensaElite.reliquias,
    );
  });

  it("TC-491 un pacto se acepta con elegirBotin y aplica su ventaja y su contrapartida", () => {
    const pactos = cfg.reliquias.lista.filter((r) => r.clase === "pacto");
    for (const p of pactos) expect(p.efectos.length).toBeGreaterThanOrEqual(2);
    const corona = pactos.find((p) =>
      p.efectos.some((e) => e.kind === "atributo" && e.luz !== undefined),
    );
    if (!corona) throw new Error("sin pacto de luz");
    const run = eliteLoot(
      base,
      cfg.reliquias.lista.filter((r) => r.clase === "pacto" && r.id !== corona.id).map((r) => r.id),
    );
    const ops = run.pendiente?.fase === "botin" ? run.pendiente.opciones : [];
    expect(ops.some((o) => o.id === corona.id)).toBe(true);
    const next = act(base, run, { type: "elegirBotin", opcionId: corona.id });
    expect(next.reliquias).toContain(corona.id);
    for (const e of corona.efectos) {
      if (e.kind !== "atributo" || !e.luz) continue;
      const u = next.compania[0]?.key ?? "u1";
      expect(unitAttrs(base, next, u, e.luz)[e.attr]).toBe(
        Math.max(1, unitAttrs(base, run, u, e.luz)[e.attr] + e.delta),
      );
    }
  });

  it("TC-491 un pacto no se puede quitar como maldición", () => {
    const pacto = cfg.reliquias.lista.find((r) => r.clase === "pacto")?.id ?? "";
    const c = withConfig(base, (x) => {
      x.encuentros = [
        {
          id: "e",
          name: "E",
          texto: "t",
          opciones: [{ id: "o", texto: "o", efectos: [{ kind: "maldicion", accion: "quitar" }] }],
        },
      ];
    });
    const r = clone(newRun(c, 6));
    r.visitadas = ["a1e1p0"];
    r.paradas.a1e2p0.tipo = "encrucijada";
    r.reliquias = [pacto];
    const run = act(c, r as RunState, { type: "elegirParada", paradaId: "a1e2p0" });
    const o = run.pendiente?.fase === "encrucijada" ? run.pendiente.opciones[0] : undefined;
    expect(o?.disponible).toBe(false);
    expect(act(c, run, { type: "elegirOpcion", opcionId: "seguir" }).reliquias).toEqual([pacto]);
  });
});

// ── Tarea 9-10 de PLAN-015a (DEC-141, ESP-015 §9): sorteos por Tier y efectos nuevos ──────────────────────────

const rel = (
  id: string,
  tier: "C" | "B" | "A" | "S",
  extra: Record<string, unknown> = {},
  efectos: readonly EfectoReliquia[] = [{ kind: "utPorTramo", delta: 0 }],
) => ({
  id,
  name: id,
  description: "",
  clase: "reliquia",
  tier,
  familia: "atributos",
  efectos,
  ...extra,
});

describe("TC-1426 sorteos de reliquia por Tier", () => {
  it("TC-1426 un sorteo de reliquia al azar nunca da Tier A, S ni de encargo", () => {
    const efectos: readonly Efecto[] = [{ kind: "reliquia", id: "azar" }];
    const c = withConfig(base, (x) => {
      x.reliquias.lista = [
        rel("a", "A"),
        rel("s", "S"),
        rel("enc", "B", { encargo: true }, []),
        rel("b", "B"),
        rel("c", "C"),
      ];
      x.encuentros = [
        { id: "e", name: "E", texto: "t", opciones: [{ id: "o", texto: "o", efectos }] },
      ];
    });
    const salidas: Record<string, number> = {};
    for (let seed = 0; seed < 200; seed++) {
      const r = clone(newRun(c, seed));
      r.visitadas = ["a1e1p0"];
      r.paradas.a1e2p0.tipo = "encrucijada";
      const enc = act(c, r as RunState, { type: "elegirParada", paradaId: "a1e2p0" });
      const fin = act(c, enc, { type: "elegirOpcion", opcionId: "o" });
      const id = fin.reliquias[0] ?? "ninguna";
      salidas[id] = (salidas[id] ?? 0) + 1;
    }
    expect(Object.keys(salidas).sort()).toEqual(["b", "c"]);
    // Si solo quedan A, S y de encargo, la opción no está disponible.
    const solo = withConfig(c, (x) => {
      x.reliquias.lista = [rel("a", "A"), rel("enc", "B", { encargo: true }, [])];
    });
    const r = clone(newRun(solo, 3));
    r.visitadas = ["a1e1p0"];
    r.paradas.a1e2p0.tipo = "encrucijada";
    const enc = act(solo, r as RunState, { type: "elegirParada", paradaId: "a1e2p0" });
    const o = enc.pendiente?.fase === "encrucijada" ? enc.pendiente.opciones[0] : undefined;
    expect(o?.disponible).toBe(false);
    evidence("TC-1426", "sorteo-reliquia-azar.json", { salidas, sinPoolDisponible: o?.disponible });
  });

  it("TC-1426 relicPool excluye encargo, las ya tenidas y las de otra clase", () => {
    const c = withConfig(base, (x) => {
      x.reliquias.lista = [
        rel("a", "A"),
        rel("enc", "B", { encargo: true }, []),
        rel("b", "B"),
        rel("c", "C"),
        rel("p", "B", { clase: "pacto" }),
      ];
    });
    const run = newRun(c, 1);
    const f = { clase: "reliquia", tiers: ["C", "B"] } as const;
    expect(relicPool(c, run, f).sort()).toEqual(["b", "c"]);
    expect(relicPool(c, { ...run, reliquias: ["b"] }, f)).toEqual(["c"]);
    expect(relicPool(c, run, { clase: "pacto", tiers: ["C", "B"] })).toEqual(["p"]);
    expect(relicPool(c, run, { clase: "reliquia", tiers: ["A"] })).toEqual(["a"]);
  });

  /** Catálogo con piezas de todos los Tier y de encargo en las tres clases. */
  const todasLasClases: Parameters<typeof withConfig>[1] = (x) => {
    x.reliquias.lista = [
      rel("a", "A"),
      rel("s", "S"),
      rel("enc", "B", { encargo: true }, []),
      rel("b", "B"),
      rel("c", "C"),
      rel("pa", "A", { clase: "pacto" }),
      rel("ps", "S", { clase: "pacto" }),
      rel("penc", "B", { clase: "pacto", encargo: true }, []),
      rel("pb", "B", { clase: "pacto" }),
      rel("pc", "C", { clase: "pacto" }),
      rel("ma", "A", { clase: "maldicion" }),
      rel("menc", "B", { clase: "maldicion", encargo: true }, []),
      rel("mc", "C", { clase: "maldicion" }),
    ];
  };
  /** Ids que salen al resolver en 120 semillas una encrucijada con esos efectos. */
  const sorteoEncrucijada = (efectos: readonly Efecto[]) => {
    const c = withConfig(base, (x) => {
      todasLasClases(x);
      x.encuentros = [
        { id: "e", name: "E", texto: "t", opciones: [{ id: "o", texto: "o", efectos }] },
      ];
    });
    const salidas = new Set<string>();
    for (let seed = 0; seed < 120; seed++) {
      const r = clone(newRun(c, seed));
      r.visitadas = ["a1e1p0"];
      r.paradas.a1e2p0.tipo = "encrucijada";
      const enc = act(c, r as RunState, { type: "elegirParada", paradaId: "a1e2p0" });
      for (const id of act(c, enc, { type: "elegirOpcion", opcionId: "o" }).reliquias)
        salidas.add(id);
    }
    return [...salidas].sort();
  };

  it("TC-1426 el botín de élite y de jefe nunca ofrece Tier A, S ni de encargo", () => {
    const c = withConfig(base, todasLasClases);
    const vistas: Record<string, string[]> = {};
    for (const tipo of ["elite", "jefe"] as const) {
      const ids = new Set<string>();
      for (let seed = 0; seed < 80; seed++) {
        const ops = lootOffer(c, newRun(c, seed), `p${seed}`, tipo);
        for (const o of ops) if (c.config.reliquias.lista.some((x) => x.id === o.id)) ids.add(o.id);
      }
      vistas[tipo] = [...ids].sort();
      expect(vistas[tipo], tipo).toEqual(["b", "c", "pb", "pc"]);
    }
    evidence("TC-1426", "botin-elite-jefe-por-tier.json", vistas);
  });

  it("TC-1426 «pacto azar» solo da pactos de Tier C y B, sin encargo", () => {
    const salidas = sorteoEncrucijada([{ kind: "pacto", id: "azar" }]);
    expect(salidas).toEqual(["pb", "pc"]);
    evidence("TC-1426", "pacto-azar.json", salidas);
  });

  it("TC-1426 [error] una maldición al azar nunca es de encargo (sí de cualquier Tier)", () => {
    const salidas = sorteoEncrucijada([{ kind: "maldicion", accion: "poner", id: "azar" }]);
    expect(salidas).toEqual(["ma", "mc"]);
    evidence("TC-1426", "maldicion-azar-sin-encargo.json", salidas);
  });
});

describe("TC-1428 efectos de reliquia nuevos en la batalla", () => {
  const cfgAfl = (efectos: readonly EfectoReliquia[]) =>
    withConfig(base, (x) => {
      x.reliquias.lista = [rel("r", "B", {}, efectos)];
    });
  const conAfl = (run: RunState, keys: readonly string[]): RunState => {
    const r = clone(run);
    for (const u of r.compania)
      if (keys.includes(u.key)) u.aflicciones = [{ id: "deslumbrada", restantes: 2 }];
    return withRelics(r, ["r"]);
  };

  it("TC-1428 quitaAfliccionTrasBatalla quita una aflicción a una unidad al azar que la tenga al ganar", () => {
    const c = cfgAfl([{ kind: "quitaAfliccionTrasBatalla", cantidad: 1 }]);
    const r0 = newRun(c, 5, "guardia");
    const k = r0.compania.map((u) => u.key);
    const antes = conAfl(r0, [k[0] as string, k[1] as string]);
    const total = (r: RunState) => r.compania.reduce((n, u) => n + u.aflicciones.length, 0);
    const en = toBattle(c, antes);
    const gana = resolve(c, en, fakeOutcome(c, en, { winner: "A", time: 50 }));
    // Sin la reliquia, las dos afligidas conservan la suya (restantes 2 -> 1); con ella, una se quita.
    const sin = withRelics(en, []);
    const ganaSin = resolve(c, sin, fakeOutcome(c, sin, { winner: "A", time: 50 }));
    expect(total(ganaSin)).toBe(2);
    expect(total(gana)).toBe(1);
    expect(gana.cronica.some((e) => e.tipo === "afliccionPasada" && e.causa === "reliquia")).toBe(
      true,
    );
    // Sin unidades afligidas no hace nada.
    const limpio = toBattle(c, withRelics(r0, ["r"]));
    const gl = resolve(c, limpio, fakeOutcome(c, limpio, { winner: "A", time: 50 }));
    expect(total(gl)).toBe(0);
    expect(gl.cronica.some((e) => e.tipo === "afliccionPasada")).toBe(false);
    // Al perder no actúa.
    const pierde = resolve(c, en, fakeOutcome(c, en, { winner: "B", time: 50 }));
    expect(pierde.fase).toBe("fin");
    expect(total(pierde)).toBe(2);
    // Varias semillas: no siempre la misma unidad.
    const quitadas = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) {
      const r = conAfl(newRun(c, seed, "guardia"), [k[0] as string, k[1] as string]);
      const b = toBattle(c, r);
      const g = resolve(c, b, fakeOutcome(c, b, { winner: "A", time: 50 }));
      const sinAfl = g.compania.find(
        (u) => [k[0], k[1]].includes(u.key) && u.aflicciones.length === 0,
      );
      if (sinAfl) quitadas.add(sinAfl.key);
    }
    expect(quitadas.size).toBe(2);
    evidence("TC-1428", "quita-aflicciones.json", {
      afligidasAntes: 2,
      conReliquia: total(gana),
      sinReliquia: total(ganaSin),
      alPerder: total(pierde),
      unidadesQuitadas: [...quitadas],
    });
  });

  it("TC-1428 afliccionAlEmpezar con luz noche pone Deslumbrada a una unidad al azar al empezar una batalla de noche y a ninguna de día", () => {
    const c = cfgAfl([{ kind: "afliccionAlEmpezar", afliccion: "deslumbrada", luz: "noche" }]);
    const llegar = (seed: number, luz: "dia" | "noche") => {
      const r = clone(withRelics(newRun(c, seed, "guardia"), ["r"]));
      const a = legalActions(c, r as RunState).find((x) => x.type === "elegirParada");
      if (!a) throw new Error("sin parada");
      const d = clone(act(c, r as RunState, a));
      d.pendiente.luz = luz;
      return d as RunState;
    };
    const desplegar = (d: RunState, keys: readonly string[]) =>
      act(c, d, { type: "desplegar", unidades: keys });
    const afligidas = (r: RunState) =>
      r.compania.filter((u) => u.aflicciones.length > 0).map((u) => u.key);
    const noche = desplegar(llegar(5, "noche"), ["u1", "u2", "u3"]);
    expect(afligidas(noche)).toHaveLength(1);
    expect(noche.compania.find((u) => u.aflicciones.length > 0)?.aflicciones[0]?.id).toBe(
      "deslumbrada",
    );
    const dia = desplegar(llegar(5, "dia"), ["u1", "u2", "u3"]);
    expect(afligidas(dia)).toEqual([]);
    // Determinista por semilla y sorteada entre las desplegadas.
    expect(afligidas(desplegar(llegar(5, "noche"), ["u1", "u2", "u3"]))).toEqual(afligidas(noche));
    const vistas = new Set<string>();
    for (let seed = 1; seed <= 40; seed++) {
      const n = desplegar(llegar(seed, "noche"), ["u1", "u2", "u3"]);
      for (const k of afligidas(n)) vistas.add(k);
    }
    expect([...vistas].sort()).toEqual(["u1", "u2", "u3"]);
    evidence("TC-1428", "aflicion-al-empezar.json", {
      noche: afligidas(noche),
      dia: afligidas(dia),
      unidadesVistas: [...vistas].sort(),
    });
  });

  it("TC-1428 dos afliccionAlEmpezar de la misma reliquia sortean su unidad por separado", () => {
    const c = cfgAfl([
      { kind: "afliccionAlEmpezar", afliccion: "deslumbrada" },
      { kind: "afliccionAlEmpezar", afliccion: "fiebre" },
    ]);
    let distintas = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const r = withRelics(newRun(c, seed, "guardia"), ["r"]);
      const a = legalActions(c, r).find((x) => x.type === "elegirParada");
      if (!a) throw new Error("sin parada");
      const d = act(c, act(c, r, a), { type: "desplegar", unidades: ["u1", "u2", "u3"] });
      const quien = (id: string) =>
        d.compania.find((u) => u.aflicciones.some((x) => x.id === id))?.key;
      expect(quien("deslumbrada")).toBeDefined();
      expect(quien("fiebre")).toBeDefined();
      if (quien("deslumbrada") !== quien("fiebre")) distintas++;
    }
    expect(distintas).toBeGreaterThan(0);
    evidence("TC-1428", "dos-aflicciones-al-empezar.json", { semillas: 30, distintas });
  });

  it("TC-1428 [alternativo] el orden en que se despliegan las unidades no cambia a quién le toca afliccionAlEmpezar", () => {
    const c = cfgAfl([{ kind: "afliccionAlEmpezar", afliccion: "deslumbrada" }]);
    const ordenes = [
      ["u1", "u2", "u3"],
      ["u3", "u1", "u2"],
      ["u2", "u3", "u1"],
    ];
    const filas: { seed: number; por: (string | undefined)[] }[] = [];
    for (let seed = 1; seed <= 20; seed++) {
      const r = withRelics(newRun(c, seed, "guardia"), ["r"]);
      const a = legalActions(c, r).find((x) => x.type === "elegirParada");
      if (!a) throw new Error("sin parada");
      const llegada = act(c, r, a);
      const por = ordenes.map(
        (unidades) =>
          act(c, llegada, { type: "desplegar", unidades }).compania.find(
            (u) => u.aflicciones.length > 0,
          )?.key,
      );
      expect(new Set(por).size, `semilla ${seed}`).toBe(1);
      filas.push({ seed, por });
    }
    evidence("TC-1428", "orden-de-despliegue.json", filas);
  });
});

describe("TC-1429 sinCicatrices", () => {
  it("TC-1429 con sinCicatrices, addScar no añade cicatriz y la caída se aplica igual", () => {
    const c = relic([{ kind: "sinCicatrices" }]);
    const clasico = newRun(c, 3, "guardia", { muertePermanente: false });
    const con = withRelics(clasico, ["r"]);
    const ev: never[] = [];
    expect(addScar(c, con, "u1", "x", ev).compania[0]?.cicatrices).toEqual([]);
    expect(addScar(c, clasico, "u1", "x", ev).compania[0]?.cicatrices).toHaveLength(1);
    // Caída malherida en batalla: sin cicatriz, pero vuelve con pvRetorno y cuenta la caída.
    const malherida = (r: RunState): RunState => {
      const x = clone(r);
      x.compania[0].pv = Math.max(
        1,
        Math.floor(unitMaxPv(c, r, "u1") * c.config.caidas.umbralMalherida) - 1,
      );
      return x;
    };
    const lucha = (r: RunState) => {
      const b = toBattle(c, malherida(r));
      return resolve(c, b, fakeOutcome(c, b, { winner: "A", time: 40, dead: ["u1"] }));
    };
    const tras = lucha(con).compania.find((u) => u.key === "u1");
    const trasSin = lucha(clasico).compania.find((u) => u.key === "u1");
    expect(trasSin?.cicatrices).toHaveLength(1);
    expect(tras?.cicatrices).toEqual([]);
    expect(tras?.historial.caidas).toBe(1);
    expect(tras?.pv).toBe(trasSin?.pv);
    expect(tras?.attrs).toEqual(clasico.compania[0]?.attrs);
    evidence("TC-1429", "sin-cicatrices.json", {
      conReliquia: { cicatrices: tras?.cicatrices, caidas: tras?.historial.caidas, pv: tras?.pv },
      sinReliquia: { cicatrices: trasSin?.cicatrices, caidas: trasSin?.historial.caidas },
    });
  });

  it("TC-1429 [error] con muerte permanente, la unidad que cae muere igual: sin cicatriz y en muertas", () => {
    const c = relic([{ kind: "sinCicatrices" }]);
    const run = withRelics(newRun(c, 3, "guardia", { muertePermanente: true }), ["r"]);
    const b = toBattle(c, run);
    const fin = resolve(c, b, fakeOutcome(c, b, { winner: "A", time: 40, dead: ["u1"] }));
    expect(fin.compania.some((u) => u.key === "u1")).toBe(false);
    const muerta = fin.muertas.find((u) => u.key === "u1");
    expect(muerta).toBeDefined();
    expect(muerta?.pv).toBe(0);
    expect(muerta?.cicatrices).toEqual([]);
    evidence("TC-1429", "muerte-permanente.json", {
      compania: fin.compania.map((u) => u.key),
      muertas: fin.muertas.map((u) => ({ key: u.key, pv: u.pv, cicatrices: u.cicatrices })),
    });
  });

  // Revisión final de PLAN-015a (DEC-149): previsión, cicatrices llenas, cicatrices no negativas y modo clásico.
  const malheridaU1 = (c: SendaCtx, r: RunState, cicatrices = 0): RunState => {
    const x = clone(r);
    x.compania[0].pv = Math.max(
      1,
      Math.floor(unitMaxPv(c, r, "u1") * c.config.caidas.umbralMalherida) - 1,
    );
    x.compania[0].cicatrices = Array.from({ length: cicatrices }, () => ({
      id: "cojera",
      attr: null,
    }));
    return x as RunState;
  };
  const enDespliegue = (c: SendaCtx, r: RunState): RunState => {
    const a = legalActions(c, r).find((x) => x.type === "elegirParada");
    if (!a) throw new Error("sin parada");
    return act(c, r, a);
  };

  it("TC-1429 con sinCicatrices, la previsión no anuncia cicatriz ni muerte a la malherida", () => {
    const c = relic([{ kind: "sinCicatrices" }]);
    const max = c.config.caidas.maxCicatrices;
    const clasico = newRun(c, 3, "guardia", { muertePermanente: false });
    const sinR = enDespliegue(c, malheridaU1(c, clasico));
    const conR = enDespliegue(c, malheridaU1(c, withRelics(clasico, ["r"])));
    const llenaSin = enDespliegue(c, malheridaU1(c, clasico, max));
    const llenaCon = enDespliegue(c, malheridaU1(c, withRelics(clasico, ["r"]), max));
    expect(sinR.fase).toBe("despliegue");
    expect(fallRisks(c, sinR).u1).toBe("cicatriz");
    expect(fallRisks(c, llenaSin).u1).toBe("muerte");
    expect(fallRisks(c, conR)).toEqual({});
    expect(fallRisks(c, llenaCon)).toEqual({});
    evidence("TC-1429", "prevision-sin-riesgo.json", {
      sinReliquia: fallRisks(c, sinR),
      sinReliquiaLlena: fallRisks(c, llenaSin),
      conReliquia: fallRisks(c, conR),
      conReliquiaLlena: fallRisks(c, llenaCon),
    });
  });

  it("TC-1429 [alternativo] con sinCicatrices y las cicatrices llenas, la malherida que cae no muere ni suma cicatriz", () => {
    const c = relic([{ kind: "sinCicatrices" }]);
    const max = c.config.caidas.maxCicatrices;
    const clasico = newRun(c, 3, "guardia", { muertePermanente: false });
    const lucha = (r: RunState) => {
      const b = toBattle(c, malheridaU1(c, r, max));
      return resolve(c, b, fakeOutcome(c, b, { winner: "A", time: 40, dead: ["u1"] }));
    };
    const sin = lucha(clasico);
    const con = lucha(withRelics(clasico, ["r"]));
    expect(sin.compania.some((u) => u.key === "u1")).toBe(false);
    expect(sin.muertas.some((u) => u.key === "u1")).toBe(true);
    const u1 = con.compania.find((u) => u.key === "u1");
    expect(u1).toBeDefined();
    expect(con.muertas.some((u) => u.key === "u1")).toBe(false);
    expect(u1?.cicatrices).toHaveLength(max);
    expect(u1?.historial.caidas).toBe(1);
    expect(con.cronica.some((e) => e.tipo === "unidadMuerta")).toBe(false);
    evidence("TC-1429", "llenas-no-muere.json", {
      maxCicatrices: max,
      sinReliquia: { enCompania: false, muertas: sin.muertas.map((u) => u.key) },
      conReliquia: { enCompania: true, cicatrices: u1?.cicatrices.length, pv: u1?.pv },
    });
  });

  it("TC-1429 [alternativo] sinCicatrices solo bloquea las cicatrices negativas: una de delta positivo se aplica", () => {
    const c = withConfig(relic([{ kind: "sinCicatrices" }]), (x) => {
      x.caidas.cicatrices = [{ id: "temple", name: "Temple", attr: "ATQ", delta: 1 }];
    });
    const negativa = withConfig(relic([{ kind: "sinCicatrices" }]), (x) => {
      x.caidas.cicatrices = [{ id: "brazo_roto", name: "Brazo roto", attr: "ATQ", delta: -1 }];
    });
    const clasico = newRun(c, 3, "guardia", { muertePermanente: false });
    const con = withRelics(clasico, ["r"]);
    const ev: never[] = [];
    const tras = addScar(c, con, "u1", "x", ev).compania[0];
    expect(tras?.cicatrices).toEqual([{ id: "temple", attr: "ATQ" }]);
    expect(tras?.attrs.ATQ).toBe((clasico.compania[0]?.attrs.ATQ ?? 0) + 1);
    const trasNeg = addScar(negativa, con, "u1", "x", ev).compania[0];
    expect(trasNeg?.cicatrices).toEqual([]);
    expect(trasNeg?.attrs).toEqual(clasico.compania[0]?.attrs);
    evidence("TC-1429", "cicatriz-positiva.json", {
      positiva: {
        cicatrices: tras?.cicatrices,
        ATQ: [clasico.compania[0]?.attrs.ATQ, tras?.attrs.ATQ],
      },
      negativa: { cicatrices: trasNeg?.cicatrices },
    });
  });

  it("TC-1429 el Sudario de Santa Irsa solo sale en el modo clásico (soloModo «clasico»)", () => {
    const sudario = real.config.reliquias.lista.find((r) => r.id === "sudario_de_santa_irsa");
    expect(sudario?.soloModo).toBe("clasico");
    expect(sudario?.description).toMatch(/cicatrices negativas/);
    evidence("TC-1429", "sudario-solo-clasico.json", { soloModo: sudario?.soloModo });
  });
});

// ── Tarea 11 de PLAN-015a (DEC-141, ESP-015 §9): las 19 piezas nuevas con sus datos reales ───────────────────

describe("TC-1430 cada pieza nueva aplica su efecto", () => {
  // `base` lleva la lista real de reliquias de senda.json (lineal solo cambia actos y generador).
  const registro: Record<string, unknown> = {};
  const def = (id: string) => {
    const d = cfg.reliquias.lista.find((r) => r.id === id);
    if (!d) throw new Error(`falta la pieza ${id}`);
    return d;
  };
  type Attr = keyof ReturnType<typeof unitAttrs>;
  /** Diferencia de un atributo por unidad al llevar la pieza, con la luz dada. */
  const deltas = (id: string, run: RunState, attr: Attr, luz?: "dia" | "noche") =>
    Object.fromEntries(
      run.compania.map((u) => [
        u.key,
        unitAttrs(base, withRelics(run, [id]), u.key, luz)[attr] -
          unitAttrs(base, run, u.key, luz)[attr],
      ]),
    );
  /** Run con los atributos altos, para que un −1 no choque con el suelo de 1. */
  const fuerte = (r0: RunState = run0): RunState => {
    const r = clone(r0);
    for (const u of r.compania) for (const k of Object.keys(u.attrs)) u.attrs[k] += 5;
    return r as RunState;
  };
  const ganar = (run: RunState, pv?: Record<string, number>) => {
    const b = toBattle(base, run);
    return resolve(base, b, fakeOutcome(base, b, { winner: "A", time: 50, ...(pv ? { pv } : {}) }));
  };
  const provisionesExtra = (id: string) => {
    const sin = toBattle(base, newRun(base, 6));
    const con = withRelics(sin, [id]);
    const a = resolve(base, sin, fakeOutcome(base, sin, { winner: "A", time: 50 }));
    const b = resolve(base, con, fakeOutcome(base, con, { winner: "A", time: 50 }));
    return b.provisiones - a.provisiones;
  };
  /** PV que recupera cada unidad tras ganar con la pieza, partiendo de 1 PV, frente a sin ella. */
  const curaExtra = (id: string) => {
    const pv = { u1: 1, u2: 1, u3: 1 };
    const sin = ganar(newRun(base, 6), pv);
    const con = ganar(withRelics(newRun(base, 6), [id]), pv);
    return con.compania.map((u) => ({
      key: u.key,
      extra: u.pv - (sin.compania.find((x) => x.key === u.key)?.pv ?? 0),
      max: unitMaxPv(base, con, u.key),
    }));
  };
  const precio = (id: string | null) =>
    recruitPrice(base, id ? withRelics(run0, [id]) : run0, "unit.soldier", 1);
  const precioEsperado = (f: number) =>
    Math.ceil((unitCost(base.catalog, "unit.soldier", 1) ?? 0) * cfg.mercado.multPrecio * f - 1e-9);

  it("TC-1430 Hebilla de latón: +1 de defensa solo a las unidades de rango 1", () => {
    const r = clone(run0);
    r.compania[0].rank = 2;
    const d = deltas("hebilla_de_laton", r as RunState, "DEF");
    expect(d).toEqual({ u1: 0, u2: 1, u3: 1 });
    registro.hebilla_de_laton = d;
  });

  it("TC-1430 Silbato de trampero: +1 de iniciativa solo a arqueros y asesinos", () => {
    const r = clone(run0);
    r.compania[0].unitId = "unit.archer";
    r.compania[1].unitId = "unit.assassin";
    const d = deltas("silbato_de_trampero", r as RunState, "INI");
    expect(d).toEqual({ u1: 1, u2: 1, u3: 0 });
    registro.silbato_de_trampero = d;
  });

  it("TC-1430 Saquito de sal de Irsa: +1 de resistencia a todas de noche y nada de día", () => {
    expect(deltas("saquito_de_sal", run0, "RES", "noche")).toEqual({ u1: 1, u2: 1, u3: 1 });
    expect(deltas("saquito_de_sal", run0, "RES", "dia")).toEqual({ u1: 0, u2: 0, u3: 0 });
    registro.saquito_de_sal = "RES +1 de noche";
  });

  it("TC-1430 Odre remendado: tras ganar, cada unidad recupera un 5 % de sus PV", () => {
    const c = curaExtra("odre_remendado");
    for (const u of c) expect(u.extra, u.key).toBe(Math.round(0.05 * u.max));
    registro.odre_remendado = c;
  });

  it("TC-1430 Zurrón de buhonero: +2 provisiones por batalla ganada", () => {
    expect(provisionesExtra("zurron_de_buhonero")).toBe(2);
    registro.zurron_de_buhonero = 2;
  });

  it("TC-1430 Yesca seca: los descansos curan un 25 % más", () => {
    const sin = restOptions(base, run0);
    const con = restOptions(base, withRelics(run0, ["yesca_seca"]));
    expect(con.some((o) => o.cura > 0)).toBe(true);
    con.forEach((o, i) => expect(o.cura).toBeCloseTo((sin[i]?.cura ?? 0) * 1.25));
    registro.yesca_seca = con.map((o) => o.cura);
  });

  it("TC-1430 Sello de cera del barón: el mercado cobra un 10 % menos", () => {
    expect(precio(null)).toBe(precioEsperado(1));
    expect(precio("sello_del_baron")).toBe(precioEsperado(0.9));
    registro.sello_del_baron = { sin: precio(null), con: precio("sello_del_baron") };
  });

  it("TC-1430 Moneda falsa (maldición): −1 provisión por batalla ganada", () => {
    expect(def("moneda_falsa").clase).toBe("maldicion");
    expect(provisionesExtra("moneda_falsa")).toBe(-1);
    registro.moneda_falsa = -1;
  });

  it("TC-1430 Frío en los huesos (maldición): −1 de resistencia a todas de noche y nada de día", () => {
    const r = fuerte();
    expect(deltas("frio_en_los_huesos", r, "RES", "noche")).toEqual({ u1: -1, u2: -1, u3: -1 });
    expect(deltas("frio_en_los_huesos", r, "RES", "dia")).toEqual({ u1: 0, u2: 0, u3: 0 });
    registro.frio_en_los_huesos = "RES −1 de noche";
  });

  it("TC-1430 Diente de huargo (pacto): +1 de ataque y −1 de defensa a todas", () => {
    expect(def("diente_de_huargo").clase).toBe("pacto");
    const r = fuerte();
    expect(deltas("diente_de_huargo", r, "ATQ")).toEqual({ u1: 1, u2: 1, u3: 1 });
    expect(deltas("diente_de_huargo", r, "DEF")).toEqual({ u1: -1, u2: -1, u3: -1 });
    registro.diente_de_huargo = "ATQ +1, DEF −1";
  });

  it("TC-1430 Vasija sellada (pacto): +1 de AM a todas y Deslumbrada a una unidad al empezar de noche", () => {
    expect(deltas("vasija_sellada", run0, "AM")).toEqual({ u1: 1, u2: 1, u3: 1 });
    const llegar = (luz: "dia" | "noche") => {
      const r = clone(withRelics(newRun(base, 5, "guardia"), ["vasija_sellada"]));
      const a = legalActions(base, r as RunState).find((x) => x.type === "elegirParada");
      if (!a) throw new Error("sin parada");
      const d = clone(act(base, r as RunState, a));
      d.pendiente.luz = luz;
      return act(base, d as RunState, { type: "desplegar", unidades: ["u1", "u2", "u3"] });
    };
    const afligidas = (r: RunState) =>
      r.compania.flatMap((u) => u.aflicciones.map((x) => `${u.key}:${x.id}`));
    const noche = afligidas(llegar("noche"));
    expect(noche).toHaveLength(1);
    expect(noche[0]).toMatch(/:deslumbrada$/);
    expect(afligidas(llegar("dia"))).toEqual([]);
    registro.vasija_sellada = { noche };
  });

  it("TC-1430 Yelmo del vigía: +1 de defensa a todas", () => {
    expect(deltas("yelmo_del_vigia", run0, "DEF")).toEqual({ u1: 1, u2: 1, u3: 1 });
    registro.yelmo_del_vigia = "DEF +1";
  });

  it("TC-1430 Hoja de Torrenegra: +1 de ataque solo a las unidades de rango 2 o más", () => {
    const r = clone(run0);
    r.compania[0].rank = 2;
    r.compania[2].rank = 3;
    const d = deltas("hoja_de_torrenegra", r as RunState, "ATQ");
    expect(d).toEqual({ u1: 1, u2: 0, u3: 1 });
    registro.hoja_de_torrenegra = d;
  });

  it("TC-1430 Lámpara de Santa Irsa: ni diurnas de noche ni nocturnas de día pierden su atributo de luz", () => {
    const r = clone(fuerte());
    r.compania[1].unitId = "unit.assassin"; // nocturna (ATQ); u1 es un soldado diurno (ATQ)
    const run = r as RunState;
    const con = withRelics(run, ["lampara_de_santa_irsa"]);
    const atq = (x: RunState, k: string, luz?: "dia" | "noche") => unitAttrs(base, x, k, luz).ATQ;
    expect(atq(run, "u1", "noche")).toBeLessThan(atq(run, "u1"));
    expect(atq(run, "u2", "dia")).toBeLessThan(atq(run, "u2"));
    expect(atq(con, "u1", "noche")).toBe(atq(con, "u1"));
    expect(atq(con, "u2", "dia")).toBe(atq(con, "u2"));
    // La ventaja propia se conserva.
    expect(atq(con, "u1", "dia")).toBe(atq(run, "u1", "dia"));
    registro.lampara_de_santa_irsa = {
      u1Noche: atq(con, "u1", "noche"),
      u2Dia: atq(con, "u2", "dia"),
    };
  });

  it("TC-1430 Relicario de sal: tras ganar, un 10 % de PV y una aflicción menos", () => {
    const c = curaExtra("relicario_de_sal");
    for (const u of c) expect(u.extra, u.key).toBe(Math.round(0.1 * u.max));
    const r = clone(newRun(base, 6));
    r.compania[0].aflicciones = [{ id: "deslumbrada", restantes: 3 }];
    const sin = ganar(r as RunState);
    const con = ganar(withRelics(r as RunState, ["relicario_de_sal"]));
    expect(sin.compania[0]?.aflicciones).toHaveLength(1);
    expect(con.compania[0]?.aflicciones).toEqual([]);
    registro.relicario_de_sal = { cura: c, aflicciones: con.compania[0]?.aflicciones.length };
  });

  it("TC-1430 Arca de la capataz: +6 provisiones por batalla y el mercado cobra un 15 % menos", () => {
    expect(provisionesExtra("arca_de_la_capataz")).toBe(6);
    expect(precio("arca_de_la_capataz")).toBe(precioEsperado(0.85));
    registro.arca_de_la_capataz = { provisiones: 6, precio: precio("arca_de_la_capataz") };
  });

  it("TC-1430 Metal especial: pieza de encargo sin efectos que no entra en ningún sorteo", () => {
    const d = def("metal_especial");
    expect(d.encargo).toBe(true);
    expect(d.efectos).toEqual([]);
    for (const clase of ["reliquia", "pacto", "maldicion"] as const)
      expect(relicPool(base, run0, { clase, tiers: ["C", "B", "A", "S"] })).not.toContain(
        "metal_especial",
      );
    expect(deltas("metal_especial", run0, "ATQ")).toEqual({ u1: 0, u2: 0, u3: 0 });
    expect(provisionesExtra("metal_especial")).toBe(0);
    registro.metal_especial = "sin efectos, fuera de los sorteos";
  });

  it("TC-1430 Corona del vigía: +1 plaza en todas las batallas y +1 de iniciativa a todas", () => {
    const con = withRelics(run0, ["corona_del_vigia"]);
    for (const tipo of ["batalla", "elite", "jefe"] as const)
      expect(deploySlots(base, con, tipo), tipo).toBe(deploySlots(base, run0, tipo) + 1);
    expect(deltas("corona_del_vigia", run0, "INI")).toEqual({ u1: 1, u2: 1, u3: 1 });
    registro.corona_del_vigia = {
      plazas: [deploySlots(base, run0, "batalla"), deploySlots(base, con, "batalla")],
    };
  });

  it("TC-1430 Sudario de Santa Irsa: las unidades no reciben cicatrices negativas", () => {
    const clasico = newRun(base, 3, "guardia", { muertePermanente: false });
    const ev: never[] = [];
    expect(addScar(base, clasico, "u1", "x", ev).compania[0]?.cicatrices).toHaveLength(1);
    const con = withRelics(clasico, ["sudario_de_santa_irsa"]);
    expect(addScar(base, con, "u1", "x", ev).compania[0]?.cicatrices).toEqual([]);
    registro.sudario_de_santa_irsa = "sin cicatrices";
    evidence("TC-1430", "efectos-por-pieza.json", registro);
  });
});

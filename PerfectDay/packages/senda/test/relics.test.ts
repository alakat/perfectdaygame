/**
 * TC-490 (HU-044, feliz) y TC-491 (HU-044, feliz): las reliquias (un `it` por cada kind de EfectoReliquia de v1 y
 * de FiltroUnidad; los de v2 —utPorTramo, tramosBatalla, plazas, provisionesBatallaFactor, ultimoAliento— los prueban
 * sus casos de ESP-012 §7.1) y los pactos. Configuraciones de prueba con reliquias a medida.
 */
import { describe, expect, it } from "vitest";
import {
  legalActions,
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
});

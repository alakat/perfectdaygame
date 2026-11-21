/**
 * TC-488 (HU-044, feliz) y TC-489 (HU-044, error): encrucijadas y vocabulario de efectos; opciones no disponibles,
 * «seguir» y sorteos visibles y ocultos. Configuraciones de prueba con un solo encuentro.
 */
import { describe, expect, it } from "vitest";
import {
  applyAction,
  legalActions,
  unitMaxPv,
  type Efecto,
  type OpcionPendiente,
  type RunState,
  type SendaCtx,
} from "../src";
import { act, lineal, newRun, withConfig } from "./helpers";
import { clone, evidence, sendaCtx } from "./support";

const base = lineal(sendaCtx());
const cfg = base.config;
const afl = cfg.aflicciones.lista.find((a) => a.id !== cfg.reloj.vigilia.afliccion)?.id ?? "";
const firstOf = (clase: string) => cfg.reliquias.lista.find((r) => r.clase === clase)?.id ?? "";

/** Contexto con un único encuentro de dos opciones: «o» con los efectos dados y «nada». */
function withEncounter(efectos: readonly Efecto[], coste?: number): SendaCtx {
  return withConfig(base, (c) => {
    c.encuentros = [
      {
        id: "prueba",
        name: "Prueba",
        texto: "Encuentro de prueba",
        opciones: [
          {
            id: "o",
            texto: "Opción",
            efectos,
            ...(coste === undefined ? {} : { coste: { provisiones: coste } }),
          },
          { id: "nada", texto: "Nada", efectos: [] },
        ],
      },
    ];
  });
}

/** Senda en la encrucijada a1e2p0, con cambios previos al estado. */
function at(c: SendaCtx, f: (r: ReturnType<typeof clone>) => void = () => {}): RunState {
  const r = clone(newRun(c, 9, "guardia"));
  r.visitadas = ["a1e1p0"];
  r.paradas.a1e2p0.tipo = "encrucijada";
  r.provisiones = 100;
  f(r);
  return act(c, r as RunState, { type: "elegirParada", paradaId: "a1e2p0" });
}
const opcion = (r: RunState, id: string): OpcionPendiente | undefined =>
  r.pendiente?.fase === "encrucijada" ? r.pendiente.opciones.find((o) => o.id === id) : undefined;
const choose = (c: SendaCtx, r: RunState, unidad?: string) =>
  act(
    c,
    r,
    unidad === undefined
      ? { type: "elegirOpcion", opcionId: "o" }
      : { type: "elegirOpcion", opcionId: "o", unidad },
  );
const log: Record<string, unknown> = {};

describe("TC-488 encuentros y efectos", () => {
  it("TC-488 cada encuentro del senda.json real se resuelve por todas sus opciones disponibles", () => {
    const real = cfg.encuentros;
    expect(real.length).toBeGreaterThan(0);
    expect(new Set(real.map((d) => d.id)).size).toBe(real.length);
    const out: Record<string, string[]> = {};
    for (const def of real) {
      const c = withConfig(base, (x) => (x.encuentros = [def]));
      const run = at(c, (r) => {
        r.provisiones = 999;
        r.compania[0].aflicciones = [{ id: afl, restantes: 2 }];
        r.compania[0].cicatrices = [{ id: cfg.caidas.cicatrices[0]?.id, attr: null }];
        r.reliquias = [firstOf("maldicion")];
      });
      const legales = legalActions(c, run).filter((a) => a.type === "elegirOpcion");
      expect(legales.length).toBeGreaterThan(0);
      for (const a of legales) {
        const res = applyAction(c, run, a);
        expect(res.ok).toBe(true);
      }
      out[def.id] = legales.map((a) => (a.type === "elegirOpcion" ? a.opcionId : ""));
    }
    evidence("TC-488", "encuentros-reales.json", out);
  });

  it("TC-488 provisiones, reloj y coste", () => {
    const c = withEncounter(
      [
        { kind: "provisiones", cantidad: 7 },
        { kind: "reloj", tramos: 2 },
      ],
      3,
    );
    const run = at(c);
    expect(opcion(run, "o")?.coste).toEqual({ provisiones: 3, tramos: 2 });
    const next = choose(c, run);
    expect(next.provisiones - run.provisiones).toBe(7 - 3);
    expect(next.reloj - run.reloj).toBe(2);
  });

  it("TC-488 curar y herir a todas, a la elegida y al azar; herir nunca deja menos de 1 PV", () => {
    for (const a of ["todas", "elegida", "azar"] as const) {
      const c = withEncounter([{ kind: "herir", fraccion: 1, a }]);
      const run = at(c);
      const next = choose(c, run, a === "elegida" ? "u2" : undefined);
      const heridas = next.compania.filter((u) => u.pv === 1).map((u) => u.key);
      const todas = next.compania.map((u) => u.key);
      expect(heridas).toEqual(a === "todas" ? todas : a === "elegida" ? ["u2"] : heridas);
      expect(heridas).toHaveLength(a === "todas" ? todas.length : 1);
      const cc = withEncounter([{ kind: "curar", fraccion: 1, a }]);
      const cur = choose(
        cc,
        at(cc, (r) => r.compania.forEach((u: { pv: number }) => (u.pv = 1))),
        a === "elegida" ? "u2" : undefined,
      );
      const curadas = cur.compania.filter((u) => u.pv === unitMaxPv(cc, cur, u.key)).length;
      expect(curadas).toBe(a === "todas" ? cur.compania.length : 1);
    }
  });

  it("TC-488 experiencia a todas y a la elegida; todas las elegidas de una opción son la misma unidad", () => {
    const c = withEncounter([
      { kind: "experiencia", cantidad: 2, a: "elegida" },
      { kind: "herir", fraccion: 0.2, a: "elegida" },
    ]);
    const run = at(c);
    expect(opcion(run, "o")?.pideUnidad).toBe(true);
    const next = choose(c, run, "u3");
    expect(next.compania.find((u) => u.key === "u3")?.experiencia).toBe(2);
    const herida = next.compania.filter((u) => u.pv < unitMaxPv(c, next, u.key)).map((u) => u.key);
    expect(herida).toEqual(["u3"]);
    const t = withEncounter([{ kind: "experiencia", cantidad: 1, a: "todas" }]);
    expect(choose(t, at(t)).compania.every((u) => u.experiencia === 1)).toBe(true);
  });

  it("TC-488 cicatriz: poner al azar y quitar la más antigua de la elegida devolviendo su punto", () => {
    const c = withEncounter([{ kind: "cicatriz", accion: "poner", a: "azar" }]);
    const next = choose(c, at(c));
    expect(next.compania.reduce((s, u) => s + u.cicatrices.length, 0)).toBe(1);
    const sc = cfg.caidas.cicatrices[0];
    if (!sc) throw new Error("sin cicatrices");
    const q = withEncounter([{ kind: "cicatriz", accion: "quitar", a: "elegida" }]);
    const run = at(q, (r) => {
      r.compania[1].cicatrices = [{ id: sc.id, attr: sc.attr }];
      r.compania[1].attrs[sc.attr] += sc.delta;
    });
    const sin = choose(q, run, "u2");
    expect(sin.compania[1]?.cicatrices).toHaveLength(0);
    expect(sin.compania[1]?.attrs[sc.attr]).toBe((run.compania[1]?.attrs[sc.attr] ?? 0) - sc.delta);
  });

  it("TC-488 aflicción: poner una concreta o al azar; quitar la más antigua", () => {
    const c = withEncounter([{ kind: "afliccion", accion: "poner", id: afl, a: "todas" }]);
    expect(choose(c, at(c)).compania.every((u) => u.aflicciones[0]?.id === afl)).toBe(true);
    const z = withEncounter([{ kind: "afliccion", accion: "poner", id: "azar", a: "elegida" }]);
    const zz = choose(z, at(z), "u1");
    expect(zz.compania[0]?.aflicciones).toHaveLength(1);
    expect(zz.compania[0]?.aflicciones[0]?.id).not.toBe(cfg.reloj.vigilia.afliccion);
    const q = withEncounter([{ kind: "afliccion", accion: "quitar", a: "azar" }]);
    const qq = choose(
      q,
      at(q, (r) => (r.compania[2].aflicciones = [{ id: afl, restantes: 2 }])),
    );
    expect(qq.compania[2]?.aflicciones).toHaveLength(0);
  });

  it("TC-488 reliquia, pacto y maldición: concretos y «azar»; quitar maldición", () => {
    for (const [kind, clase] of [
      ["reliquia", "reliquia"],
      ["pacto", "pacto"],
    ] as const) {
      const c = withEncounter([{ kind, id: firstOf(clase) }]);
      expect(choose(c, at(c)).reliquias).toEqual([firstOf(clase)]);
      const z = withEncounter([{ kind, id: "azar" }]);
      const zr = choose(z, at(z)).reliquias;
      expect(zr).toHaveLength(1);
      expect(cfg.reliquias.lista.find((r) => r.id === zr[0])?.clase).toBe(clase);
    }
    const m = withEncounter([{ kind: "maldicion", accion: "poner", id: "azar" }]);
    const mr = choose(m, at(m)).reliquias;
    expect(cfg.reliquias.lista.find((r) => r.id === mr[0])?.clase).toBe("maldicion");
    const q = withEncounter([{ kind: "maldicion", accion: "quitar" }]);
    expect(
      choose(
        q,
        at(q, (r) => (r.reliquias = [firstOf("maldicion")])),
      ).reliquias,
    ).toEqual([]);
  });

  it("TC-488 reclutar con cicatrices; modificadorSiguiente y marchaSiguiente se gastan en lo siguiente", () => {
    const c = withEncounter([
      { kind: "reclutar", unidad: { unitId: "azar", rank: 2 }, cicatrices: 1 },
    ]);
    const antes0 = at(c);
    const next = choose(c, antes0);
    const nueva = next.compania.at(-1);
    expect(next.compania).toHaveLength(antes0.compania.length + 1);
    expect(nueva?.rank).toBe(2);
    expect(nueva?.cicatrices).toHaveLength(1);
    expect(nueva?.pv).toBe(unitMaxPv(c, next, nueva?.key ?? ""));
    const mod = cfg.modificadores[0]?.id ?? "";
    const x = withEncounter([
      { kind: "modificadorSiguiente", id: mod },
      { kind: "marchaSiguiente", factor: 0.5 },
    ]);
    let run = choose(x, at(x));
    expect(run.modificadorSiguiente).toBe(mod);
    expect(run.marchaSiguiente).toBe(0.5);
    const base3 = run.paradas.a1e2p0?.siguientes[0]?.tramos ?? 0;
    const antes = run.reloj;
    run = act(x, run, { type: "elegirParada", paradaId: "a1e3p0" });
    // Sin reliquias de marcha: max(marchaMin, ceil(base × marchaSiguiente)).
    expect(run.reloj - antes).toBe(Math.max(cfg.reloj.marchaMin, Math.ceil(base3 * 0.5)));
    expect(run.marchaSiguiente).toBe(1);
    expect(run.pendiente?.fase === "despliegue" && run.pendiente.modificador).toBe(mod);
    expect(run.modificadorSiguiente).toBeNull();
    log.marcha = { base3, reloj: run.reloj - antes };
  });

  it("TC-488 azar con prob 0 y 1: la probabilidad se ve en Pendiente y decide la rama", () => {
    for (const prob of [0, 1]) {
      const c = withEncounter([
        {
          kind: "azar",
          prob,
          si: [{ kind: "provisiones", cantidad: 11 }],
          no: [{ kind: "provisiones", cantidad: 2 }],
        },
      ]);
      const run = at(c);
      const e = opcion(run, "o")?.efectos[0];
      expect(e?.kind === "azar" && e.prob).toBe(prob);
      expect(choose(c, run).provisiones - run.provisiones).toBe(prob === 1 ? 11 : 2);
    }
    evidence("TC-488", "efectos.json", log);
  });
});

describe("TC-489 [alternativo] opciones no disponibles, seguir y sorteos visibles y ocultos", () => {
  it("TC-489 [alternativo] una opción de solo quitar sin nada que quitar no está disponible (OBJETIVO_INVALIDO)", () => {
    const c = withEncounter([
      { kind: "reloj", tramos: 1 },
      { kind: "maldicion", accion: "quitar" },
    ]);
    const run = at(c);
    expect(opcion(run, "o")).toMatchObject({ disponible: false, motivo: "OBJETIVO_INVALIDO" });
    expect(applyAction(c, run, { type: "elegirOpcion", opcionId: "o" })).toMatchObject({
      ok: false,
      code: "OBJETIVO_INVALIDO",
    });
    const e = withEncounter([{ kind: "afliccion", accion: "quitar", a: "elegida" }]);
    const conUna = at(e, (r) => (r.compania[0].aflicciones = [{ id: afl, restantes: 2 }]));
    expect(
      applyAction(e, conUna, { type: "elegirOpcion", opcionId: "o", unidad: "u2" }),
    ).toMatchObject({
      ok: false,
      code: "OBJETIVO_INVALIDO",
    });
    expect(applyAction(e, conUna, { type: "elegirOpcion", opcionId: "o" })).toMatchObject({
      ok: false,
      code: "FALTA_UNIDAD",
    });
  });

  it("TC-489 [alternativo] sin ninguna opción disponible aparece «seguir»", () => {
    const c = withConfig(base, (x) => {
      x.encuentros = [
        {
          id: "ermita",
          name: "Ermita",
          texto: "t",
          opciones: [
            { id: "rezar", texto: "r", efectos: [{ kind: "maldicion", accion: "quitar" }] },
            {
              id: "limosna",
              texto: "l",
              coste: { provisiones: 5 },
              efectos: [{ kind: "afliccion", accion: "quitar", a: "elegida" }],
            },
          ],
        },
      ];
    });
    const run = at(c, (r) => (r.provisiones = 0));
    const ops = run.pendiente?.fase === "encrucijada" ? run.pendiente.opciones : [];
    expect(ops.map((o) => o.id)).toEqual(["rezar", "limosna", "seguir"]);
    expect(legalActions(c, run).filter((a) => a.type === "elegirOpcion")).toEqual([
      { type: "elegirOpcion", opcionId: "seguir" },
    ]);
    expect(act(c, run, { type: "elegirOpcion", opcionId: "seguir" }).fase).toBe("mapa");
    evidence("TC-489", "seguir.json", ops);
  });

  it("TC-489 [alternativo] un «azar» directo aparece resuelto en Pendiente y uno dentro de azar no", () => {
    const c = withEncounter([
      { kind: "reliquia", id: "azar" },
      { kind: "azar", prob: 0.3, si: [{ kind: "maldicion", accion: "poner", id: "azar" }], no: [] },
    ]);
    const run = at(c);
    const [directo, dentro] = opcion(run, "o")?.efectos ?? [];
    expect(directo?.kind === "reliquia" && directo.id).not.toBe("azar");
    expect(
      cfg.reliquias.lista.some((r) => directo?.kind === "reliquia" && r.id === directo.id),
    ).toBe(true);
    expect(
      dentro?.kind === "azar" &&
        dentro.si[0]?.kind === "maldicion" &&
        dentro.si[0].accion === "poner" &&
        dentro.si[0].id,
    ).toBe("azar");
    // La reliquia que se ve es la que se recibe.
    expect(choose(c, run).reliquias[0]).toBe(directo?.kind === "reliquia" ? directo.id : "");
  });

  it("TC-489 [alternativo] «poner» que no cabe no hace nada; experiencia a una elegida con Desánimo, OBJETIVO_INVALIDO", () => {
    const max = cfg.aflicciones.maxPorUnidad;
    const otras = cfg.aflicciones.lista
      .map((a) => a.id)
      .filter((id) => id !== cfg.reloj.vigilia.afliccion);
    const c = withEncounter([
      { kind: "afliccion", accion: "poner", id: otras[max] ?? afl, a: "elegida" },
    ]);
    const llena = at(
      c,
      (r) => (r.compania[0].aflicciones = otras.slice(0, max).map((id) => ({ id, restantes: 2 }))),
    );
    expect(choose(c, llena, "u1").compania[0]?.aflicciones).toHaveLength(max);
    const sinExp = cfg.aflicciones.lista.find((a) => a.efecto.kind === "sinExperiencia")?.id;
    if (sinExp) {
      const g = withEncounter([{ kind: "experiencia", cantidad: 1, a: "elegida" }]);
      const run = at(g, (r) => (r.compania[0].aflicciones = [{ id: sinExp, restantes: 2 }]));
      expect(
        applyAction(g, run, { type: "elegirOpcion", opcionId: "o", unidad: "u1" }),
      ).toMatchObject({
        ok: false,
        code: "OBJETIVO_INVALIDO",
      });
    }
  });
});

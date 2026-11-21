/**
 * TC-492 y TC-493 (HU-048, feliz y error): aflicciones y sus límites. TC-494 y TC-495 (HU-048, feliz y error):
 * maldiciones y sus límites. Estados y configuraciones a medida; números desde ctx.config.
 */
import { describe, expect, it } from "vitest";
import {
  applyAction,
  legalActions,
  battleSetup,
  runScore,
  unitAttrs,
  type AfliccionDef,
  type Efecto,
  type Parada,
  type RunState,
  type SendaCtx,
} from "../src";
import {
  act,
  fakeOutcome,
  ganarParada,
  lineal,
  newRun,
  resolve,
  toBattle,
  withConfig,
} from "./helpers";
import { clone, evidence, sendaCtx } from "./support";

const base = lineal(sendaCtx());
const cfg = base.config;
const vig = cfg.reloj.vigilia.afliccion;

/** Contexto con aflicciones de prueba (más la de la vigilia). */
function afflictions(lista: readonly AfliccionDef[]): SendaCtx {
  return withConfig(base, (c) => {
    c.aflicciones.lista = [
      ...lista,
      ...c.aflicciones.lista.filter((a: AfliccionDef) => a.id === vig),
    ];
  });
}
const A = (id: string, efecto: AfliccionDef["efecto"], duracion = 2): AfliccionDef => ({
  id,
  name: id,
  description: "",
  duracion,
  efecto,
});
const withAffl = (run: RunState, key: string, ids: string[], restantes = 2): RunState => {
  const r = clone(run);
  r.compania.find((u: { key: string }) => u.key === key).aflicciones = ids.map((id) => ({
    id,
    restantes,
  }));
  return r as RunState;
};
/** Encrucijada a medida con una opción «o» de esos efectos, en a1e2p0. */
function encounter(
  c0: SendaCtx,
  efectos: readonly Efecto[],
  f: (r: ReturnType<typeof clone>) => void = () => {},
) {
  const c = withConfig(c0, (x) => {
    x.encuentros = [
      { id: "e", name: "E", texto: "t", opciones: [{ id: "o", texto: "o", efectos }] },
    ];
  });
  const r = clone(newRun(c, 4));
  r.visitadas = ["a1e1p0"];
  r.paradas.a1e2p0.tipo = "encrucijada";
  f(r);
  return { c, run: act(c, r as RunState, { type: "elegirParada", paradaId: "a1e2p0" }) };
}
const win = (
  c: SendaCtx,
  run: RunState,
  o: Parameters<typeof fakeOutcome>[2] = { winner: "A", time: 50 },
) => resolve(c, run, fakeOutcome(c, run, o));
const log: Record<string, unknown> = {};

describe("TC-492 aflicciones", () => {
  it("TC-492 el senda.json real trae aflicciones con ids únicos, duración positiva y la de la vigilia", () => {
    const lista = sendaCtx().config.aflicciones.lista;
    expect(lista.length).toBeGreaterThan(0);
    expect(new Set(lista.map((a) => a.id)).size).toBe(lista.length);
    expect(lista.every((a) => a.duracion > 0)).toBe(true);
    expect(lista.some((a) => a.id === vig)).toBe(true);
  });

  it("TC-492 atributo: entra en unitAttrs; con luz, solo en las batallas de esa luz", () => {
    const c = afflictions([
      A("torc", { kind: "atributo", attr: "MOV", delta: -1 }),
      A("miedo", { kind: "atributo", attr: "ATQ", delta: -2, luz: "noche" }),
    ]);
    const r0 = newRun(c, 4);
    const r1 = withAffl(r0, "u1", ["torc", "miedo"]);
    expect(unitAttrs(c, r1, "u1").MOV).toBe(Math.max(1, unitAttrs(c, r0, "u1").MOV - 1));
    expect(unitAttrs(c, r1, "u1", "noche").ATQ).toBe(
      Math.max(1, unitAttrs(c, r0, "u1", "noche").ATQ - 2),
    );
    expect(unitAttrs(c, r1, "u1", "dia").ATQ).toBe(unitAttrs(c, r0, "u1", "dia").ATQ);
  });

  it("TC-492 pvInicial (Fiebre): reduce los PV iniciales y la pérdida se conserva tras la batalla", () => {
    const c = afflictions([A("fiebre", { kind: "pvInicial", factor: 0.5 })]);
    const run = toBattle(c, withAffl(newRun(c, 4), "u1", ["fiebre"]));
    const setup = battleSetup(c, run);
    const id = Object.entries(setup.unidades).find(([, k]) => k === "u1")?.[0] ?? "";
    const pv = run.compania[0]?.pv ?? 0;
    expect(setup.pvIniciales[id]).toBe(Math.max(1, Math.round(pv * 0.5)));
    // Sin daño en la batalla, la unidad acaba con los PV con los que empezó.
    const after = win(c, run);
    expect(after.compania[0]?.pv).toBe(setup.pvIniciales[id]);
    log.fiebre = { antes: pv, inicial: setup.pvIniciales[id], despues: after.compania[0]?.pv };
  });

  it("TC-492 sinExperiencia (Desánimo): bloquea la experiencia de batalla y de botín", () => {
    const c = afflictions([A("desanimo", { kind: "sinExperiencia" })]);
    const run = toBattle(c, withAffl(newRun(c, 4), "u1", ["desanimo"]));
    const after = win(c, run);
    expect(after.compania[0]?.experiencia).toBe(0);
    expect(after.compania[1]?.experiencia).toBeGreaterThan(0);
    const botin = after.pendiente?.fase === "botin" ? after.pendiente.opciones : [];
    const exp = botin.find((o) => o.efectos.some((e) => e.kind === "experiencia"));
    if (exp) {
      expect(
        applyAction(c, after, { type: "elegirBotin", opcionId: exp.id, unidad: "u1" }),
      ).toMatchObject({
        ok: false,
        code: "OBJETIVO_INVALIDO",
      });
    }
  });

  it("TC-492 restantes baja en cada batalla ganada aunque la unidad no se despliegue; a 0 se quita", () => {
    const c = afflictions([A("torc", { kind: "atributo", attr: "MOV", delta: -1 }, 2)]);
    let run = toBattle(c, withAffl(newRun(c, 4), "u3", ["torc"]), ["u1", "u2"]);
    run = win(c, run);
    expect(run.compania[2]?.aflicciones).toEqual([{ id: "torc", restantes: 1 }]);
    run = act(c, run, {
      type: "elegirBotin",
      opcionId:
        (run.pendiente?.fase === "botin" &&
          run.pendiente.opciones.find((o) => !o.pideUnidad)?.id) ||
        "",
    });
    while (run.fase === "ascenso" && run.pendiente?.fase === "ascenso")
      run = act(c, run, {
        type: "asignarAscenso",
        unidad: run.pendiente.unidad,
        attr: run.pendiente.opciones[0] ?? "ATQ",
      });
    // Regla 6 del generador (N2-11): la etapa 2 del mapa lineal es un campamento; se sigue sin descansar.
    run = act(
      c,
      act(
        c,
        run,
        legalActions(c, run).find((a) => a.type === "elegirParada") ?? { type: "abandonar" },
      ),
      {
        type: "campamento",
        accion: "seguir",
      },
    );
    run = win(c, toBattle(c, run, ["u1", "u2"]));
    expect(run.compania[2]?.aflicciones).toEqual([]);
    expect(run.cronica.some((e) => e.tipo === "afliccionPasada" && e.causa === "tiempo")).toBe(
      true,
    );
    evidence("TC-492", "aflicciones.json", log);
  });
});

describe("TC-493 [alternativo] límites de las aflicciones", () => {
  it("TC-493 [alternativo] con maxPorUnidad una más no hace nada; una repetida, tampoco", () => {
    const max = cfg.aflicciones.maxPorUnidad;
    const ids = Array.from({ length: max + 1 }, (_, i) => `a${i}`);
    const c0 = afflictions(ids.map((id) => A(id, { kind: "atributo", attr: "MOV", delta: -1 })));
    const lleno = encounter(
      c0,
      [{ kind: "afliccion", accion: "poner", id: ids[max] ?? "", a: "todas" }],
      (r) => {
        r.compania[0].aflicciones = ids.slice(0, max).map((id) => ({ id, restantes: 2 }));
      },
    );
    const next = act(lleno.c, lleno.run, { type: "elegirOpcion", opcionId: "o" });
    expect(next.compania[0]?.aflicciones).toHaveLength(max);
    const rep = encounter(
      c0,
      [{ kind: "afliccion", accion: "poner", id: "a0", a: "todas" }],
      (r) => {
        r.compania[1].aflicciones = [{ id: "a0", restantes: 1 }];
      },
    );
    const n2 = act(rep.c, rep.run, { type: "elegirOpcion", opcionId: "o" });
    expect(n2.compania[1]?.aflicciones).toEqual([{ id: "a0", restantes: 1 }]);
  });

  it("TC-493 [alternativo] ninguna deja un atributo por debajo de 1", () => {
    const c = afflictions([
      A("x", { kind: "atributo", attr: "MOV", delta: -50 }),
      A("y", { kind: "atributo", attr: "ATQ", delta: -50, luz: "dia" }),
    ]);
    const run = withAffl(newRun(c, 4), "u1", ["x", "y"]);
    expect(unitAttrs(c, run, "u1").MOV).toBe(1);
    expect(unitAttrs(c, run, "u1", "dia").ATQ).toBe(1);
  });

  it("TC-493 [alternativo] la vigilia no gasta hueco y no duplica su aflicción", () => {
    const max = cfg.aflicciones.maxPorUnidad;
    const ids = Array.from({ length: max }, (_, i) => `a${i}`);
    const c = afflictions(ids.map((id) => A(id, { kind: "atributo", attr: "MOV", delta: -1 })));
    const r0 = clone(newRun(c, 4));
    r0.reloj = r0.ultimaAcampada + cfg.reloj.vigilia.tramos + 1;
    const lleno = withAffl(r0 as RunState, "u1", ids);
    const vdef = cfg.aflicciones.lista.find((a) => a.id === vig);
    if (vdef?.efecto.kind !== "atributo") throw new Error("vigilia sin atributo");
    const sinVigilia = clone(lleno);
    sinVigilia.reloj = sinVigilia.ultimaAcampada;
    // Con el hueco lleno, la vigilia aplica igualmente su efecto.
    expect(unitAttrs(c, lleno, "u1")[vdef.efecto.attr]).toBe(
      Math.max(1, unitAttrs(c, sinVigilia as RunState, "u1")[vdef.efecto.attr] + vdef.efecto.delta),
    );
    // Si la unidad ya tiene esa misma aflicción, no se suma dos veces.
    const conVig = withAffl(r0 as RunState, "u2", [vig]);
    const sinNada = clone(conVig);
    sinNada.reloj = sinNada.ultimaAcampada;
    expect(unitAttrs(c, conVig, "u2")[vdef.efecto.attr]).toBe(
      unitAttrs(c, sinNada as RunState, "u2")[vdef.efecto.attr],
    );
    evidence("TC-493", "limites-aflicciones.json", {
      maxPorUnidad: cfg.aflicciones.maxPorUnidad,
      vigilia: vig,
    });
  });
});

describe("TC-494 maldiciones", () => {
  const curses = cfg.reliquias.lista.filter((r) => r.clase === "maldicion").map((r) => r.id);

  it("TC-494 se reciben por un encuentro y se quitan con un efecto «quitar»", () => {
    const { c, run } = encounter(base, [
      { kind: "maldicion", accion: "poner", id: curses[0] ?? "" },
    ]);
    const con = act(c, run, { type: "elegirOpcion", opcionId: "o" });
    expect(con.reliquias).toEqual([curses[0]]);
    const q = encounter(
      base,
      [{ kind: "maldicion", accion: "quitar" }],
      (r) => (r.reliquias = [curses[0], curses[1]]),
    );
    const sin = act(q.c, q.run, { type: "elegirOpcion", opcionId: "o" });
    expect(sin.reliquias).toEqual([curses[1]]);
    expect(sin.cronica.some((e) => e.tipo === "reliquiaPerdida" && e.causa === "encuentro")).toBe(
      true,
    );
  });

  it("TC-494 vencer a un jefe quita recompensaJefe.quitaMaldiciones; runScore resta por cada maldición", () => {
    const r = clone(newRun(base, 4));
    // Mapa lineal: una parada por etapa; se visitan todas las del acto 1 anteriores a su jefe.
    const paradas = Object.values(r.paradas as Record<string, Parada>).filter((p) => p.acto === 1);
    const jefe = paradas.find((p) => p.tipo === "jefe");
    if (!jefe) throw new Error("acto 1 sin jefe");
    r.visitadas = paradas
      .filter((p) => p.etapa < jefe.etapa)
      .sort((a, b) => a.etapa - b.etapa)
      .map((p) => p.id);
    r.reliquias = curses.slice(0, 2);
    const run = toBattle(
      base,
      act(base, r as RunState, { type: "elegirParada", paradaId: jefe.id }),
    );
    const after = ganarParada(base, run);
    const n = cfg.recompensaJefe.quitaMaldiciones;
    expect(after.reliquias).toEqual(curses.slice(0, 2).slice(n));
    expect(
      after.cronica.filter((e) => e.tipo === "reliquiaPerdida" && e.causa === "jefe"),
    ).toHaveLength(Math.min(2, n));
    const linea = runScore(base, after).lineas.find((l) => l.concepto === "maldicion");
    expect(linea?.cantidad).toBe(after.reliquias.length);
    expect(linea?.puntos).toBe(after.reliquias.length * cfg.puntuacion.maldicion);
    evidence("TC-494", "jefe-quita-maldicion.json", {
      antes: r.reliquias,
      despues: after.reliquias,
      linea,
    });
  });
});

describe("TC-495 [alternativo] límites de las maldiciones", () => {
  const curses = cfg.reliquias.lista.filter((r) => r.clase === "maldicion").map((r) => r.id);

  it("TC-495 [alternativo] con maxMaldiciones, una más sustituye a la más antigua", () => {
    const max = cfg.reliquias.maxMaldiciones;
    const llenas = curses.slice(0, max);
    const nueva = curses[max] ?? "";
    const { c, run } = encounter(
      base,
      [{ kind: "maldicion", accion: "poner", id: nueva }],
      (r) => (r.reliquias = llenas),
    );
    const next = act(c, run, { type: "elegirOpcion", opcionId: "o" });
    expect(next.reliquias).toEqual([...llenas.slice(1), nueva]);
    const perdida = next.cronica.find((e) => e.tipo === "reliquiaPerdida");
    expect(perdida).toEqual({
      tipo: "reliquiaPerdida",
      reliquiaId: llenas[0],
      causa: "sustituida",
    });
  });

  it("TC-495 [alternativo] quitar sin tener ninguna: OBJETIVO_INVALIDO", () => {
    const { c, run } = encounter(base, [{ kind: "maldicion", accion: "quitar" }]);
    expect(applyAction(c, run, { type: "elegirOpcion", opcionId: "o" })).toMatchObject({
      ok: false,
      code: "OBJETIVO_INVALIDO",
    });
    evidence("TC-495", "limites-maldiciones.json", {
      maxMaldiciones: cfg.reliquias.maxMaldiciones,
    });
  });
});

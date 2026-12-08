/**
 * TC-965 (ola 1 de feedback, nivel unitario del núcleo): ampliaciones del contrato para la interfaz (DEC-079).
 * A-03 `azarResuelto`; A-04 `recompensaBatalla`; A-06 `Llegada.modificador`; P-04 `previewExperience`.
 */
import { describe, expect, it } from "vitest";
import {
  applyAction,
  arrivals,
  previewExperience,
  resolveBattle,
  type Efecto,
  type RunEvent,
  type RunState,
  type SendaCtx,
} from "../src";
import { act, fakeOutcome, lineal, newRun, toBattle, withConfig } from "./helpers";
import { clone, sendaCtx } from "./support";

const real = sendaCtx();
const base = lineal(real);

function resolver(ctx: SendaCtx, run: RunState, ut: number): readonly RunEvent[] {
  const r = resolveBattle(ctx, run, fakeOutcome(ctx, run, { winner: "A", time: ut }));
  if (!r.ok) throw new Error(r.message);
  return r.eventos;
}

describe("TC-965 A-06 Llegada.modificador", () => {
  it("TC-965 el modificador que anuncia arrivals es el que se fija al entrar en la parada, con la configuración real", () => {
    let conModificador = 0;
    let combates = 0;
    for (let seed = 1; seed <= 120; seed++) {
      const run = newRun(real, seed);
      for (const l of arrivals(real, run)) {
        const parada = run.paradas[l.paradaId];
        const combate = ["batalla", "elite", "jefe"].includes(parada?.tipo ?? "");
        if (!combate) {
          expect(l.modificador).toBeNull();
          continue;
        }
        combates++;
        const r = applyAction(real, run, { type: "elegirParada", paradaId: l.paradaId });
        if (!r.ok || r.run.pendiente?.fase !== "despliegue") continue;
        expect(l.modificador).toBe(r.run.pendiente.modificador);
        if (l.modificador !== null) {
          conModificador++;
          expect(real.config.modificadores.some((m) => m.id === l.modificador)).toBe(true);
        }
      }
    }
    expect(combates).toBeGreaterThan(100);
    expect(conModificador).toBeGreaterThan(0);
  });

  it("TC-965 [alternativo] un modificador fijado por un encuentro sale en todas las llegadas de combate; sin sorteo ni fijado, null", () => {
    const run = newRun(base, 3);
    for (const l of arrivals(base, run)) expect(l.modificador).toBeNull();
    const fijado: RunState = { ...run, modificadorSiguiente: "barro" };
    const ls = arrivals(base, fijado);
    expect(ls.length).toBeGreaterThan(0);
    for (const l of ls) expect(l.modificador).toBe("barro");
  });
});

describe("TC-965 A-04 recompensaBatalla", () => {
  const de = (ev: readonly RunEvent[]) => {
    const r = ev.find((e) => e.tipo === "recompensaBatalla");
    const p = ev.find((e) => e.tipo === "provisionesCambiadas" && e.causa === "batalla");
    if (r?.tipo !== "recompensaBatalla" || p?.tipo !== "provisionesCambiadas")
      throw new Error("sin recompensa");
    return { r, p };
  };

  it("TC-965 el desglose suma el total y el total es lo que se añade a las provisiones; la rapidez sale de las UT", () => {
    const e = base.config.economia;
    const run = toBattle(base, newRun(base, 5));
    const rapida = de(resolver(base, run, 10));
    expect(rapida.r.base).toBe(e.batalla);
    expect(rapida.r.rapidez).toBe(
      Math.min(e.rapidezMax, Math.floor((e.rapidezUtReferencia - 10) / e.rapidezPaso)),
    );
    expect(rapida.r.rapidez).toBeGreaterThan(0);
    expect(rapida.r.reliquias).toBe(0);
    expect(rapida.r.nocturno).toBe(0);
    expect(rapida.r.base + rapida.r.rapidez + rapida.r.reliquias + rapida.r.nocturno).toBe(
      rapida.r.total,
    );
    expect(rapida.p.cantidad).toBe(rapida.r.total);
    const lenta = de(resolver(base, run, e.rapidezUtReferencia + 50));
    expect(lenta.r.rapidez).toBe(0);
    expect(lenta.r.total).toBe(e.batalla);
  });

  it("TC-965 [alternativo] de noche suma el botín nocturno y una reliquia de provisiones va en «reliquias»", () => {
    const T = base.config.reloj.tramosPorFranja;
    const reliquia = base.config.reliquias.lista.find((x) =>
      x.efectos.some((f) => f.kind === "provisionesPorBatalla"),
    );
    const noche: RunState = { ...newRun(base, 5), reloj: 3 * T, ultimaAcampada: 3 * T };
    const deNoche = de(resolver(base, toBattle(base, noche), 200));
    expect(deNoche.r.nocturno).toBeGreaterThan(0);
    expect(deNoche.r.base + deNoche.r.nocturno).toBe(deNoche.r.total);
    expect(deNoche.p.cantidad).toBe(deNoche.r.total);
    if (!reliquia) return;
    const con: RunState = { ...newRun(base, 5), reliquias: [reliquia.id] };
    const r = de(resolver(base, toBattle(base, con), 200));
    expect(r.r.reliquias).toBeGreaterThan(0);
    expect(r.r.base + r.r.rapidez + r.r.reliquias + r.r.nocturno).toBe(r.r.total);
  });

  it("TC-965 [error] una batalla perdida no emite recompensa", () => {
    const run = toBattle(base, newRun(base, 5));
    const r = resolveBattle(base, run, fakeOutcome(base, run, { winner: "B", time: 30 }));
    if (!r.ok) throw new Error(r.message);
    expect(r.eventos.some((e) => e.tipo === "recompensaBatalla")).toBe(false);
    expect(r.eventos.find((e) => e.tipo === "batallaResuelta")).toMatchObject({
      ganada: false,
      motivo: "derrota",
    });
    const empate = resolveBattle(base, run, fakeOutcome(base, run, { winner: null, time: 30 }));
    if (!empate.ok) throw new Error(empate.message);
    expect(empate.eventos.find((e) => e.tipo === "batallaResuelta")).toMatchObject({
      ganada: false,
      motivo: "empate",
    });
    expect(empate.run.resultado).toBe("derrota");
  });
});

/** Contexto con un único encuentro cuya opción «o» tiene los efectos dados. */
function conEncuentro(efectos: readonly Efecto[]): SendaCtx {
  return withConfig(base, (c) => {
    c.encuentros = [
      {
        id: "prueba",
        name: "Prueba",
        texto: "Encuentro de prueba",
        opciones: [
          { id: "o", texto: "Opción", efectos },
          { id: "nada", texto: "Nada", efectos: [] },
        ],
      },
    ];
  });
}
function enEncrucijada(c: SendaCtx, seed: number): RunState {
  const r = clone(newRun(c, seed, "guardia"));
  r.visitadas = ["a1e1p0"];
  r.paradas.a1e2p0.tipo = "encrucijada";
  r.provisiones = 100;
  return act(c, r as RunState, { type: "elegirParada", paradaId: "a1e2p0" });
}

describe("TC-965 A-03 azarResuelto", () => {
  it("TC-965 una opción con azar emite qué salió, y lo que salió coincide con lo que pasa después", () => {
    const c = conEncuentro([
      {
        kind: "azar",
        prob: 0.5,
        si: [{ kind: "provisiones", cantidad: 7 }],
        no: [{ kind: "provisiones", cantidad: -3 }],
      },
    ]);
    const vistos = new Set<boolean>();
    for (let seed = 1; seed <= 40; seed++) {
      const run = enEncrucijada(c, seed);
      const r = applyAction(c, run, { type: "elegirOpcion", opcionId: "o" });
      if (!r.ok) throw new Error(r.message);
      const azar = r.eventos.filter((e) => e.tipo === "azarResuelto");
      expect(azar).toHaveLength(1);
      const e = azar[0];
      if (e?.tipo !== "azarResuelto") throw new Error("sin azar");
      expect(e).toMatchObject({ opcionId: "o", ruta: "0", prob: 0.5 });
      expect(r.run.provisiones - run.provisiones).toBe(e.salio ? 7 : -3);
      vistos.add(e.salio);
      // Determinista: la misma senda da el mismo resultado.
      const otra = applyAction(c, run, { type: "elegirOpcion", opcionId: "o" });
      expect(otra.ok && otra.eventos).toEqual(r.eventos);
    }
    expect(vistos.size).toBe(2);
  });

  it("TC-965 [alternativo] una opción sin azar no emite azarResuelto", () => {
    const c = conEncuentro([{ kind: "provisiones", cantidad: 2 }]);
    const r = applyAction(c, enEncrucijada(c, 2), { type: "elegirOpcion", opcionId: "o" });
    expect(r.ok && r.eventos.some((e) => e.tipo === "azarResuelto")).toBe(false);
  });
});

describe("TC-965 P-04 previewExperience", () => {
  /** Senda en un campamento con la primera unidad a `exp` de experiencia. */
  function enCampamento(exp: number): RunState {
    const r = clone(newRun(base, 9, "guardia"));
    r.visitadas = ["a1e1p0"];
    r.paradas.a1e2p0.tipo = "campamento";
    r.provisiones = 100;
    r.compania[0].experiencia = exp;
    return act(base, r as RunState, { type: "elegirParada", paradaId: "a1e2p0" });
  }
  const t = base.config.descansos.campamento.entrenar;
  const umbral = base.config.experiencia.umbrales["2"] ?? 0;

  it("TC-965 entrenar sin llegar al umbral: acumulada + ganada, total sobre el umbral, lo que falta y no asciende", () => {
    const run = enCampamento(0);
    const u = run.compania[0]?.key ?? "";
    const p = previewExperience(base, run, { type: "campamento", accion: "entrenar", unidad: u });
    if (!p.ok) throw new Error(p.code);
    expect(p.unidades).toEqual([
      {
        unidad: u,
        antes: 0,
        ganada: t.experiencia,
        despues: t.experiencia,
        rango: 1,
        umbral,
        faltan: umbral - t.experiencia,
        asciende: false,
        rangoNuevo: null,
      },
    ]);
    // No aplica nada: la senda no cambia y el resultado real coincide con la previsión.
    expect(run.compania[0]?.experiencia).toBe(0);
    const real2 = act(base, run, { type: "campamento", accion: "entrenar", unidad: u });
    expect(real2.compania[0]?.experiencia).toBe(p.unidades[0]?.despues);
    expect(real2.fase).not.toBe("ascenso");
  });

  it("TC-965 entrenar llegando al umbral: asciende al rango siguiente, igual que la acción real", () => {
    const run = enCampamento(umbral - t.experiencia);
    const u = run.compania[0]?.key ?? "";
    const p = previewExperience(base, run, { type: "campamento", accion: "entrenar", unidad: u });
    if (!p.ok) throw new Error(p.code);
    expect(p.unidades[0]).toMatchObject({
      antes: umbral - t.experiencia,
      despues: umbral,
      umbral,
      faltan: 0,
      asciende: true,
      rangoNuevo: 2,
    });
    const real2 = act(base, run, { type: "campamento", accion: "entrenar", unidad: u });
    const pend = real2.pendiente;
    const ascendio =
      (pend?.fase === "ascenso" && pend.unidad === u && pend.rangoNuevo === 2) ||
      real2.compania[0]?.rank === 2;
    expect(ascendio).toBe(true);
  });

  it("TC-965 [error] una acción inválida devuelve su código y una acción sin experiencia, lista vacía", () => {
    const run = enCampamento(0);
    const mal = previewExperience(base, run, {
      type: "campamento",
      accion: "entrenar",
      unidad: "u99",
    });
    expect(mal).toEqual({ ok: false, code: "UNIDAD_DESCONOCIDA" });
    const seguir = previewExperience(base, run, { type: "campamento", accion: "seguir" });
    expect(seguir).toEqual({ ok: true, unidades: [] });
  });
});

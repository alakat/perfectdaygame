/**
 * Ola 6 (hallazgos de combate), contrato del núcleo para la interfaz (DEC-079):
 * - A-05 `previewBattleReward`: recompensa de la batalla (base, bono de rapidez y hasta qué UT se mantiene, reliquias
 *   y botín nocturno) antes y durante la batalla; coincide con `recompensaBatalla` al resolverla. TC-1400.
 * - A-16 `fallRisks`: en el modo clásico, qué desplegadas se llevan una cicatriz o mueren si caen. TC-1401.
 * - A-15 `battleParticipants`: quién cuenta ya como participante durante la batalla (lo que cobrará experiencia). TC-1403.
 */
import { describe, expect, it } from "vitest";
import {
  battleParticipants,
  battleSetup,
  effectiveConfig,
  fallRisks,
  legalActions,
  previewBattleReward,
  resolveBattle,
  type RunEvent,
  type RunState,
  type SendaCtx,
} from "../src";
import { act, fakeOutcome, lineal, newRun, strike, toBattle } from "./helpers";
import { evidence, sendaCtx } from "./support";

const real = sendaCtx();
const base = lineal(real);

function recompensa(ctx: SendaCtx, run: RunState, ut: number) {
  const r = resolveBattle(ctx, run, fakeOutcome(ctx, run, { winner: "A", time: ut }));
  if (!r.ok) throw new Error(r.message);
  const e = r.eventos.find(
    (x): x is Extract<RunEvent, { tipo: "recompensaBatalla" }> => x.tipo === "recompensaBatalla",
  );
  if (!e) throw new Error("sin recompensa");
  return e;
}

/** Marcha a la primera parada elegible y se queda en la fase «despliegue». */
function marcharSolo(ctx: SendaCtx, run: RunState): RunState {
  const a = legalActions(ctx, run).find((x) => x.type === "elegirParada");
  if (!a) throw new Error("sin parada elegible");
  return act(ctx, run, a);
}

/** Primera parada desplegada: fase «batalla». */
const enDespliegue = (ctx: SendaCtx, run: RunState): RunState => toBattle(ctx, run);

describe("TC-1400 A-05 recompensa de la batalla prevista por el núcleo", () => {
  it("TC-1400 la previsión con las UT de la batalla coincide con la recompensa real (de día, varias UT)", () => {
    const run = enDespliegue(base, newRun(base, 5));
    const out: unknown[] = [];
    for (const ut of [0, 5, 10, 25, 39, 40, 41, 70, 80, 200]) {
      const p = previewBattleReward(base, run, ut);
      const r = recompensa(base, run, ut);
      expect(p).not.toBeNull();
      expect({
        base: p?.base,
        rapidez: p?.rapidez,
        reliquias: p?.reliquias,
        nocturno: p?.nocturno,
        total: p?.total,
      }).toEqual({
        base: r.base,
        rapidez: r.rapidez,
        reliquias: r.reliquias,
        nocturno: r.nocturno,
        total: r.total,
      });
      out.push({ ut, prevision: p });
    }
    evidence("TC-1400", "prevision-vs-real.json", out);
  });

  it("TC-1400 el bono de rapidez dice hasta qué UT se mantiene y cuánto queda después", () => {
    const e = base.config.economia;
    const run = enDespliegue(base, newRun(base, 5));
    const ini = previewBattleReward(base, run, 0);
    expect(ini?.rapidez).toBe(e.rapidezMax);
    expect(ini?.rapidezMax).toBe(e.rapidezMax);
    const sinBono = ini?.rapidezSinBonoUt ?? -1;
    expect(previewBattleReward(base, run, sinBono)?.rapidez).toBe(0);
    expect(previewBattleReward(base, run, sinBono - 1)?.rapidez).toBe(1);
    // Se mantiene hasta su umbral; una UT después baja uno.
    const hasta = ini?.rapidezHastaUt ?? -1;
    expect(previewBattleReward(base, run, hasta)?.rapidez).toBe(ini?.rapidez);
    expect(previewBattleReward(base, run, hasta + 1)?.rapidez).toBe((ini?.rapidez ?? 0) - 1);
    // Sin bono: no hay umbral.
    const tarde = previewBattleReward(base, run, e.rapidezUtReferencia + 1);
    expect(tarde?.rapidez).toBe(0);
    expect(tarde?.rapidezHastaUt).toBeNull();
  });

  it("TC-1400 [alternativo] de noche la previsión incluye el botín nocturno y coincide con la real", () => {
    const T = base.config.reloj.tramosPorFranja;
    const noche: RunState = { ...newRun(base, 5), reloj: 3 * T, ultimaAcampada: 3 * T };
    const run = enDespliegue(base, noche);
    const p = previewBattleReward(base, run, 30);
    const r = recompensa(base, run, 30);
    expect(p?.noche).toBe(true);
    expect(p?.botinNoche).toBe(effectiveConfig(base, 0).luz.botinNoche);
    expect(p?.nocturno).toBeGreaterThan(0);
    expect(p?.total).toBe(r.total);
    expect(p?.nocturno).toBe(r.nocturno);
  });

  it("TC-1400 [alternativo] también en la fase de despliegue (antes de la batalla) y con utPrevias", () => {
    const desp = marcharSolo(base, newRun(base, 5));
    expect(desp.fase).toBe("despliegue");
    const run = toBattle(base, desp);
    // Antes de desplegar, la misma recompensa que al empezar la batalla.
    expect(previewBattleReward(base, desp, 0)).toEqual(previewBattleReward(base, run, 0));
    const p = run.pendiente;
    if (p?.fase !== "batalla") throw new Error("no está en batalla");
    const conPrevias: RunState = { ...run, pendiente: { ...p, utPrevias: 30 } };
    // Las UT de los asaltos anteriores cuentan para el bono.
    expect(previewBattleReward(base, conPrevias, 12)?.rapidez).toBe(
      previewBattleReward(base, run, 42)?.rapidez,
    );
  });

  it("TC-1400 [error] fuera de una parada de combate no hay previsión", () => {
    expect(previewBattleReward(base, newRun(base, 5), 0)).toBeNull();
  });
});

describe("TC-1401 A-16 riesgo de muerte al caer en el modo clásico", () => {
  /** Senda (modo pedido) retocada con `mutar` y llevada a la fase «despliegue» de la primera parada. */
  function despliegue(muertePermanente: boolean, mutar: (r: RunState) => RunState): RunState {
    return marcharSolo(base, mutar(newRun(base, 5, "guardia", { muertePermanente })));
  }

  it("TC-1401 malherida con las cicatrices llenas: muere si cae; malherida sin llenas: cicatriz; sana: nada", () => {
    const max = base.config.caidas.maxCicatrices;
    const run = despliegue(false, (r) => {
      const [u1, u2, u3] = r.compania;
      if (!u1 || !u2 || !u3) throw new Error("compañía corta");
      const llenas = Array.from({ length: max }, () => ({ id: "cojera", attr: null }));
      return {
        ...r,
        compania: r.compania.map((u) =>
          u.key === u1.key
            ? { ...u, pv: 1, cicatrices: llenas }
            : u.key === u2.key
              ? { ...u, pv: 1 }
              : u,
        ),
      };
    });
    expect(run.fase).toBe("despliegue");
    const [u1, u2, u3] = run.compania;
    const riesgos = fallRisks(base, run);
    evidence("TC-1401", "riesgos.json", riesgos);
    expect(riesgos[u1?.key ?? ""]).toBe("muerte");
    expect(riesgos[u2?.key ?? ""]).toBe("cicatriz");
    expect(riesgos[u3?.key ?? ""]).toBeUndefined();
    // Coherente con las malheridas del despliegue.
    const p = run.pendiente;
    if (p?.fase !== "despliegue") throw new Error("sin despliegue");
    expect(Object.keys(riesgos).sort()).toEqual([...p.malheridas].sort());
  });

  it("TC-1401 la previsión coincide con lo que pasa al caer (muere la de cicatrices llenas)", () => {
    const max = base.config.caidas.maxCicatrices;
    const run = despliegue(false, (r) => {
      const u1 = r.compania[0];
      if (!u1) throw new Error("sin unidades");
      const llenas = Array.from({ length: max }, () => ({ id: "cojera", attr: null }));
      return {
        ...r,
        compania: r.compania.map((u) =>
          u.key === u1.key ? { ...u, pv: 1, cicatrices: llenas } : u,
        ),
      };
    });
    const key = run.compania[0]?.key ?? "";
    expect(fallRisks(base, run)[key]).toBe("muerte");
    const enBatalla = toBattle(base, run);
    const r = resolveBattle(
      base,
      enBatalla,
      fakeOutcome(base, enBatalla, { winner: "A", time: 40, caidas: [key] }),
    );
    if (!r.ok) throw new Error(r.message);
    expect(r.eventos.some((e) => e.tipo === "unidadMuerta" && e.unidad === key)).toBe(true);
  });

  it("TC-1401 [alternativo] con muerte permanente no se marca nada (toda caída es muerte y lo dice el sello)", () => {
    const run = despliegue(true, (r) => ({
      ...r,
      compania: r.compania.map((u, i) => (i === 0 ? { ...u, pv: 1 } : u)),
    }));
    expect(fallRisks(base, run)).toEqual({});
  });

  it("TC-1401 [error] fuera del despliegue o de la batalla no hay riesgos", () => {
    expect(fallRisks(base, newRun(base, 5, "guardia", { muertePermanente: false }))).toEqual({});
  });
});

describe("TC-1403 A-15 participantes durante la batalla", () => {
  it("TC-1403 cuenta quien ataca y quien recibe un ataque rival; moverse no cuenta; es lo que cobra experiencia", () => {
    const run = toBattle(base, newRun(base, 5));
    const setup = battleSetup(base, run);
    const ids = Object.keys(setup.unidades);
    const [a1, a2] = ids;
    if (!a1 || !a2) throw new Error("hacen falta dos desplegadas");
    expect(battleParticipants(run, setup, [])).toEqual([]);
    const golpe = [strike(a1, "B1")];
    expect(battleParticipants(run, setup, golpe)).toEqual([setup.unidades[a1]]);
    const recibe = [strike("B1", a2)];
    expect(battleParticipants(run, setup, recibe)).toEqual([setup.unidades[a2]]);
    // Al resolver, cobran experiencia exactamente las participantes.
    const fin = fakeOutcome(base, run, { winner: "A", time: 40, participantes: [] });
    const eventos = [...fin.events, ...golpe];
    const r = resolveBattle(base, run, { state: fin.state, events: eventos });
    if (!r.ok) throw new Error(r.message);
    const cobran = r.eventos.flatMap((e) =>
      e.tipo === "experienciaGanada" && e.causa === "batalla" ? [e.unidad] : [],
    );
    expect(cobran).toEqual(battleParticipants(run, setup, eventos));
  });

  it("TC-1403 [alternativo] las participantes de asaltos anteriores siguen contando", () => {
    const run = toBattle(base, newRun(base, 5));
    const p = run.pendiente;
    if (p?.fase !== "batalla") throw new Error("sin batalla");
    const previa = run.compania.at(-1)?.key ?? "";
    const conPrevia: RunState = { ...run, pendiente: { ...p, participantes: [previa] } };
    expect(battleParticipants(conPrevia, battleSetup(base, conPrevia), [])).toEqual([previa]);
  });
});

/**
 * TC-444 (HU-043, feliz) y TC-445 (HU-043, error): rival por plantilla, preparación, batalla y resolución (tramos y
 * experiencia de v2). Las caídas y cicatrices son del modo clásico (`muertePermanente: false`).
 */
import { ATTRS } from "@perfectday/content";
import { armyCost } from "@perfectday/protocol";
import { initMatch } from "@perfectday/rules-core";
import { describe, expect, it } from "vitest";
import {
  battleStretches,
  clockParts,
  legalActions,
  rivalCatalog,
  type RunAction,
  battleSetup,
  mostValuable,
  playBattle,
  resolveBattle,
  unitMaxPv,
  type RunState,
  type SendaCtx,
} from "../src";
import {
  act,
  fakeOutcome,
  newRun,
  resolve,
  resolverAscensos,
  toBattle,
  winFake,
  withConfig,
  lineal,
} from "./helpers";
import { clone, evidence, sendaCtx } from "./support";

const ctx = lineal(sendaCtx());

const despliegue = (c: SendaCtx, run: RunState) => {
  const p = run.pendiente;
  if (p?.fase !== "despliegue" && p?.fase !== "batalla")
    throw new Error("sin pendiente de combate");
  return p;
};

/** Lleva la senda a la parada de combate indicada ganando las anteriores. */
function reach(c: SendaCtx, run: RunState, paradaId: string): RunState {
  let r = run;
  for (let guard = 0; guard < 100; guard++) {
    if (
      r.fase === "despliegue" &&
      r.pendiente?.fase === "despliegue" &&
      r.pendiente.paradaId === paradaId
    )
      return r;
    if (r.fase === "mapa") {
      const a = {
        type: "elegirParada" as const,
        paradaId:
          Object.values(r.paradas).find((p) => {
            const last = r.visitadas[r.visitadas.length - 1];
            return last === undefined
              ? p.etapa === 1
              : r.paradas[last]?.siguientes.some((x) => x.a === p.id);
          })?.id ?? "",
      };
      r = act(c, r, a);
    } else if (r.fase === "despliegue") r = toBattle(c, r);
    else if (r.fase === "batalla") r = winFake(c, r);
    else if (r.fase === "botin") {
      const opciones = legalActions(c, r).filter(
        (x): x is Extract<RunAction, { type: "elegirBotin" }> => x.type === "elegirBotin",
      );
      r = act(
        c,
        r,
        opciones.find((x) => x.opcionId === "provisiones") ?? opciones[0] ?? { type: "abandonar" },
      );
    } else if (r.fase === "campamento") r = act(c, r, { type: "campamento", accion: "seguir" });
    else if (r.fase === "ascenso" && r.pendiente?.fase === "ascenso") {
      r = act(c, r, {
        type: "asignarAscenso",
        unidad: r.pendiente.unidad,
        attr: r.pendiente.opciones[0] ?? "ATQ",
      });
    }
  }
  throw new Error(`no se llegó a ${paradaId}`);
}

/** Batalla en curso con un estado de compañía a medida. */
const tweak = (run: RunState, f: (r: ReturnType<typeof clone>) => void): RunState => {
  const r = clone(run);
  f(r);
  return r as RunState;
};

describe("TC-444 rival, preparación, batalla y victoria", () => {
  it("TC-444 el rival sale de su plantilla: núcleo, relleno dentro del presupuesto y rangos del acto", () => {
    const rv = ctx.config.rivales;
    const catalogo = rivalCatalog(ctx);
    const maxRank = Math.max(...ctx.catalog.ranks.map((r) => r.rank));
    const info: unknown[] = [];
    for (let seed = 1; seed <= 15; seed++) {
      let run = newRun(ctx, seed, "guardia");
      const combate = Object.keys(run.paradas)
        .sort()
        .filter((id) => run.paradas[id]?.tipo !== "campamento");
      for (const id of combate) {
        run = reach(ctx, run, id);
        const p = despliegue(ctx, run);
        const parada = run.paradas[id];
        const acto = parada?.acto ?? 1;
        // En el contexto lineal hay un solo acto: su jefe es el jefe final.
        const final = parada?.tipo === "jefe" && acto === ctx.config.actos.length;
        const tipo = final ? "jefeFinal" : parada?.tipo === "jefe" ? "jefe" : parada?.tipo;
        const plantilla = rv.plantillas.find((t) => t.id === p.rival.plantillaId);
        expect(plantilla?.tipo).toBe(tipo);
        expect(p.rival.name).toBe(plantilla?.name);
        expect(p.rival.profileId).toBe(plantilla?.profileId);
        const jugados = plantilla?.asaltos.filter((x) => x.extra !== true) ?? [];
        expect(p.rival.asaltos).toHaveLength(jugados.length);
        // ESP-012 §4.4, regla 18 (b): jefes y jefe final suben el tope; nadie pasa de rangoHeroe − 1 salvo un núcleo escrito.
        const extraRango = tipo === "jefe" || tipo === "jefeFinal" ? rv.jefes.rangoExtra : 0;
        const tope = Math.max(
          1,
          Math.min((ctx.config.actos[acto - 1]?.rangoMaxRival ?? 1) + extraRango, maxRank),
        );
        const sinHeroe = Math.min(tope, ctx.config.compania.rangoHeroe - 1);
        const suelo = Math.min(rv.rangoMin[acto - 1] ?? 1, sinHeroe);
        const n = parada?.etapa ?? 0;
        // Escalado por día (DEC-072): + escaladoPorDia por cada alba pasada desde el día 2.
        const dia = clockParts(ctx.config, p.reloj).dia;
        expect(p.rival.presupuesto).toBe(
          Math.round(
            (rv.presupuestoBase + rv.presupuestoPorParada * (n - 1)) *
              (plantilla?.mult ?? 0) *
              (1 + rv.escaladoPorDia * (dia - 1)),
          ),
        );
        p.rival.asaltos.forEach((asalto, i) => {
          const def = jugados[i];
          const nucleo = (def?.nucleo ?? []).map((u) => ({
            unitId: u.unitId,
            rank: u.rank === 0 ? sinHeroe : Math.max(u.rank, suelo),
          }));
          // Los refuerzos del plazo van al final del primer asalto y no cuentan para unidadesMax.
          const refuerzos = i === 0 ? p.rival.refuerzosPlazo : 0;
          const propias = asalto.units.slice(0, asalto.units.length - refuerzos);
          for (const u of asalto.units.slice(propias.length)) {
            expect(u.unitId).toBe(ctx.config.reloj.recargo.unidad);
          }
          expect(
            propias.slice(0, nucleo.length).map((u) => ({ unitId: u.unitId, rank: u.rank })),
          ).toEqual(nucleo);
          // Relleno de la cantera y, si no llega al mínimo, la unidad del recargo a rango 1.
          const resto = propias.slice(nucleo.length);
          const relleno = resto.filter((u) => def?.cantera.includes(u.unitId));
          for (const u of resto) {
            if (def?.cantera.includes(u.unitId)) {
              expect(u.rank).toBeGreaterThanOrEqual(suelo);
              expect(u.rank).toBeLessThanOrEqual(sinHeroe);
            } else {
              expect(u).toMatchObject({ unitId: ctx.config.reloj.recargo.unidad, rank: 1 });
            }
          }
          if (i === 0) expect(propias.length).toBeGreaterThanOrEqual(rv.unidadesMin[acto - 1] ?? 1);
          const conRelleno = [
            ...nucleo,
            ...relleno.map((u) => ({ unitId: u.unitId, rank: u.rank })),
          ];
          expect(conRelleno.length).toBeLessThanOrEqual(
            Math.max(nucleo.length, rv.unidadesMax[acto - 1] ?? Infinity),
          );
          // El núcleo entra siempre; el relleno no pasa del presupuesto del asalto ni de maxPorClase. Si el primer
          // asalto se quedó en el mínimo, las últimas unidades del recargo a rango 1 pueden ser las del mínimo.
          const pagadas = [...conRelleno];
          const recargo = ctx.config.reloj.recargo.unidad;
          if (i === 0 && propias.length === (rv.unidadesMin[acto - 1] ?? 0)) {
            while (pagadas.length > nucleo.length && pagadas.at(-1)?.unitId === recargo)
              pagadas.pop();
          }
          expect(armyCost(catalogo, { units: pagadas })).toBeLessThanOrEqual(
            Math.max(
              Math.round(p.rival.presupuesto * (def?.fraccion ?? 1)),
              armyCost(catalogo, { units: [...nucleo] }),
            ),
          );
          const clase = (id: string) => catalogo.units[id]?.classId ?? "";
          for (const u of relleno) {
            const c = clase(u.unitId);
            const enNucleo = nucleo.filter((x) => clase(x.unitId) === c).length;
            expect(conRelleno.filter((x) => clase(x.unitId) === c).length).toBeLessThanOrEqual(
              Math.max(enNucleo, rv.maxPorClase),
            );
          }
          // Un héroe como mucho.
          expect(
            propias.filter((u) => u.rank >= ctx.config.compania.rangoHeroe).length,
          ).toBeLessThanOrEqual(1);
        });
        if (seed === 1) info.push({ id, rival: p.rival, mapa: p.mapId });
      }
    }
    evidence("TC-444", "rivales.json", info);
  });

  it("TC-444 mismo rival y mapa con la misma semilla", () => {
    const a = despliegue(
      ctx,
      act(ctx, newRun(ctx, 8), { type: "elegirParada", paradaId: "a1e1p0" }),
    );
    const b = despliegue(
      ctx,
      act(ctx, newRun(ctx, 8), { type: "elegirParada", paradaId: "a1e1p0" }),
    );
    expect(a.rival).toEqual(b.rival);
    expect(a.mapId).toBe(b.mapId);
  });

  it("TC-444 battleSetup y playBattle: termina sin atascarse; cortada a mitad se atasca sin lanzar", () => {
    // Primera batalla de jefe que dura más de 50 eventos: sirve para probar el corte.
    let run = toBattle(ctx, reach(ctx, newRun(ctx, 1, "cazadores"), "a1e5p0"));
    let setup = battleSetup(ctx, run);
    let b = playBattle(ctx, setup);
    for (let seed = 2; seed <= 40 && b.events.length <= 50; seed++) {
      run = toBattle(ctx, reach(ctx, newRun(ctx, seed, "cazadores"), "a1e5p0"));
      setup = battleSetup(ctx, run);
      b = playBattle(ctx, setup);
    }
    expect(b.atascada).toBe(false);
    expect(b.state.status).toBe("ended");
    expect(b.events.length).toBeGreaterThan(50);
    // El corte se fija a la mitad de la batalla para no depender del balance (presupuestos de senda.json).
    const corta = playBattle(ctx, setup, { maxEvents: Math.floor(b.events.length / 2) });
    expect(corta.atascada).toBe(true);
    expect(corta.state.status).toBe("playing");
    // PV iniciales de la partida = RunUnit.pv
    for (const [id, key] of Object.entries(setup.unidades)) {
      expect(setup.pvIniciales[id]).toBe(run.compania.find((u) => u.key === key)?.pv);
    }
    evidence("TC-444", "batalla.json", {
      seed: setup.seed,
      mapa: setup.map.id,
      armies: setup.armies,
      ganador: b.state.winner,
      ut: b.state.time,
      eventos: b.events.length,
    });
  });

  it("TC-444 resolveBattle en victoria: reloj en tramos, heridas, experiencia y provisiones desde la configuración", () => {
    let run = toBattle(ctx, newRun(ctx, 6, "guardia"));
    run = tweak(run, (r) => (r.compania[0].pv = Math.round(r.compania[0].pv * 0.9)));
    const setup = battleSetup(ctx, run);
    const ut = 47;
    const out = fakeOutcome(ctx, run, { winner: "A", time: ut, pv: { u1: 50, u2: 9999 } });
    const after = resolve(ctx, run, out);
    expect(after.reloj - run.reloj).toBe(battleStretches(ctx, run, ut));
    expect(after.compania.find((u) => u.key === "u1")?.pv).toBe(50);
    expect(after.compania.find((u) => u.key === "u2")?.pv).toBe(unitMaxPv(ctx, after, "u2"));
    const e = ctx.config.economia;
    const rapidez = Math.min(
      e.rapidezMax,
      Math.floor(Math.max(0, e.rapidezUtReferencia - ut) / e.rapidezPaso),
    );
    expect(after.provisiones - run.provisiones).toBe(e.batalla + rapidez);
    // Todas las desplegadas participan (fakeOutcome): todas ganan la experiencia de la batalla.
    const mvp = mostValuable(out.events, out.state, "A");
    for (const key of Object.values(setup.unidades)) {
      const extra = mvp && setup.unidades[mvp] === key ? ctx.config.experiencia.masValiosa : 0;
      expect(after.compania.find((u) => u.key === key)?.experiencia).toBe(
        ctx.config.experiencia.porBatalla + extra,
      );
      expect(after.compania.find((u) => u.key === key)?.historial.batallas).toBe(1);
    }
    const botin = resolverAscensos(ctx, after);
    expect(botin.fase).toBe("botin");
    expect(botin.pendiente?.fase === "botin" && botin.pendiente.opciones.length).toBe(
      ctx.config.botin.opciones,
    );
    expect(after.cronica.some((x) => x.tipo === "batallaResuelta" && x.ganada)).toBe(true);
  });

  it("TC-444 victoria real con playBattle: unidad más valiosa y reloj en tramos", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const run = toBattle(ctx, newRun(ctx, seed, "guardia"));
      const setup = battleSetup(ctx, run);
      const b = playBattle(ctx, setup);
      if (b.state.winner !== "A") continue;
      const after = resolve(ctx, run, b);
      const mvp = mostValuable(b.events, b.state, "A");
      expect(mvp).not.toBeNull();
      const key = setup.unidades[mvp ?? ""];
      const ev = after.cronica.find((x) => x.tipo === "batallaResuelta");
      expect(ev?.tipo === "batallaResuelta" && ev.masValiosa).toBe(key);
      expect(after.reloj - run.reloj).toBe(battleStretches(ctx, run, b.state.time));
      evidence("TC-444", "victoria-real.json", {
        seed,
        mvp,
        key,
        ut: b.state.time,
        eventos: after.cronica.slice(-12),
      });
      return;
    }
    throw new Error("ninguna victoria en 20 semillas");
  });
});

describe("TC-445 [alternativo] derrota, empate, atascada, caídas, cicatrices y muerte", () => {
  const casos: Record<string, unknown> = {};

  it("TC-445 [alternativo] derrota, empate y batalla atascada terminan la senda con derrota", () => {
    for (const [name, o] of [
      ["derrota", { winner: "B" as const, time: 40 }],
      ["empate", { winner: null, time: 40 }],
      ["atascada", { winner: null, time: 40, ended: false }],
    ] as const) {
      const run = toBattle(ctx, newRun(ctx, 3, "guardia"));
      const r = resolveBattle(ctx, run, fakeOutcome(ctx, run, o));
      expect(r.ok).toBe(true);
      if (!r.ok) continue;
      expect(r.run.fase).toBe("fin");
      expect(r.run.resultado).toBe("derrota");
      const ev = r.eventos.find((e) => e.tipo === "batallaResuelta");
      expect(ev?.tipo === "batallaResuelta" && ev.motivo).toBe(name);
      casos[name] = r.eventos;
    }
  });

  it("TC-445 [alternativo] caída en forma (modo clásico): vuelve con pvRetorno y sin cicatriz", () => {
    const run = toBattle(ctx, newRun(ctx, 3, "guardia", { muertePermanente: false }));
    const after = resolve(ctx, run, fakeOutcome(ctx, run, { winner: "A", time: 40, dead: ["u1"] }));
    const u = after.compania.find((x) => x.key === "u1");
    expect(u?.cicatrices).toEqual([]);
    expect(u?.pv).toBe(
      Math.max(1, Math.round(ctx.config.caidas.pvRetorno * unitMaxPv(ctx, after, "u1"))),
    );
    expect(u?.historial.caidas).toBe(1);
  });

  it("TC-445 [alternativo] caída malherida (modo clásico): cicatriz con suelo 1, cicatriz sin efecto y muerte con la tercera", () => {
    const base = toBattle(ctx, newRun(ctx, 3, "guardia", { muertePermanente: false }));
    const malherida = (r: RunState) =>
      tweak(
        r,
        (x) =>
          (x.compania[0].pv = Math.max(
            1,
            Math.floor(unitMaxPv(ctx, r, "u1") * ctx.config.caidas.umbralMalherida) - 1,
          )),
      );
    // Cicatriz normal.
    let after = resolve(
      ctx,
      malherida(base),
      fakeOutcome(ctx, malherida(base), { winner: "A", time: 40, dead: ["u1"] }),
    );
    let u = after.compania.find((x) => x.key === "u1");
    expect(u?.cicatrices).toHaveLength(1);
    const scar = u?.cicatrices[0];
    if (scar?.attr) {
      const antes = base.compania[0]?.attrs[scar.attr] ?? 0;
      expect(u?.attrs[scar.attr]).toBe(antes - 1);
    }
    expect(u?.pv ?? 0).toBeLessThanOrEqual(unitMaxPv(ctx, after, "u1"));
    // Todos los atributos a 1: cicatriz sin efecto.
    const unos = tweak(malherida(base), (x) => {
      for (const a of ATTRS) x.compania[0].attrs[a] = 1;
      x.compania[0].pv = 10;
    });
    after = resolve(ctx, unos, fakeOutcome(ctx, unos, { winner: "A", time: 40, dead: ["u1"] }));
    u = after.compania.find((x) => x.key === "u1");
    expect(u?.cicatrices).toEqual([expect.objectContaining({ attr: null })]);
    for (const a of ATTRS) expect(u?.attrs[a]).toBe(1);
    // Con maxCicatrices ya puestas: muere.
    const tocada = tweak(malherida(base), (x) => {
      x.compania[0].cicatrices = Array.from({ length: ctx.config.caidas.maxCicatrices }, () => ({
        id: "cojera",
        attr: null,
      }));
    });
    after = resolve(ctx, tocada, fakeOutcome(ctx, tocada, { winner: "A", time: 40, dead: ["u1"] }));
    expect(after.compania.some((x) => x.key === "u1")).toBe(false);
    expect(after.muertas.map((x) => x.key)).toEqual(["u1"]);
    expect(after.cronica.some((e) => e.tipo === "unidadMuerta" && e.unidad === "u1")).toBe(true);
    casos.muerte = after.cronica.slice(-10);
  });

  it("TC-445 [alternativo] una cicatriz de VIT recorta los PV al nuevo máximo (modo clásico)", () => {
    const c = withConfig(ctx, (x) => {
      x.caidas.cicatrices = [{ id: "costilla", name: "Costilla hundida", attr: "VIT", delta: -1 }];
      x.caidas.pvRetorno = 1;
    });
    let run = toBattle(c, newRun(c, 3, "guardia", { muertePermanente: false }));
    run = tweak(run, (x) => (x.compania[0].pv = 1));
    const after = resolve(c, run, fakeOutcome(c, run, { winner: "A", time: 40, dead: ["u1"] }));
    const u = after.compania.find((x) => x.key === "u1");
    expect(u?.attrs.VIT).toBe((run.compania[0]?.attrs.VIT ?? 0) - 1);
    expect(u?.pv).toBe(unitMaxPv(c, after, "u1"));
  });

  it("TC-445 [alternativo] BATALLA_AJENA con un estado de otra semilla", () => {
    const run = toBattle(ctx, newRun(ctx, 3, "guardia"));
    const setup = battleSetup(ctx, run);
    const ajena = initMatch(setup.catalog, setup.map, setup.armies, setup.seed + 1);
    const r = resolveBattle(ctx, run, { state: ajena.state, events: ajena.events });
    expect(r.ok ? "ok" : r.code).toBe("BATALLA_AJENA");
    expect(() => battleSetup(ctx, newRun(ctx, 3))).toThrow();
  });

  it("TC-445 [alternativo] atributos extremos (todos a 1 de noche, y por encima de attrMax) sin excepción", () => {
    const max = ctx.catalog.rules.balance?.attrMax;
    for (const modo of ["minimos", "maximos"] as const) {
      let run = toBattle(ctx, newRun(ctx, 9, "guardia"));
      run = tweak(run, (x) => {
        for (const u of x.compania) {
          for (const a of ATTRS) u.attrs[a] = modo === "minimos" ? 1 : (max?.[a] ?? 6) + 3;
          u.pv = Math.round(u.attrs.VIT * ctx.catalog.rules.damageScale);
        }
        if (modo === "minimos") x.pendiente.luz = "noche";
      });
      const setup = battleSetup(ctx, run);
      for (const army of setup.armies)
        for (const u of army.units)
          for (const a of ATTRS) expect(u.attrs?.[a]).toBeGreaterThanOrEqual(1);
      const b = playBattle(ctx, setup);
      const r = resolveBattle(ctx, run, b);
      expect(r.ok).toBe(true);
      casos[modo] = { ganador: b.state.winner, atascada: b.atascada, ut: b.state.time };
    }
    evidence("TC-445", "casos.json", casos);
  }, 30_000);
});

/**
 * TC-498 y TC-499 (HU-043, feliz y error): élites y jefes. TC-500 (HU-043, feliz): modificadores de batalla.
 * TC-503 (HU-047, feliz): peso nocturno de los rivales y reliquias de luz. Números desde ctx.config.
 */
import { unitCost } from "@perfectday/protocol";
import { describe, expect, it } from "vitest";
import {
  battleSetup,
  lightAt,
  unitAffinity,
  unitAttrs,
  unitMaxPv,
  type Luz,
  type Parada,
  type Pendiente,
  type RunState,
  type SendaCtx,
} from "../src";
import { act, fakeOutcome, newRun, resolve, toBattle, withConfig } from "./helpers";
import { clone, evidence, sendaCtx } from "./support";

const real = sendaCtx();
/** Sin malos encuentros ni modificadores sorteados: los rivales y los ajustes se comparan sin ruido. */
const ctx = withConfig(real, (c) => {
  c.malosEncuentros.lista = [];
  c.generador.probModificador = 0;
});
const cfg = ctx.config;
type Despliegue = Extract<Pendiente, { fase: "despliegue" }>;

/** Entra en la parada indicada desde el estado `run` (la hace elegible) con el reloj de llegada que toque. */
function enter(
  c: SendaCtx,
  run: RunState,
  paradaId: string,
  f: (r: ReturnType<typeof clone>) => void = () => {},
): RunState {
  const r = clone(run);
  const p = r.paradas[paradaId];
  const todas = Object.values(r.paradas) as Parada[];
  const prev = todas.find((x) => x.siguientes.some((s) => s.a === paradaId));
  const jefePrevio = todas.find((x) => x.acto === p.acto - 1 && x.tipo === "jefe");
  r.visitadas = prev ? [prev.id] : jefePrevio ? [jefePrevio.id] : [];
  f(r);
  return act(c, r as RunState, { type: "elegirParada", paradaId });
}
const dep = (r: RunState): Despliegue => {
  if (r.pendiente?.fase !== "despliegue") throw new Error(`fase ${r.fase}`);
  return r.pendiente;
};
const jefeDe = (run: RunState, acto: number) =>
  Object.values(run.paradas).find((p) => p.acto === acto && p.tipo === "jefe")?.id ?? "";
const anyStop = (run: RunState, acto: number, etapa: number) =>
  Object.values(run.paradas).find((p) => p.acto === acto && p.etapa === etapa)?.id ?? "";

describe("TC-498 élites y jefes", () => {
  it("TC-498 el ejército de una élite solo usa su cantera, con su nombre, perfil y presupuesto", () => {
    const out: unknown[] = [];
    for (let seed = 1; seed <= 12; seed++) {
      const run0 = newRun(ctx, seed);
      const id = anyStop(run0, 1, 2);
      const run = enter(ctx, run0, id, (r) => (r.paradas[id].tipo = "elite"));
      const p = dep(run);
      const elite = cfg.rivales.elites.find((e) => e.name === p.rival.name);
      expect(elite).toBeDefined();
      expect(p.rival.profileId).toBe(elite?.profileId);
      for (const u of p.rival.units) expect(elite?.units).toContain(u.unitId);
      const n = 2; // parada global de la etapa 2 del acto 1
      expect(p.rival.presupuesto).toBe(
        Math.round(
          (cfg.rivales.presupuestoBase + cfg.rivales.presupuestoPorParada * (n - 1)) *
            cfg.rivales.multElite,
        ),
      );
      out.push(p.rival);
    }
    evidence("TC-498", "elites.json", out);
  });

  it("TC-498 los jefes de La Marca y El Paso son élites distintas con rango ampliado; La Estratega cierra la senda", () => {
    const out: unknown[] = [];
    for (let seed = 1; seed <= 12; seed++) {
      const run0 = newRun(ctx, seed);
      const nombres: string[] = [];
      for (const acto of [1, 2]) {
        const p = dep(enter(ctx, run0, jefeDe(run0, acto)));
        const elite = cfg.rivales.elites.find((e) => e.name === p.rival.name);
        expect(elite).toBeDefined();
        const tope = (cfg.actos[acto - 1]?.rangoMaxRival ?? 0) + cfg.rivales.jefes.rangoExtra;
        for (const u of p.rival.units) {
          expect(elite?.units).toContain(u.unitId);
          expect(u.rank).toBeLessThanOrEqual(tope);
        }
        nombres.push(p.rival.name);
      }
      expect(new Set(nombres).size).toBe(2);
      const fin = dep(enter(ctx, run0, jefeDe(run0, cfg.actos.length)));
      expect(fin.rival.name).toBe(cfg.rivales.jefeFinal.name);
      expect(fin.rival.units.slice(0, cfg.rivales.jefeFinal.units.length)).toEqual(
        cfg.rivales.jefeFinal.units,
      );
      out.push({ seed, jefes: nombres, final: fin.rival });
    }
    evidence("TC-498", "jefes.json", out);
  });

  it("TC-498 tras un jefe la compañía recupera recompensaJefe.cura", () => {
    const run0 = newRun(ctx, 3);
    const b = toBattle(ctx, enter(ctx, run0, jefeDe(run0, 1)));
    const after = resolve(
      ctx,
      b,
      fakeOutcome(ctx, b, { winner: "A", time: 50, pv: { u1: 1, u2: 1, u3: 1 } }),
    );
    for (const u of after.compania) {
      const max = unitMaxPv(ctx, after, u.key);
      expect(u.pv).toBe(Math.min(max, 1 + Math.round(cfg.recompensaJefe.cura * max)));
    }
    expect(after.fase).toBe("botin");
  });
});

describe("TC-499 [alternativo] élites y jefes en los bordes", () => {
  it("TC-499 [alternativo] sin élites, el jefe de acto usa todo el catálogo con perfilBatalla y nombreBatalla", () => {
    const c = withConfig(ctx, (x) => (x.rivales.elites = []));
    const run0 = newRun(c, 3);
    const p = dep(enter(c, run0, jefeDe(run0, 1)));
    expect(p.rival.name).toBe(cfg.rivales.nombreBatalla);
    expect(p.rival.profileId).toBe(cfg.rivales.perfilBatalla);
  });

  it("TC-499 [alternativo] el núcleo del jefe final entra entero aunque supere el presupuesto", () => {
    const c = withConfig(ctx, (x) => {
      x.rivales.presupuestoBase = 1;
      x.rivales.presupuestoPorParada = 0;
    });
    const run0 = newRun(c, 3);
    const p = dep(enter(c, run0, jefeDe(run0, cfg.actos.length)));
    expect(p.rival.units.slice(0, cfg.rivales.jefeFinal.units.length)).toEqual(
      cfg.rivales.jefeFinal.units,
    );
    expect(p.rival.presupuesto).toBeLessThan(
      cfg.rivales.jefeFinal.units.reduce(
        (s, u) => s + (unitCost(c.catalog, u.unitId, u.rank) ?? 0),
        0,
      ),
    );
    evidence("TC-499", "nucleo-jefe-final.json", p.rival);
  });
});

describe("TC-500 modificadores de batalla", () => {
  const mod = (kind: string, test: (m: (typeof cfg.modificadores)[number]) => boolean) => {
    const m = cfg.modificadores.find((x) => x.efectos.some((e) => e.kind === kind) && test(x));
    if (!m) throw new Error(`sin modificador ${kind}`);
    return m;
  };
  const inBattle = (
    c: SendaCtx,
    modificador: string,
    f: (r: ReturnType<typeof clone>) => void = () => {},
  ) => {
    const run0 = newRun(c, 5);
    return enter(c, run0, anyStop(run0, 1, 1), (r) => {
      r.modificadorSiguiente = modificador;
      f(r);
    });
  };

  it("TC-500 el senda.json real trae los 5 modificadores", () => {
    expect(cfg.modificadores).toHaveLength(5);
  });

  it("TC-500 atributo: se suma a la afinidad de luz del bando indicado", () => {
    for (const m of cfg.modificadores.filter((x) => x.efectos.some((e) => e.kind === "atributo"))) {
      const run = inBattle(ctx, m.id);
      const p = dep(run);
      expect(p.modificador).toBe(m.id);
      for (const e of m.efectos) {
        if (e.kind !== "atributo") continue;
        const enCompania = Object.values(p.ajustes).every((xs) =>
          xs.some((a) => a.causa === "modificador" && a.attr === e.attr && a.delta === e.delta),
        );
        const enRival = p.ajustesRival.every((xs) =>
          xs.some((a) => a.causa === "modificador" && a.attr === e.attr),
        );
        expect(enCompania).toBe(e.bando !== "rival");
        expect(enRival).toBe(e.bando !== "compania");
      }
      // Los ajustes llevan a la vez la afinidad y el modificador: se suman.
      const b = toBattle(ctx, run);
      const setup = battleSetup(ctx, b);
      const u1 = setup.armies[0]?.units[0];
      const ajustes = p.ajustes.u1 ?? [];
      for (const attr of ["ATQ", "INI", "MOV"] as const) {
        const suma = ajustes.filter((a) => a.attr === attr).reduce((s, a) => s + a.delta, 0);
        expect(u1?.attrs?.[attr]).toBe(Math.max(1, unitAttrs(ctx, b, "u1")[attr] + suma));
      }
    }
  });

  it("TC-500 Barro no deja el movimiento por debajo de 1", () => {
    const barro = mod("atributo", (m) =>
      m.efectos.some((e) => e.kind === "atributo" && e.attr === "MOV" && e.delta < 0),
    );
    const b = toBattle(
      ctx,
      inBattle(ctx, barro.id, (r) => (r.compania[0].attrs.MOV = 1)),
    );
    expect(battleSetup(ctx, b).armies[0]?.units[0]?.attrs?.MOV).toBe(1);
  });

  it("TC-500 pvInicial: las unidades del bando indicado empiezan con esa fracción de sus PV", () => {
    const m = mod("pvInicial", () => true);
    const e = m.efectos.find((x) => x.kind === "pvInicial");
    if (e?.kind !== "pvInicial") throw new Error("sin pvInicial");
    const sin = battleSetup(
      ctx,
      toBattle(
        ctx,
        inBattle(ctx, "", (r) => (r.modificadorSiguiente = null)),
      ),
    );
    const con = battleSetup(ctx, toBattle(ctx, inBattle(ctx, m.id)));
    for (const [id, pv] of Object.entries(con.pvIniciales)) {
      const lado = id.startsWith("B") ? "rival" : "compania";
      const afecta = e.bando === "ambos" || e.bando === lado;
      if (sin.pvIniciales[id] !== undefined)
        expect(pv).toBe(
          afecta
            ? Math.max(1, Math.round((sin.pvIniciales[id] ?? 0) * e.factor))
            : sin.pvIniciales[id],
        );
    }
  });

  it("TC-500 refuerzo: el rival suma la unidad más barata del catálogo a ese rango", () => {
    const m = mod("refuerzo", () => true);
    const e = m.efectos.find((x) => x.kind === "refuerzo");
    if (e?.kind !== "refuerzo") throw new Error("sin refuerzo");
    const sin = dep(inBattle(ctx, "", (r) => (r.modificadorSiguiente = null)));
    const con = dep(inBattle(ctx, m.id));
    const barata = Object.keys(ctx.catalog.units).sort(
      (a, b) =>
        (unitCost(ctx.catalog, a, e.rank) ?? 0) - (unitCost(ctx.catalog, b, e.rank) ?? 0) ||
        a.localeCompare(b),
    )[0];
    expect(con.rival.units).toEqual([
      ...sin.rival.units,
      ...Array.from({ length: e.unidades }, () => ({ unitId: barata, rank: e.rank })),
    ]);
  });

  it("TC-500 con probModificador 1 las batallas llevan un modificador sorteado y los jefes no", () => {
    const c = withConfig(ctx, (x) => (x.generador.probModificador = 1));
    const run0 = newRun(c, 5);
    expect(dep(enter(c, run0, anyStop(run0, 1, 1))).modificador).not.toBeNull();
    expect(dep(enter(c, run0, jefeDe(run0, 1))).modificador).toBeNull();
    evidence(
      "TC-500",
      "modificadores.json",
      cfg.modificadores.map((m) => m.id),
    );
  });
});

describe("TC-503 peso nocturno de los rivales y reliquias de luz", () => {
  const at = (c: SendaCtx, reloj: number) => {
    const run0 = newRun(c, 8);
    const id = anyStop(run0, 1, 1);
    return enter(c, run0, id, (r) => {
      r.reloj = reloj - (r.paradas[id].entrada as number);
      r.ultimaAcampada = r.reloj;
    });
  };
  const franja = (luz: Luz) =>
    (cfg.reloj.franjas.find((f) => f.luz === luz)?.desde ?? 0) + 60 + 1440;

  it("TC-503 con peso muy alto, el rival de una batalla nocturna solo lleva unidades nocturnas; de día no cambia", () => {
    const alto = withConfig(ctx, (x) => {
      x.luz.pesoNocturnoRival = 1e9;
      x.rivales.presupuestoBase = 200; // que el candidato no caiga en el rival mínimo de las más baratas
    });
    const noche = dep(at(alto, franja("noche")));
    expect(noche.luz).toBe("noche");
    for (const u of noche.rival.units)
      expect(unitAffinity(alto, u.unitId).afinidad).toBe("nocturna");
    const uno = withConfig(ctx, (x) => {
      x.luz.pesoNocturnoRival = 1;
      x.rivales.presupuestoBase = 200;
    });
    expect(dep(at(alto, franja("dia"))).rival).toEqual(dep(at(uno, franja("dia"))).rival);
    evidence("TC-503", "peso-nocturno.json", { noche: noche.rival });
  });

  it("TC-503 «Farol» anula el ajuste negativo de una diurna de noche y no el positivo de día", () => {
    const farol = cfg.reliquias.lista.find((r) =>
      r.efectos.some((e) => e.kind === "sinPenaDeLuz" && e.afinidad === "diurna"),
    );
    const run = { ...newRun(ctx, 8, "guardia"), reliquias: [farol?.id ?? ""] };
    const sin = newRun(ctx, 8, "guardia");
    const attr = unitAffinity(ctx, run.compania[0]?.unitId ?? "").attr ?? "ATQ";
    expect(unitAttrs(ctx, run, "u1", "noche")[attr]).toBe(unitAttrs(ctx, run, "u1")[attr]);
    expect(unitAttrs(ctx, sin, "u1", "noche")[attr]).toBeLessThan(unitAttrs(ctx, sin, "u1")[attr]);
    expect(unitAttrs(ctx, run, "u1", "dia")[attr]).toBe(unitAttrs(ctx, sin, "u1", "dia")[attr]);
    expect(unitAttrs(ctx, run, "u1", "dia")[attr]).toBeGreaterThan(unitAttrs(ctx, run, "u1")[attr]);
  });

  it("TC-503 «Luna de sangre» sube el ataque rival solo de noche", () => {
    const luna = cfg.reliquias.lista.find((r) =>
      r.efectos.some((e) => e.kind === "atributo" && e.bando === "rival"),
    );
    const conLuna = (reloj: number) => {
      const run0 = newRun(ctx, 8);
      const id = anyStop(run0, 1, 1);
      return dep(
        enter(ctx, run0, id, (r) => {
          r.reloj = reloj - (r.paradas[id].entrada as number);
          r.ultimaAcampada = r.reloj;
          r.reliquias = [luna?.id];
        }),
      );
    };
    const n = conLuna(franja("noche"));
    const d = conLuna(franja("dia"));
    expect(lightAt(cfg, n.reloj)).toBe("noche");
    expect(
      n.ajustesRival.every((xs) =>
        xs.some((a) => a.causa === "reliquia" && a.attr === "ATQ" && a.delta > 0),
      ),
    ).toBe(true);
    expect(d.ajustesRival.every((xs) => xs.every((a) => a.causa !== "reliquia"))).toBe(true);
  });
});

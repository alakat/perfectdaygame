/**
 * TC-498 y TC-499 (HU-043, feliz y error): élites y jefes por plantilla (`elite_*`, `jefe1_*` y `jefe2_*` por familia
 * y `jefe_final`, ESP-010 §4.4). TC-500 (HU-043, feliz): modificadores de batalla. TC-503 (HU-047, feliz): reliquias de luz.
 * Números desde ctx.config.
 */
import { unitCost } from "@perfectday/protocol";
import { describe, expect, it } from "vitest";
import {
  battleSetup,
  lightAt,
  rivalCatalog,
  unitAffinity,
  unitAttrs,
  unitMaxPv,
  type Luz,
  type Parada,
  type Pendiente,
  type RunState,
  type SendaCtx,
} from "../src";
import { clockParts, dayLength } from "../src/clock";
import { rngFor } from "../src/rng";
import { act, fakeOutcome, ganarParada, newRun, resolve, toBattle, withConfig } from "./helpers";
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
const plantillaDe = (c: SendaCtx, p: Despliegue) =>
  c.config.rivales.plantillas.find((t) => t.id === p.rival.plantillaId);
/** Unidades del primer asalto sin los refuerzos del plazo (que van al final). */
const propias = (p: Despliegue) => {
  const units = p.rival.asaltos[0]?.units ?? [];
  return units.slice(0, units.length - p.rival.refuerzosPlazo);
};
/** Unidades del primer asalto tras el núcleo: de la cantera o, para llegar al mínimo, la unidad del recargo. */
const trasNucleo = (c: SendaCtx, p: Despliegue) => {
  const t = plantillaDe(c, p);
  const nucleo = t?.asaltos[0]?.nucleo ?? [];
  const cantera = [...(t?.asaltos[0]?.cantera ?? []), c.config.reloj.recargo.unidad];
  return { units: propias(p).slice(nucleo.length), cantera, nucleo };
};
/** Factor de escalado por día del rival de un despliegue (DEC-072). */
const escalado = (c: SendaCtx, p: Despliegue) =>
  1 + c.config.rivales.escaladoPorDia * (clockParts(c.config, p.reloj).dia - 1);
const maxRank = Math.max(...real.catalog.ranks.map((r) => r.rank));
/** Familias de jefe en orden de primera aparición, barajadas con la subsemilla «jefes» (Fisher-Yates). */
function familias(c: SendaCtx, seed: number): string[] {
  const out: string[] = [];
  for (const t of c.config.rivales.plantillas)
    if (t.tipo === "jefe" && t.familia !== undefined && !out.includes(t.familia))
      out.push(t.familia);
  const rand = rngFor(seed, "jefes");
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j] as string, out[i] as string];
  }
  return out;
}

describe("TC-498 élites y jefes", () => {
  it("TC-498 el ejército de una élite sale de una plantilla de élite: su cantera, su nombre, su perfil y su presupuesto", () => {
    const out: unknown[] = [];
    for (let seed = 1; seed <= 12; seed++) {
      const run0 = newRun(ctx, seed);
      const id = anyStop(run0, 1, 2);
      const run = enter(ctx, run0, id, (r) => (r.paradas[id].tipo = "elite"));
      const p = dep(run);
      const elite = plantillaDe(ctx, p);
      expect(elite?.tipo).toBe("elite");
      expect(p.rival.name).toBe(elite?.name);
      expect(p.rival.profileId).toBe(elite?.profileId);
      const resto = trasNucleo(ctx, p);
      expect(
        propias(p)
          .slice(0, resto.nucleo.length)
          .map((u) => u.unitId),
      ).toEqual(resto.nucleo.map((u) => u.unitId));
      for (const u of resto.units) expect(resto.cantera).toContain(u.unitId);
      const n = 2; // parada global de la etapa 2 del acto 1
      // DEC-125 (ola 7): con la curva por acto, base + porActo[0] + porEtapa × (etapa − 1).
      const esc = cfg.rivales.escalado;
      const base = esc
        ? cfg.rivales.presupuestoBase + (esc.porActo[0] ?? 0) + esc.porEtapa * (n - 1)
        : cfg.rivales.presupuestoBase + cfg.rivales.presupuestoPorParada * (n - 1);
      expect(p.rival.presupuesto).toBe(Math.round(base * (elite?.mult ?? 0) * escalado(ctx, p)));
      out.push(p.rival);
    }
    evidence("TC-498", "elites.json", out);
  });

  it("TC-498 los jefes de La Marca y El Paso salen de familias distintas (barajadas con «jefes») con rango ampliado; el jefe final cierra la senda", () => {
    const out: unknown[] = [];
    for (let seed = 1; seed <= 12; seed++) {
      const run0 = newRun(ctx, seed);
      const orden = familias(ctx, seed);
      const nombres: string[] = [];
      for (const acto of [1, 2]) {
        const p = dep(enter(ctx, run0, jefeDe(run0, acto)));
        const jefe = plantillaDe(ctx, p);
        expect(jefe?.tipo).toBe("jefe");
        expect(jefe?.familia).toBe(orden[(acto - 1) % orden.length]);
        expect(p.rival.name).toBe(jefe?.name);
        const tope = Math.min(
          (cfg.actos[acto - 1]?.rangoMaxRival ?? 0) + cfg.rivales.jefes.rangoExtra,
          maxRank,
        );
        for (const u of trasNucleo(ctx, p).units) {
          expect(trasNucleo(ctx, p).cantera).toContain(u.unitId);
        }
        for (const a of p.rival.asaltos)
          for (const u of a.units) expect(u.rank).toBeLessThanOrEqual(tope);
        expect(p.rival.asaltos).toHaveLength(2);
        nombres.push(jefe?.familia ?? "");
      }
      if (orden.length >= 2) expect(new Set(nombres).size).toBe(2);
      const fin = dep(enter(ctx, run0, jefeDe(run0, cfg.actos.length)));
      const final = plantillaDe(ctx, fin);
      expect(final?.tipo).toBe("jefeFinal");
      expect(fin.rival.name).toBe(final?.name);
      const nucleo = final?.asaltos[0]?.nucleo ?? [];
      expect(
        propias(fin)
          .slice(0, nucleo.length)
          .map((u) => u.unitId),
      ).toEqual(nucleo.map((u) => u.unitId));
      out.push({ seed, familias: nombres, final: fin.rival });
    }
    evidence("TC-498", "jefes.json", out);
  });

  it("TC-498 tras un jefe la compañía recupera recompensaJefe.cura", () => {
    const run0 = newRun(ctx, 3, "guardia", { plazas: 3 });
    const b = toBattle(ctx, enter(ctx, run0, jefeDe(run0, 1)));
    // Primer asalto con las tres a 1 PV (se arrastran); el segundo, sin cambiar sus PV.
    const after = ganarParada(
      ctx,
      resolve(ctx, b, fakeOutcome(ctx, b, { winner: "A", time: 50, pv: { u1: 1, u2: 1, u3: 1 } })),
    );
    for (const u of after.compania) {
      const max = unitMaxPv(ctx, after, u.key);
      expect(u.pv).toBe(Math.min(max, 1 + Math.round(cfg.recompensaJefe.cura * max)));
    }
    expect(after.fase).toBe("botin");
  });
});

describe("TC-499 [alternativo] élites y jefes en los bordes", () => {
  it("TC-499 [alternativo] sin plantillas de jefe, el jefe de acto se sortea entre las demás plantillas sin lanzar", () => {
    const c = withConfig(ctx, (x) => {
      x.rivales.plantillas = x.rivales.plantillas.filter(
        (t: { tipo: string }) => t.tipo !== "jefe",
      );
    });
    const run0 = newRun(c, 3);
    const p = dep(enter(c, run0, jefeDe(run0, 1)));
    const t = plantillaDe(c, p);
    expect(t).toBeDefined();
    expect(p.rival.name).toBe(t?.name);
    expect(p.rival.profileId).toBe(t?.profileId);
    expect(propias(p).length).toBeGreaterThan(0);
    evidence("TC-499", "jefe-sin-plantillas.json", p.rival);
  });

  it("TC-499 [alternativo] el núcleo del jefe final entra entero aunque supere el presupuesto", () => {
    const c = withConfig(ctx, (x) => {
      x.rivales.presupuestoBase = 1;
      x.rivales.presupuestoPorParada = 0;
      delete x.rivales.escalado; // ola 7: sin la curva por acto (DEC-125), el presupuesto es 1
    });
    const run0 = newRun(c, 3);
    const p = dep(enter(c, run0, jefeDe(run0, cfg.actos.length)));
    const final = plantillaDe(c, p);
    expect(final?.tipo).toBe("jefeFinal");
    const tope = Math.min(cfg.actos[cfg.actos.length - 1]?.rangoMaxRival ?? 1, maxRank);
    const nucleo = (final?.asaltos[0]?.nucleo ?? []).map((u) => ({
      unitId: u.unitId,
      rank: u.rank === 0 ? tope : u.rank,
    }));
    expect(nucleo.length).toBeGreaterThan(0);
    expect(
      propias(p)
        .slice(0, nucleo.length)
        .map((u) => ({ unitId: u.unitId, rank: u.rank })),
    ).toEqual(nucleo);
    expect(p.rival.presupuesto).toBeLessThan(
      nucleo.reduce((s, u) => s + (unitCost(rivalCatalog(c), u.unitId, u.rank) ?? 0), 0),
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

  it("TC-500 el senda.json real trae modificadores con ids distintos y de los tres tipos que se prueban", () => {
    const ids = cfg.modificadores.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const kind of ["atributo", "pvInicial", "refuerzo"])
      expect(cfg.modificadores.some((m) => m.efectos.some((e) => e.kind === kind))).toBe(true);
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

  it("TC-500 refuerzo: el rival suma la unidad del recargo (morralla) a ese rango", () => {
    const m = mod("refuerzo", () => true);
    const e = m.efectos.find((x) => x.kind === "refuerzo");
    if (e?.kind !== "refuerzo") throw new Error("sin refuerzo");
    const sin = dep(inBattle(ctx, "", (r) => (r.modificadorSiguiente = null)));
    const con = dep(inBattle(ctx, m.id));
    expect(con.rival.asaltos[0]?.units).toEqual([
      ...(sin.rival.asaltos[0]?.units ?? []),
      ...Array.from({ length: e.unidades }, () => ({
        unitId: cfg.reloj.recargo.unidad,
        rank: e.rank,
        sentencia: false,
      })),
    ]);
    expect(con.rival.avisos).toContain("refuerzos");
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

describe("TC-503 reliquias de luz", () => {
  /** Reloj a mitad de la franja con esa luz del día 2, leído de la configuración (tramos por franja y su orden). */
  const franja = (luz: Luz) => {
    const idx = cfg.reloj.franjas.findIndex((f) => f.luz === luz);
    return (
      dayLength(cfg) + idx * cfg.reloj.tramosPorFranja + Math.floor(cfg.reloj.tramosPorFranja / 2)
    );
  };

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
    expect(lightAt(cfg, d.reloj)).toBe("dia");
    expect(
      n.ajustesRival.every((xs) =>
        xs.some((a) => a.causa === "reliquia" && a.attr === "ATQ" && a.delta > 0),
      ),
    ).toBe(true);
    expect(d.ajustesRival.every((xs) => xs.every((a) => a.causa !== "reliquia"))).toBe(true);
    evidence("TC-503", "luna-de-sangre.json", { noche: n.ajustesRival, dia: d.ajustesRival });
  });
});

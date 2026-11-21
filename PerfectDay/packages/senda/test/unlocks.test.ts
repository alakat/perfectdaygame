/** TC-545 (HU-046, feliz) y TC-546 (HU-046, error): desbloqueos, `runUnlocks` y compañías desbloqueables. */
import type { DesbloqueoDef } from "@perfectday/content";
import { unitCost } from "@perfectday/protocol";
import { describe, expect, it } from "vitest";
import { createRun, runUnlocks, type RunState } from "../src";
import { randomRun, withConfig } from "./helpers";
import { clone, evidence, sendaCtx } from "./support";

const ctx = sendaCtx();
const cfg = ctx.config;

/** Id del desbloqueo que otorga algo concreto. */
const otorga = (f: (o: DesbloqueoDef["otorga"]) => boolean): string => {
  const d = cfg.desbloqueos.find((x) => f(x.otorga));
  if (!d) throw new Error("desbloqueo no encontrado");
  return d.id;
};
const compania = (id: string) => otorga((o) => o.kind === "compania" && o.id === id);
const ascension = (n: number) => otorga((o) => o.kind === "ascension" && o.nivel === n);
const bloqueadas = cfg.companias.filter((c) => c.desbloqueo !== undefined);

/** Una senda ganada (todas las batallas ganadas con resultados fabricados). */
function ganada(seed = 2, companyId = "guardia"): RunState {
  for (let s = seed; s < seed + 20; s++) {
    const r = randomRun(ctx, s, companyId, undefined, true);
    if (r.resultado === "victoria") return r;
  }
  throw new Error("sin victoria");
}

const log: Record<string, unknown> = {};

describe("TC-545 desbloqueos y compañías desbloqueables", () => {
  it("TC-545 las tres compañías desbloqueables existen y exigen su desbloqueo", () => {
    expect(bloqueadas.map((c) => c.id).sort()).toEqual(
      ["errantes", "noctambulos", "vieja_guardia"].sort(),
    );
    for (const c of bloqueadas) expect(c.desbloqueo).toBe(compania(c.id));
  });

  it("TC-545 createRun con el desbloqueo crea Los Errantes, La Vieja Guardia y Los Noctámbulos", () => {
    const out: Record<string, unknown> = {};
    for (const c of bloqueadas) {
      for (let seed = 1; seed <= 10; seed++) {
        const r = createRun(ctx, { seed, companyId: c.id, desbloqueos: [c.desbloqueo ?? ""] });
        if (!r.ok) throw new Error(r.code);
        expect(r.run.compania).toHaveLength(c.units.length);
        r.run.compania.forEach((u, i) => {
          const ref = c.units[i];
          expect(u.rank).toBe(ref?.rank);
          if (ref?.unitId !== "azar") expect(u.unitId).toBe(ref?.unitId);
          else expect(ctx.catalog.units[u.unitId]).toBeDefined();
        });
        // Al azar: nunca más de maxPorClase de una clase.
        const porClase: Record<string, number> = {};
        for (const u of r.run.compania) {
          const k = ctx.catalog.units[u.unitId]?.classId ?? "";
          porClase[k] = (porClase[k] ?? 0) + 1;
        }
        expect(Math.max(...Object.values(porClase))).toBeLessThanOrEqual(cfg.compania.maxPorClase);
        const coste = r.run.compania.reduce(
          (s, u) => s + (unitCost(ctx.catalog, u.unitId, u.rank) ?? 0),
          0,
        );
        expect(r.run.provisiones).toBe(Math.max(0, cfg.compania.provisionesBase - coste));
        if (seed === 1) out[c.id] = r.run.compania.map((u) => `${u.unitId}@${u.rank}`);
      }
    }
    log.companias = out;
  });

  it("TC-545 runUnlocks: terminar La Marca, vencer, vencer con batallas de noche o crepúsculo y estandarte", () => {
    const victoria = ganada();
    const ids = runUnlocks(ctx, victoria);
    // Los Noctámbulos (N2-11): al menos `minimo` batallas ganadas con una de sus luces.
    const hito = ctx.config.desbloqueos.find((d) => d.id === compania("noctambulos"))?.hito;
    const conLuces = hito?.kind === "victoria" ? hito.batallasConLuz : undefined;
    if (!conLuces) throw new Error("Los Noctámbulos sin batallasConLuz");
    const conNumero = (n: number): RunState => {
      const r = clone(victoria);
      let i = 0;
      for (const e of r.cronica) {
        if (e.tipo !== "batallaResuelta") continue;
        e.luz = i < n ? conLuces.luces[i % conLuces.luces.length] : "dia";
        i++;
      }
      return r as RunState;
    };
    // El mínimo del hito es un número de balance (§8.1): se fija en el test a lo que la senda de prueba alcanza.
    const batallas = victoria.cronica.filter((e) => e.tipo === "batallaResuelta").length;
    const minimo = Math.min(conLuces.minimo, batallas);
    if (minimo < 1) throw new Error("senda de prueba sin batallas");
    const ctxN = withConfig(ctx, (c) => {
      const d = c.desbloqueos.find((x: DesbloqueoDef) => x.id === compania("noctambulos"));
      d.hito.batallasConLuz.minimo = minimo;
    });
    const conDia = conNumero(minimo - 1);
    const sinDia = conNumero(minimo);
    expect(ids).toContain(compania("errantes"));
    expect(ids).toContain(compania("vieja_guardia"));
    expect(ids).toContain(ascension(1));
    expect(ids).toContain(otorga((o) => o.kind === "estandarte" && o.companyId === "guardia"));
    expect(ids).not.toContain(otorga((o) => o.kind === "estandarte" && o.companyId === "circulo"));
    expect(runUnlocks(ctxN, conDia)).not.toContain(compania("noctambulos"));
    expect(runUnlocks(ctxN, sinDia)).toContain(compania("noctambulos"));
    // Solo La Marca terminada (la senda sigue o se pierde después): solo Los Errantes.
    const jefe1 = victoria.cronica.findIndex(
      (e) => e.tipo === "batallaResuelta" && victoria.paradas[e.paradaId]?.tipo === "jefe",
    );
    const marca: RunState = {
      ...victoria,
      resultado: "derrota",
      fase: "fin",
      cronica: victoria.cronica.slice(0, jefe1 + 1),
    };
    expect(runUnlocks(ctx, marca)).toEqual([compania("errantes")]);
    log.runUnlocks = {
      victoria: ids,
      minimoFijado: minimo,
      sinDia: runUnlocks(ctxN, sinDia),
      conDia: runUnlocks(ctxN, conDia),
      soloMarca: runUnlocks(ctx, marca),
    };
  });

  it("TC-545 superar una ascensión desbloquea la siguiente", () => {
    const victoria = ganada();
    const out: Record<number, readonly string[]> = {};
    for (const a of cfg.ascensiones) {
      const ids = runUnlocks(ctx, { ...victoria, ascension: a.nivel });
      const siguiente = cfg.ascensiones.find((x) => x.nivel === a.nivel + 1);
      if (siguiente) expect(ids).toContain(ascension(siguiente.nivel));
      out[a.nivel] = ids;
    }
    expect(runUnlocks(ctx, victoria)).not.toContain(ascension(2));
    log.ascensiones = out;
    evidence("TC-545", "desbloqueos.json", log);
  });
});

describe("TC-546 [alternativo] compañías y ascensiones bloqueadas", () => {
  it("TC-546 [alternativo] COMPANIA_BLOQUEADA y ASCENSION_BLOQUEADA sin su desbloqueo", () => {
    const out: Record<string, string> = {};
    for (const c of bloqueadas) {
      const r = createRun(ctx, { seed: 1, companyId: c.id });
      expect(r.ok === false && r.code).toBe("COMPANIA_BLOQUEADA");
      const otra = createRun(ctx, { seed: 1, companyId: c.id, desbloqueos: [ascension(1)] });
      expect(otra.ok === false && otra.code).toBe("COMPANIA_BLOQUEADA");
      out[c.id] = r.ok ? "" : r.code;
    }
    for (const a of cfg.ascensiones) {
      const sin = createRun(ctx, { seed: 1, companyId: "guardia", ascension: a.nivel });
      expect(sin.ok === false && sin.code).toBe("ASCENSION_BLOQUEADA");
      const con = createRun(ctx, {
        seed: 1,
        companyId: "guardia",
        ascension: a.nivel,
        desbloqueos: [ascension(a.nivel)],
      });
      expect(con.ok).toBe(true);
      out[`ascension${a.nivel}`] = sin.ok ? "" : sin.code;
    }
    const todas = cfg.desbloqueos.map((d) => d.id);
    for (const n of [cfg.ascensiones.length + 1, -1, 1.5]) {
      const r = createRun(ctx, { seed: 1, companyId: "guardia", ascension: n, desbloqueos: todas });
      expect(r.ok === false && r.code).toBe("ASCENSION_BLOQUEADA");
    }
    expect(createRun(ctx, { seed: 1, companyId: "guardia", ascension: 0 }).ok).toBe(true);
    evidence("TC-546", "bloqueos.json", out);
  });

  it("TC-546 [alternativo] una derrota o un abandono antes del primer jefe no desbloquean nada", () => {
    const victoria = ganada();
    const primera = victoria.cronica.findIndex((e) => e.tipo === "batallaResuelta");
    for (const resultado of ["derrota", "abandono"] as const) {
      const r: RunState = {
        ...victoria,
        resultado,
        fase: "fin",
        cronica: victoria.cronica.slice(0, primera + 1),
      };
      expect(runUnlocks(ctx, r)).toEqual([]);
    }
    // Una derrota con La Marca terminada no da los hitos de victoria.
    const derrota: RunState = { ...victoria, resultado: "derrota" };
    expect(runUnlocks(ctx, derrota)).toEqual([compania("errantes")]);
  });
});

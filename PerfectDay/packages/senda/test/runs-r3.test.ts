/**
 * TC-550 (HU-046, feliz): catálogo derivado y guardado con enseñanzas. TC-551 (HU-043, feliz): sendas completas
 * al azar con enseñanzas y con ascensión 5.
 */
import { stableHash, type Luz } from "@perfectday/content";
import { describe, expect, it } from "vitest";
import {
  applyAction,
  battleSetup,
  createRun,
  legalActions,
  parseRun,
  playBattle,
  resolveBattle,
  rivalCatalog,
  runCatalog,
  serializeRun,
  validateRunCatalog,
  type RunState,
  type SendaCtx,
} from "../src";
import { mulberry32 } from "../src/rng";
import { newRun, toBattle, withConfig } from "./helpers";
import { clone, evidence, sendaCtx } from "./support";

const ctx = sendaCtx();
const deLuz = ctx.config.ensenanzas.deLuz;
const LUCES: readonly Luz[] = ["dia", "crepusculo", "noche"];

/** Senda en batalla con enseñanzas a medida: u1 con un arma de luz y un apoyo; u2 con un hechizo del catálogo. */
function conEnsenanzas(): RunState {
  const r = clone(toBattle(ctx, newRun(ctx, 8, "guardia")));
  const arma = deLuz.find((d) => d.tipo === "arma");
  const apoyo = deLuz.find((d) => d.tipo === "apoyo");
  const hechizo = Object.keys(ctx.catalog.spells).sort()[0];
  r.compania[0].ensenanzas = [
    { tipo: "arma", id: arma?.id },
    { tipo: "apoyo", id: apoyo?.id },
  ];
  r.compania[1].ensenanzas = [{ tipo: "hechizo", id: hechizo }];
  return r as RunState;
}

describe("TC-550 catálogo derivado en el guardado", () => {
  it("TC-550 ida y vuelta de serializeRun con enseñanzas; RunUnit.unitId sigue siendo el id base", () => {
    const run = conEnsenanzas();
    const back = parseRun(ctx, serializeRun(run));
    if (!back.ok) throw new Error(back.code);
    expect(back.run).toEqual(run);
    expect(stableHash(back.run)).toBe(stableHash(run));
    for (const u of back.run.compania) expect(ctx.catalog.units[u.unitId]).toBeDefined();
    // El catálogo reconstruido tras cargar es el mismo.
    const p = run.pendiente;
    if (p?.fase !== "batalla") throw new Error("sin batalla");
    expect(stableHash(battleSetup(ctx, back.run).catalog)).toBe(
      stableHash(battleSetup(ctx, run).catalog),
    );
  });

  it("TC-550 battleSetup().catalog pasa la validación con cada luz", () => {
    const out: Record<string, unknown> = {};
    for (const luz of LUCES) {
      const r = clone(conEnsenanzas());
      r.pendiente.luz = luz;
      const setup = battleSetup(ctx, r as RunState);
      expect(validateRunCatalog(setup.catalog)).toEqual({ ok: true });
      expect(setup.armies[0]?.units.map((u) => u.unitId)).toEqual(
        setup.armies[0]?.units.map((_, i) => {
          const key = setup.unidades[`A${i + 1}`] ?? "";
          const u = r.compania.find((x: { key: string }) => x.key === key);
          return u.ensenanzas.length > 0 ? `unit.senda_${key}` : u.unitId;
        }),
      );
      out[luz] = stableHash(setup.catalog);
    }
    evidence("TC-550", "catalogos.json", out);
  });

  it("TC-550 runCatalog es determinista y cambia con la luz cuando algo depende de ella", () => {
    const run = conEnsenanzas();
    const hashes: Record<string, string> = {};
    for (const luz of LUCES) {
      const a = stableHash(runCatalog(ctx, run, luz));
      expect(stableHash(runCatalog(ctx, clone(run), luz))).toBe(a);
      hashes[luz] = a;
    }
    expect(new Set(Object.values(hashes)).size).toBe(LUCES.length);
    // Sin enseñanzas, de día y en el crepúsculo no hay nada que dependa de la luz: el catálogo de rivales
    // (catálogo base + rivales.catalogo), el mismo objeto.
    // (Sin los apoyos de luz del catálogo de rivales, que sí dependen de la luz: TC-677.)
    const sinLuz = withConfig(ctx, (c) => (c.luz.apoyosDeLuz = {}));
    const sin = newRun(sinLuz, 8, "guardia");
    const rivales = rivalCatalog(sinLuz);
    expect(runCatalog(sinLuz, sin, "dia")).toBe(rivales);
    expect(runCatalog(sinLuz, sin, "crepusculo")).toBe(rivales);
    for (const id of Object.keys(ctx.config.rivales.catalogo.units))
      expect(rivales.units[id]).toBeDefined();
    for (const id of Object.keys(ctx.catalog.units)) expect(rivales.units[id]).toBeDefined();
    evidence("TC-550", "hashes-por-luz.json", hashes);
  });
});

/** Senda completa con acciones legales al azar (sin abandonar), validando el catálogo de cada batalla. */
function sendaAlAzar(
  c: SendaCtx,
  seed: number,
  input: { companyId: string; ascension?: number; desbloqueos?: readonly string[] },
) {
  const created = createRun(c, { seed, ...input });
  if (!created.ok) throw new Error(created.code);
  let run = created.run;
  const rand = mulberry32(seed * 104729 + 7);
  let batallas = 0;
  let derivados = 0;
  for (let guard = 0; guard < 3000 && run.fase !== "fin"; guard++) {
    if (run.fase === "batalla") {
      const setup = battleSetup(c, run);
      if (setup.catalog !== rivalCatalog(c)) {
        derivados++;
        const v = validateRunCatalog(setup.catalog);
        if (!v.ok) throw new Error(`catálogo derivado no válido: ${v.errors.join("; ")}`);
      }
      const r = resolveBattle(c, run, playBattle(c, setup));
      if (!r.ok) throw new Error(r.code);
      run = r.run;
      batallas++;
      continue;
    }
    const legales = legalActions(c, run).filter((a) => a.type !== "abandonar");
    // Si hay una enseñanza a mano, se elige la mitad de las veces: así las sendas aprenden.
    const ens = legales.filter(
      (a) =>
        (a.type === "comprar" && a.articuloId.startsWith("ensenanza.")) ||
        ((a.type === "elegirBotin" || a.type === "elegirOpcion") && a.opcionId === "ensenanza"),
    );
    const a =
      ens.length > 0 && rand() < 0.5
        ? ens[Math.floor(rand() * ens.length)]
        : legales[Math.floor(rand() * legales.length)];
    if (!a) throw new Error(`sin acciones legales en fase ${run.fase}`);
    const r = applyAction(c, run, a);
    if (!r.ok) throw new Error(`${JSON.stringify(a)} → ${r.code}`);
    run = r.run;
  }
  const aprendidas = run.cronica.filter((e) => e.tipo === "ensenanzaAprendida").length;
  return { run, batallas, derivados, aprendidas };
}

describe("TC-551 sendas completas con enseñanzas y con ascensión 5", () => {
  const libres = ctx.config.companias.filter((x) => x.desbloqueo === undefined).map((x) => x.id);
  const todas = ctx.config.desbloqueos.map((d) => d.id);
  const companias = ctx.config.companias.map((x) => x.id);

  it("TC-551 60 sendas al azar con enseñanzas terminan sin excepción", () => {
    const out: { seed: number; resultado: string; batallas: number; aprendidas: number }[] = [];
    for (let seed = 1; seed <= 60; seed++) {
      const companyId = libres[(seed - 1) % libres.length] ?? "guardia";
      const s = sendaAlAzar(ctx, seed, { companyId });
      expect(s.run.fase).toBe("fin");
      expect(["victoria", "derrota"]).toContain(s.run.resultado);
      out.push({
        seed,
        resultado: s.run.resultado,
        batallas: s.batallas,
        aprendidas: s.aprendidas,
      });
    }
    expect(out.some((x) => x.aprendidas > 0)).toBe(true);
    evidence("TC-551", "sendas-con-ensenanzas.json", {
      conEnsenanzas: out.filter((x) => x.aprendidas > 0).length,
      sendas: out,
    });
  }, 300_000);

  it("TC-551 20 sendas al azar con ascensión 5 (las seis compañías) terminan sin excepción", () => {
    const out: { seed: number; companyId: string; resultado: string; reloj: number }[] = [];
    for (let seed = 1; seed <= 20; seed++) {
      const companyId = companias[(seed - 1) % companias.length] ?? "guardia";
      const s = sendaAlAzar(ctx, seed, { companyId, ascension: 5, desbloqueos: todas });
      expect(s.run.fase).toBe("fin");
      expect(s.run.ascension).toBe(5);
      expect(["victoria", "derrota"]).toContain(s.run.resultado);
      out.push({ seed, companyId, resultado: s.run.resultado, reloj: s.run.reloj });
    }
    evidence("TC-551", "sendas-ascension-5.json", out);
  }, 300_000);
});

/**
 * Interfaz de combate de la ola 1 sobre las reglas «v2» (DEC-095, DEC-096; ESP-013). Este proyecto de Vitest fija
 * PD_REGLAS=v2. TC-1000: el pronóstico dice POR QUÉ el golpe es crítico. TC-1001: barra de vida con un solo tramo y
 * textos de una cifra. TC-1002: objetivos marcados como críticos al elegir un arma. TC-1003: el número flotante
 * distingue el crítico y su causa. La versión con bandas (v1) la cubren TC-967 y TC-968 en `test/`.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  applyAll,
  decide,
  initMatch,
  type DomainEvent,
  type MatchState,
} from "@perfectday/rules-core";
import { describe, expect, it } from "vitest";
import { feedbackFor } from "../src/game/feedback";
import {
  barrasPrevistas,
  cifraPrincipal,
  detalleDesglose,
  fraseDesglose,
  MAX_CAUSAS,
  objetivosCriticos,
  prevision,
  textoCritico,
  textoImporte,
  textoResultado,
  tramosBarra,
} from "../src/game/prevision";
import { loadContent } from "../src/game/setup";

const PROJECT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
function evidence(tc: string, name: string, content: unknown): void {
  const file = join(PROJECT, "tests/evidence", new Date().toISOString().slice(0, 10), tc, name);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(content, null, 2)}\n`);
}

const { catalog, map } = loadContent();

type Pieza = readonly [unit: string, pos: readonly [number, number]];

/** Partida con atributos base; la primera unidad de A queda activa. */
function partida(a: readonly Pieza[], b: readonly Pieza[]): MatchState {
  const lado = (ps: readonly Pieza[]) =>
    ps.map(([unitId, pos]) => {
      const u = catalog.units[unitId];
      if (!u) throw new Error(unitId);
      return { unitId, rank: 1, pos: [pos[0], pos[1]] as [number, number], attrs: u.baseAttrs };
    });
  const s = initMatch(
    catalog,
    map,
    [
      { side: "A", units: lado(a) },
      { side: "B", units: lado(b) },
    ],
    1,
  ).state;
  return turno(s, "A1");
}

function turno(st: MatchState, id: string): MatchState {
  return {
    ...st,
    stack: st.stack.filter((x) => !(x.kind === "activation" && x.unitId === id)),
    active: {
      unitId: id,
      startedAt: st.time,
      turnTime: 0,
      moved: false,
      chargeTries: 0,
      chargeSteps: 0,
    },
  };
}

/** El mismo estado con `id` envenenado (estado perjudicial del catálogo). */
function envenenado(st: MatchState, id: string): MatchState {
  const u = st.units[id];
  if (!u) throw new Error(id);
  return {
    ...st,
    units: {
      ...st.units,
      [id]: {
        ...u,
        states: [
          {
            instanceId: "s1",
            stateId: "state.poisoned",
            appliedAt: st.time,
            endsAt: st.time + 30,
            modifiers: [],
          },
        ],
      },
    },
  };
}

const golpe = (s: MatchState, actionId: string, target: readonly [number, number]) => {
  const p = prevision(s, catalog, { attackerId: "A1", actionId, target: [target[0], target[1]] });
  if (!p?.objetivo) throw new Error("sin previsión");
  return { p, g: p.objetivo };
};

describe("TC-1000 el pronóstico dice por qué el golpe es crítico (v2)", () => {
  it("TC-1000 sin condición no hay crítico y la frase no lo nombra", () => {
    expect(catalog.rules.reglas?.id).toBe("v2");
    const { g } = golpe(
      partida([["unit.soldier", [4, 5]]], [["unit.soldier", [4, 4]]]),
      "weapon.blade",
      [4, 4],
    );
    expect(g.criticoPor).toEqual([]);
    expect(g.criticoMotivos).toEqual([]);
    expect(textoCritico(g)).toBeNull();
    const f = fraseDesglose(g);
    expect(f.critico).toBeNull();
    expect(f.frase).not.toMatch(/Crítico/);
    expect(f.frase).toMatch(/^Espada 3 \+ tu Fuerza/);
  });

  it("TC-1000 objetivo envenenado: «Crítico: el objetivo está Envenenado»", () => {
    const base = partida([["unit.soldier", [4, 5]]], [["unit.soldier", [4, 4]]]);
    const normal = golpe(base, "weapon.blade", [4, 4]).g;
    const { g } = golpe(envenenado(base, "B1"), "weapon.blade", [4, 4]);
    expect(g.criticoPor).toEqual(["estado"]);
    expect(g.criticoMotivos[0]?.estados.map((e) => e.nombre)).toEqual(["Envenenado"]);
    expect(textoCritico(g)).toBe("Crítico: el objetivo está Envenenado");
    expect(g.min).toBe(g.max);
    expect(g.min).toBeGreaterThan(normal.min);
    const f = fraseDesglose(g);
    expect(f.frase.startsWith("Crítico: el objetivo está Envenenado · Espada 3")).toBe(true);
    expect(f.causas[0]?.clave).toBe("critico");
    expect(f.causas.length).toBeLessThanOrEqual(MAX_CAUSAS);
    // El detalle opcional dice el multiplicador sin probabilidad y la cifra final como resultado.
    const d = detalleDesglose(g.desglose);
    expect(d.some((l) => /^Crítico: ×/.test(l))).toBe(true);
    expect(d.at(-1)).toBe(`Resultado: ${g.min} PV`);
    expect(d.join("\n")).not.toMatch(/Suerte|Roce|%\)/);
    evidence("TC-1000", "critico-por-estado.json", { frase: f, detalle: d, golpe: g });
  });

  it("TC-1000 golpe con apoyo: «Crítico: te apoya <nombre>», sin repetir el apoyo como causa", () => {
    // El soldado de al lado da «Tormenta de espadas» (apoyo ofensivo) a la arquera que dispara.
    const s = partida(
      [
        ["unit.archer", [4, 6]],
        ["unit.soldier", [5, 6]],
      ],
      [["unit.soldier", [4, 4]]],
    );
    const { g } = golpe(s, "weapon.bow", [4, 4]);
    expect(g.criticoPor).toEqual(["apoyo"]);
    const quien = s.units.A2?.name;
    expect(textoCritico(g)).toBe(`Crítico: te apoya ${quien}`);
    const f = fraseDesglose(g);
    expect(f.causas.filter((c) => c.clave === "apoyo")).toEqual([]);
    expect(f.frase.startsWith(`Crítico: te apoya ${quien} · Arco`)).toBe(true);
    evidence("TC-1000", "critico-por-apoyo.json", f);
  });

  it("TC-1000 ataque preparado: «Crítico: ataque preparado» y la previsión es diferida", () => {
    const s = partida([["unit.goliath", [4, 5]]], [["unit.soldier", [4, 4]]]);
    const { p, g } = golpe(s, "weapon.axe", [4, 4]);
    expect(p.preparado?.ut).toBeGreaterThan(s.time);
    expect(g.criticoPor).toContain("preparado");
    expect(textoCritico(g)).toBe("Crítico: ataque preparado");
    expect(fraseDesglose(g).frase.startsWith("Crítico: ataque preparado · Hacha")).toBe(true);
    evidence("TC-1000", "critico-por-preparado.json", fraseDesglose(g));
  });

  it("TC-1000 un estado con nombre de sustantivo se dice con «sufre»", () => {
    const base = partida([["unit.soldier", [4, 5]]], [["unit.soldier", [4, 4]]]);
    const { g } = golpe(envenenado(base, "B1"), "weapon.blade", [4, 4]);
    const con = (nombre: string) =>
      textoCritico({
        ...g,
        criticoMotivos: [{ causa: "estado", estados: [{ stateId: "x", nombre }], apoyos: [] }],
      });
    expect(con("Veneno fuerte")).toBe("Crítico: el objetivo sufre Veneno fuerte");
    expect(con("En llamas")).toBe("Crítico: el objetivo está En llamas");
    expect(con("Lastre")).toBe("Crítico: el objetivo sufre Lastre");
    expect(textoCritico(g, "defensor")).toBe("Crítico: tu unidad está Envenenado");
  });
});

describe("TC-1001 barra de vida y textos de una sola cifra (v2)", () => {
  it("TC-1001 un golpe que no derriba: un tramo sólido, sin rayado, «Quita N PV» y «Lo deja en X PV»", () => {
    const { p, g } = golpe(
      partida([["unit.lancer", [4, 5]]], [["unit.soldier", [4, 4]]]),
      "weapon.spear",
      [4, 4],
    );
    expect(g.maxPv).toBe(60); // VIT 2 × 30 (DEC-096): la escala de PV, no la de daño
    expect(g.min).toBe(g.max);
    const t = tramosBarra(g);
    expect(t.unico).toBe(true);
    expect(t.posiblePv).toBe(0);
    expect(t.posible).toBe(0);
    expect(t.seguroPv).toBe(g.min);
    expect(t.queda + t.seguro).toBeCloseTo(1, 6);
    expect(t.letal).toBe("no");
    expect(textoImporte(g)).toBe(`Quita ${g.min} PV`);
    expect(textoResultado(g)).toBe(`Lo deja en ${g.pv - g.min} PV`);
    expect(cifraPrincipal(g)).toBe(String(g.min));
    for (const x of [textoImporte(g), textoResultado(g)])
      expect(x).not.toMatch(/entre|lo normal|–|Puede/);
    // Todas las barras previstas (objetivo y contraataque) van con un solo tramo.
    for (const b of barrasPrevistas(p)) expect(b.posiblePv).toBe(0);
    evidence("TC-1001", "barra-un-tramo.json", { tramos: t, barras: barrasPrevistas(p) });
  });

  it("TC-1001 un golpe que derriba: «Lo derriba» y marca letal segura", () => {
    const { g } = golpe(
      partida([["unit.assassin", [4, 5]]], [["unit.soldier", [4, 4]]]),
      "weapon.poisoned_knife",
      [4, 4],
    );
    const t = tramosBarra(g);
    expect(t.letal).toBe("seguro");
    expect(t.posiblePv).toBe(0);
    expect(textoResultado(g)).toBe("Lo derriba");
    evidence("TC-1001", "barra-letal.json", t);
  });

  it("TC-1001 un hechizo que puede fallar sigue rayado: el daño es fijo, pero el golpe no es seguro", () => {
    const { p, g } = golpe(
      partida([["unit.mage", [4, 6]]], [["unit.soldier", [4, 4]]]),
      "spell.magic_missile",
      [4, 4],
    );
    expect(g.min).toBe(g.max);
    expect(p.fallo?.probabilidad ?? 0).toBeGreaterThan(0);
    const t = tramosBarra(g);
    expect(t.seguroPv).toBe(0);
    expect(t.posiblePv).toBe(Math.min(g.min, g.pv));
    expect(textoImporte(g)).toBe(`Quita ${g.min} PV`);
  });
});

describe("TC-1002 objetivos que recibirían crítico al elegir un arma (v2)", () => {
  it("TC-1002 marca solo a los objetivos con condición y dice la causa", () => {
    const base = partida(
      [["unit.soldier", [4, 5]]],
      [
        ["unit.soldier", [4, 4]],
        ["unit.soldier", [3, 5]],
      ],
    );
    const celdas: [number, number][] = [
      [4, 4],
      [3, 5],
      [5, 5],
    ];
    expect(objetivosCriticos(base, catalog, "A1", "weapon.blade", celdas)).toEqual([]);
    const s = envenenado(base, "B2");
    const marcas = objetivosCriticos(s, catalog, "A1", "weapon.blade", celdas);
    expect(marcas).toEqual([
      {
        unitId: "B2",
        cell: [3, 5],
        causa: "estado",
        texto: "Crítico: el objetivo está Envenenado",
      },
    ]);
    evidence("TC-1002", "objetivos-criticos.json", marcas);
  });

  it("TC-1002 un arma preparada marca a todos sus objetivos", () => {
    const s = partida([["unit.goliath", [4, 5]]], [["unit.soldier", [4, 4]]]);
    const marcas = objetivosCriticos(s, catalog, "A1", "weapon.axe", [[4, 4]]);
    expect(marcas.map((m) => [m.unitId, m.causa])).toEqual([["B1", "preparado"]]);
  });
});

describe("TC-1003 el número flotante distingue el crítico y su causa (v2)", () => {
  it("TC-1003 golpe normal sin segunda línea; golpe crítico con «crítico · estado alterado»", () => {
    const s = partida([["unit.lancer", [4, 5]]], [["unit.goliath", [4, 4]]]);
    const ataque = (st: MatchState) => {
      const r = decide(
        st,
        { type: "Attack", unitId: "A1", actionId: "weapon.spear", target: [4, 4] },
        catalog,
      );
      if (!r.ok) throw new Error(r.reason);
      const e = r.events.find(
        (x): x is Extract<DomainEvent, { type: "AttackResolved" }> => x.type === "AttackResolved",
      );
      if (!e) throw new Error("sin golpe");
      return { e, tras: applyAll(st, r.events) };
    };
    const normal = feedbackFor(ataque(s).e);
    expect(normal?.kind).toBe("dano");
    expect(normal?.sub).toBeUndefined();
    const { e } = ataque(envenenado(s, "B1"));
    const fb = feedbackFor(e);
    expect(e.critBy).toEqual(["estado"]);
    expect(fb?.kind).toBe("critico");
    expect(fb?.text).toBe(`¡${e.damage}!`);
    expect(fb?.sub).toBe("crítico · estado alterado");
    expect(fb?.critBy).toEqual(["estado"]);
    evidence("TC-1003", "flotante-critico.json", { normal, critico: fb });
  });
});

/**
 * Previsión de golpes en el núcleo (DEC-095): TC-940 (propiedad frente al motor), TC-941 (desglose), TC-942
 * (contraataque y ejemplo de referencia), TC-943 (hechizos), TC-944 (ataque preparado), TC-945 (unidad no activa y
 * casilla hipotética), TC-946 (caminos de error) y TC-947 (amenazas sobre una casilla).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { Attrs, Catalog, Modifier } from "@perfectday/content";
import { describe, expect, it } from "vitest";
import type {
  Cell,
  DomainEvent,
  Intent,
  MatchState,
  PrevisionGolpe,
  StrikePreviewOk,
} from "../src";
import {
  advance,
  applyAll,
  attrLayers,
  createRng,
  decide,
  effectiveAttrs,
  explainAttr,
  initMatch,
  previewStrike,
  scriptedRng,
  threatsAt,
  toPv,
  unitAt,
} from "../src";
import { CATALOG, DMG_FIRE_BALL, DMG_MAGIC, HIT_SIMPLE, makeMap, SHAPES } from "./fixtures/catalog";
import { first, patchUnit, startTurn } from "./helpers";

const PROJECT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
function evidence(tc: string, name: string, content: unknown): void {
  const file = join(PROJECT, "tests/evidence", new Date().toISOString().slice(0, 10), tc, name);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(content, null, 2)}\n`);
}

/** Catálogo de fixture ampliado con lo que la previsión debe cubrir: daño plano, % de VIT y caída por distancia. */
const CAT: Catalog = {
  ...CATALOG,
  weapons: {
    ...CATALOG.weapons,
    "weapon.testFalloff": {
      id: "weapon.testFalloff",
      name: "Bomba de prueba",
      strength: 4,
      reach: { kind: "manhattan", min: 1, max: 3 },
      area: { kind: "square", min: 1, max: 2 },
      hit: { ...HIT_SIMPLE, distanceFalloff: 0.1 },
      damage: { ...DMG_FIRE_BALL, source: "FUE", defense: "RES" },
      preparationUt: 0,
    },
  },
  spells: {
    ...CATALOG.spells,
    "spell.testFlat": {
      id: "spell.testFlat",
      name: "Descarga de prueba",
      pmCost: 50,
      failChance: 0.2,
      reach: { kind: "manhattan", min: 1, max: 3 },
      effect: { kind: "flatDamage", target: "target", attr: "AM", coef: 0.5 },
      failEffect: { kind: "percentVitDamage", target: "self", percent: 10 },
    },
    "spell.testDrain": {
      id: "spell.testDrain",
      name: "Sangría de prueba",
      pmCost: 50,
      failChance: 0,
      reach: { kind: "manhattan", min: 1, max: 3 },
      effect: { kind: "percentVitDamage", target: "target", percent: 25 },
      failEffect: { kind: "none" },
    },
    "spell.testFire": {
      id: "spell.testFire",
      name: "Bola de fuego de prueba",
      pmCost: 100,
      failChance: 0.15,
      reach: { kind: "manhattan", min: 1, max: 3 },
      area: SHAPES.close,
      effect: {
        kind: "damage",
        hit: HIT_SIMPLE,
        damage: { ...DMG_MAGIC, critAt: 0.8, weakAt: 0.2, distanceFalloff: 1 },
        strength: 2,
      },
      failEffect: { kind: "none" },
    },
  },
  units: {
    ...CATALOG.units,
    "unit.testWizard": {
      id: "unit.testWizard",
      version: 1,
      name: "Hechicero de prueba",
      classId: "class.magician",
      baseAttrs: { ATQ: 2, DEF: 1, FUE: 2, RES: 1, INI: 1, VIT: 2, AM: 4, MOV: 3 },
      actions: ["spell.proyectilMagico", "spell.testFlat", "spell.testDrain", "spell.testFire"],
      baseCost: 20,
      description: "de prueba",
    },
    "unit.testBomber": {
      id: "unit.testBomber",
      version: 1,
      name: "Bombardero de prueba",
      classId: "class.archer",
      baseAttrs: { ATQ: 2, DEF: 1, FUE: 2, RES: 1, INI: 1, VIT: 2, AM: 1, MOV: 3 },
      actions: ["weapon.testFalloff", "weapon.cannon", "weapon.knife"],
      counterAction: "weapon.knife",
      baseCost: 20,
      description: "de prueba",
    },
  },
};

interface Spec {
  readonly unitId: string;
  readonly pos: Cell;
  readonly attrs?: Partial<Attrs>;
}

function partida(a: readonly Spec[], b: readonly Spec[], seed = 1): MatchState {
  const army = (side: "A" | "B", specs: readonly Spec[]) => ({
    side,
    units: specs.map((s) => {
      const def = CAT.units[s.unitId];
      if (!def) throw new Error(s.unitId);
      return { unitId: s.unitId, rank: 1, pos: s.pos, attrs: { ...def.baseAttrs, ...s.attrs } };
    }),
  });
  const { state } = initMatch(CAT, makeMap(9, 9), [army("A", a), army("B", b)], seed);
  return applyAll(state, advance(state, CAT));
}

/** Estado alterado de prueba sin sucesos en la pila (no caduca ni hace tick). */
function conEstado(state: MatchState, id: string, stateId: string, modifiers: Modifier[]) {
  const u = state.units[id];
  if (!u) throw new Error(id);
  return patchUnit(state, id, {
    states: [
      ...u.states,
      { instanceId: `st-${id}-${stateId}`, stateId, appliedAt: 0, endsAt: 100_000, modifiers },
    ],
  });
}

interface Observado {
  /** Variación de PV por unidad (éxito) y, aparte, la del efecto de fallo. */
  readonly delta: Map<string, number>;
  readonly deltaFallo: Map<string, number>;
  readonly contra: number | null;
  readonly muertas: Set<string>;
  readonly fallo: boolean;
  readonly pvFinal: Map<string, number>;
}

/** Resuelve la intención con el motor real; un ataque preparado se sigue hasta su impacto (los demás esperan). */
function resolver(state: MatchState, intent: Intent, seed: number): Observado | null {
  const s0 = { ...state, rng: createRng(seed) };
  const r = decide(s0, intent, CAT);
  if (!r.ok) return null;
  const events: DomainEvent[] = [...r.events];
  let s = applyAll(s0, r.events);
  if (r.events.some((e) => e.type === "PreparedAttackQueued")) {
    for (let i = 0; i < 200 && s.status === "playing"; i++) {
      const more = advance(s, CAT);
      s = applyAll(s, more);
      events.push(...more);
      if (more.some((e) => e.type === "PreparedAttackTriggered")) break;
      if (!s.active) break;
      const w = decide(s, { type: "Wait", unitId: s.active.unitId }, CAT);
      if (!w.ok) break;
      s = applyAll(s, w.events);
    }
  }
  const delta = new Map<string, number>();
  const deltaFallo = new Map<string, number>();
  const muertas = new Set<string>();
  let contra: number | null = null;
  const fallo = events.some((e) => e.type === "SpellFailed");
  for (const e of events) {
    if (e.type === "AttackResolved") delta.set(e.defenderId, e.damage);
    else if (e.type === "CounterAttackResolved") contra = e.damage;
    else if (e.type === "SpellEffectResolved")
      (e.failure ? deltaFallo : delta).set(e.targetId, e.damageDelta);
    else if (e.type === "UnitDied") muertas.add(e.unitId);
  }
  const pvFinal = new Map<string, number>();
  for (const id of s.unitOrder) {
    const u = s.units[id];
    if (u) pvFinal.set(id, Math.max(0, u.maxPv - u.damage));
  }
  return { delta, deltaFallo, contra, muertas, fallo, pvFinal };
}

interface Acumulado {
  n: number;
  suma: number;
  suma2: number;
  muertes: number;
}
const nuevo = (): Acumulado => ({ n: 0, suma: 0, suma2: 0, muertes: 0 });

/** |media empírica − esperado| dentro de 4,5 errores típicos más 1,5 PV (o 1 %) de holgura de la malla. */
function mediaCerca(a: Acumulado, esperado: number, donde: string): void {
  if (a.n < 30) return;
  const media = a.suma / a.n;
  const varianza = Math.max(0, a.suma2 / a.n - media * media);
  const tolerancia = 4.5 * Math.sqrt(varianza / a.n) + Math.max(1.5, 0.01 * Math.abs(esperado));
  expect(Math.abs(media - esperado), `${donde}: media ${media} vs ${esperado}`).toBeLessThanOrEqual(
    tolerancia,
  );
}

function probCerca(veces: number, n: number, p: number, donde: string): void {
  if (n < 30) return;
  const tolerancia = 4.5 * Math.sqrt(Math.max(p * (1 - p), 0.0025) / n) + 0.02;
  expect(Math.abs(veces / n - p), `${donde}: ${veces}/${n} vs ${p}`).toBeLessThanOrEqual(
    tolerancia,
  );
}

interface Cuenta {
  previsiones: number;
  resoluciones: number;
  golpes: number;
  contraataques: number;
  fallos: number;
  conApoyo: number;
  conEstado: number;
  conDistancia: number;
  hechizos: number;
  preparados: number;
}

/**
 * Comprueba una previsión contra `n` resoluciones reales: todo importe observado cae en [min, max], los PV
 * restantes en su banda, y medias y probabilidades se acercan a las previstas.
 */
function comprobar(
  previa: MatchState,
  jugable: MatchState,
  intent: Intent & { type: "Attack" | "Cast" },
  p: StrikePreviewOk,
  n: number,
  cuenta: Cuenta,
): void {
  const donde = `${intent.unitId} ${"actionId" in intent ? intent.actionId : intent.spellId} → ${intent.target.join(",")}`;
  const exito = new Map<string, PrevisionGolpe>();
  if (p.objetivo) exito.set(p.objetivo.unitId, p.objetivo);
  for (const o of p.otros) exito.set(o.unitId, o);
  const fallo = new Map((p.fallo?.efectos ?? []).map((o) => [o.unitId, o]));
  const acc = new Map<string, Acumulado>();
  const accContra = nuevo();
  let fallos = 0;
  let total = 0;
  for (let seed = 1; seed <= n; seed++) {
    const o = resolver(jugable, intent, seed * 7919 + 13);
    expect(o, `${donde}: el motor rechaza lo que la previsión acepta`).not.toBeNull();
    if (!o) return;
    total++;
    cuenta.resoluciones++;
    if (o.fallo) fallos++;
    const revisar = (deltas: Map<string, number>, entradas: Map<string, PrevisionGolpe>) => {
      for (const [id, d] of deltas) {
        const e = entradas.get(id);
        expect(e, `${donde}: ${id} recibe un efecto que la previsión no anuncia`).toBeDefined();
        if (!e) continue;
        const importe = Math.abs(d);
        expect(importe, `${donde}: ${id} mínimo`).toBeGreaterThanOrEqual(e.min);
        expect(importe, `${donde}: ${id} máximo`).toBeLessThanOrEqual(e.max);
        const pv = o.pvFinal.get(id) ?? -1;
        expect(pv, `${donde}: PV restantes de ${id}`).toBeGreaterThanOrEqual(e.pvRestantes.min);
        expect(pv, `${donde}: PV restantes de ${id}`).toBeLessThanOrEqual(e.pvRestantes.max);
        if (e.letal.seguro) expect(o.muertas.has(id), `${donde}: ${id} letal seguro`).toBe(true);
        if (!e.letal.posible) expect(o.muertas.has(id), `${donde}: ${id} no letal`).toBe(false);
        const a = acc.get(`${id}|${entradas === fallo ? "f" : "e"}`) ?? nuevo();
        a.n++;
        a.suma += importe;
        a.suma2 += importe * importe;
        if (o.muertas.has(id)) a.muertes++;
        acc.set(`${id}|${entradas === fallo ? "f" : "e"}`, a);
        cuenta.golpes++;
      }
    };
    revisar(o.delta, exito);
    revisar(o.deltaFallo, fallo);
    if (o.contra !== null) {
      const c = p.contraataque;
      expect(c, `${donde}: contraataque no previsto`).not.toBeNull();
      if (!c) continue;
      expect(o.contra).toBeGreaterThanOrEqual(c.min);
      expect(o.contra).toBeLessThanOrEqual(c.max);
      const pv = o.pvFinal.get(intent.unitId) ?? -1;
      expect(pv).toBeGreaterThanOrEqual(c.pvRestantes.min);
      expect(pv).toBeLessThanOrEqual(c.pvRestantes.max);
      accContra.n++;
      accContra.suma += o.contra;
      accContra.suma2 += o.contra * o.contra;
      if (o.muertas.has(intent.unitId)) accContra.muertes++;
      cuenta.contraataques++;
    }
  }
  for (const [k, a] of acc) {
    const [id = "", rama] = k.split("|");
    const e = (rama === "f" ? fallo : exito).get(id);
    if (!e) continue;
    mediaCerca(a, e.tipico.esperado, `${donde} ${id}`);
    probCerca(a.muertes, a.n, e.letal.probabilidad, `${donde} ${id} letal`);
    probCerca(a.n, total, e.probabilidad, `${donde} ${id} probabilidad`);
    expect(e.tipico.p10).toBeGreaterThanOrEqual(e.min);
    expect(e.tipico.p90).toBeLessThanOrEqual(e.max);
    expect(e.tipico.p10).toBeLessThanOrEqual(e.tipico.mediana);
    expect(e.tipico.mediana).toBeLessThanOrEqual(e.tipico.p90);
  }
  if (p.contraataque) {
    mediaCerca(accContra, p.contraataque.tipico.esperado, `${donde} contraataque`);
    probCerca(accContra.n, total, p.contraataque.probabilidad, `${donde} prob. contraataque`);
    probCerca(
      accContra.muertes,
      accContra.n,
      p.contraataque.letal.probabilidad,
      `${donde} contraataque letal`,
    );
  } else {
    expect(accContra.n, `${donde}: contraataques sin prever`).toBe(0);
  }
  if (p.fallo) probCerca(fallos, total, p.fallo.probabilidad, `${donde} fallo`);
  cuenta.fallos += fallos;
  cuenta.previsiones++;
  if (p.tipo === "hechizo") cuenta.hechizos++;
  if (p.preparado) cuenta.preparados++;
  const todos = [p.objetivo, ...p.otros, p.contraataque].filter((x) => x !== null);
  const claves = todos.flatMap((x) => x.desglose?.sumandos.map((s) => s.clave) ?? []);
  if (claves.includes("apoyo")) cuenta.conApoyo++;
  if (claves.includes("estado")) cuenta.conEstado++;
  if (claves.includes("distancia")) cuenta.conDistancia++;
  void previa;
}

/** Generador local determinista para montar escenas (no es el de la partida). */
function azar(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const UNIDADES = [
  "unit.soldier",
  "unit.lancer",
  "unit.archer",
  "unit.goliath",
  "unit.magician",
  "unit.assassin",
  "unit.druid",
  "unit.testMage",
  "unit.testDummy",
  "unit.testBanner",
  "unit.testWizard",
  "unit.testBomber",
];
const ESTADOS: [string, Modifier[]][] = [
  [
    "state.debil",
    [
      { attr: "FUE", add: -1 },
      { attr: "ATQ", mult: 0.5 },
    ],
  ],
  [
    "state.guardia",
    [
      { attr: "RES", add: 1 },
      { attr: "DEF", add: 2 },
    ],
  ],
  [
    "state.furia",
    [
      { attr: "FUE", add: 2 },
      { attr: "AM", mult: 1.5 },
    ],
  ],
];

/** Escena al azar: 4 unidades por bando apiñadas en el centro, con atributos, daño previo y estados variados. */
function escena(seed: number): MatchState {
  const r = azar(seed);
  const libres: Cell[] = [];
  for (let y = 2; y <= 6; y++) for (let x = 2; x <= 6; x++) libres.push([x, y]);
  const toma = (): Cell => libres.splice(Math.floor(r() * libres.length), 1)[0] ?? [0, 0];
  const spec = (): Spec => {
    const unitId = UNIDADES[Math.floor(r() * UNIDADES.length)] ?? "unit.soldier";
    const base = CAT.units[unitId]?.baseAttrs;
    const mas = (k: keyof Attrs) => (base?.[k] ?? 1) + Math.floor(r() * 3);
    return {
      unitId,
      pos: toma(),
      attrs: {
        ATQ: mas("ATQ"),
        DEF: mas("DEF"),
        FUE: mas("FUE"),
        RES: mas("RES"),
        VIT: mas("VIT"),
        AM: mas("AM"),
      },
    };
  };
  let s = partida([spec(), spec(), spec(), spec()], [spec(), spec(), spec(), spec()], seed);
  for (const id of s.unitOrder) {
    const u = s.units[id];
    if (!u) continue;
    if (r() < 0.4) s = patchUnit(s, id, { damage: Math.floor(r() * (u.maxPv - 1)) });
    if (r() < 0.35) {
      const e = ESTADOS[Math.floor(r() * ESTADOS.length)];
      if (e) s = conEstado(s, id, e[0], e[1]);
    }
  }
  return s;
}

describe("TC-940 la previsión acota al motor (propiedad)", () => {
  it("TC-940 en escenas al azar, lo que resuelve el motor cae siempre en [min, max] y las medias se acercan al valor esperado", () => {
    const cuenta: Cuenta = {
      previsiones: 0,
      resoluciones: 0,
      golpes: 0,
      contraataques: 0,
      fallos: 0,
      conApoyo: 0,
      conEstado: 0,
      conDistancia: 0,
      hechizos: 0,
      preparados: 0,
    };
    const ESCENAS = 24;
    for (let seed = 1; seed <= ESCENAS; seed++) {
      const s = escena(seed);
      for (const id of s.unitOrder) {
        const u = s.units[id];
        if (!u?.alive) continue;
        for (const actionId of CAT.units[u.unitId]?.actions ?? []) {
          const arma = CAT.weapons[actionId] !== undefined;
          // Objetivos: las casillas ocupadas (aliadas incluidas, por las áreas y la cura) que el motor acepte.
          let probados = 0;
          for (const tid of s.unitOrder) {
            if (probados >= 2) break;
            const t = s.units[tid];
            if (!t?.alive || tid === id) continue;
            const p = previewStrike(s, CAT, { attackerId: id, actionId, target: t.pos });
            if (!p.ok) continue;
            probados++;
            const jugable = startTurn(s, id, s.time + 1);
            const intent = arma
              ? ({ type: "Attack", unitId: id, actionId, target: t.pos } as const)
              : ({ type: "Cast", unitId: id, spellId: actionId, target: t.pos } as const);
            comprobar(s, jugable, intent, p, p.preparado ? 120 : 220, cuenta);
          }
        }
      }
    }
    evidence("TC-940", "propiedad.json", cuenta);
    expect(cuenta.previsiones).toBeGreaterThan(120);
    expect(cuenta.golpes).toBeGreaterThan(20_000);
    expect(cuenta.contraataques).toBeGreaterThan(500);
    expect(cuenta.conApoyo).toBeGreaterThan(10);
    expect(cuenta.conEstado).toBeGreaterThan(10);
    expect(cuenta.conDistancia).toBeGreaterThan(3);
    expect(cuenta.hechizos).toBeGreaterThan(10);
    expect(cuenta.preparados).toBeGreaterThan(3);
    expect(cuenta.fallos).toBeGreaterThan(50);
  });

  it("TC-940 las tiradas extremas del generador también quedan dentro", () => {
    const s = partida(
      [{ unitId: "unit.soldier", pos: [4, 4] }],
      [{ unitId: "unit.lancer", pos: [4, 5] }],
    );
    const p = previewStrike(s, CAT, {
      attackerId: "A1",
      actionId: "weapon.simpleBlade",
      targetId: "B1",
    });
    if (!p.ok || !p.objetivo) throw new Error("sin previsión");
    const jugable = startTurn(s, "A1", s.time + 1);
    const max = 4294967295 / 4294967296;
    const vistos: number[] = [];
    for (const r1 of [0, 1 / 4294967296, 0.5, max]) {
      for (const r2 of [1 / 4294967296, 0.05, 0.1, 0.5, 0.9, max]) {
        const r = decide(
          { ...jugable, rng: scriptedRng([r1, r2, 0.5, 0.5]) },
          { type: "Attack", unitId: "A1", actionId: "weapon.simpleBlade", target: [4, 5] },
          CAT,
        );
        if (!r.ok) throw new Error(r.reason);
        vistos.push(first(r.events, "AttackResolved").damage);
      }
    }
    expect(Math.min(...vistos)).toBe(p.objetivo.min);
    expect(Math.max(...vistos)).toBe(p.objetivo.max);
  });
});

describe("TC-941 desglose con origen", () => {
  it("TC-941 los sumandos reconstruyen el bruto y el impacto del motor, y el importe central", () => {
    let comprobados = 0;
    for (let seed = 20; seed < 32; seed++) {
      const s = escena(seed);
      for (const id of s.unitOrder) {
        const u = s.units[id];
        if (!u) continue;
        for (const actionId of CAT.units[u.unitId]?.actions ?? []) {
          const w = CAT.weapons[actionId];
          if (!w || w.preparationUt > 0) continue;
          for (const tid of s.unitOrder) {
            const t = s.units[tid];
            if (!t || t.side === u.side) continue;
            const p = previewStrike(s, CAT, { attackerId: id, actionId, targetId: tid });
            if (!p.ok || !p.objetivo?.desglose) continue;
            const d = p.objetivo.desglose;
            const suma = (parte: string) =>
              d.sumandos.filter((x) => x.parte === parte).reduce((a, x) => a + x.valor, 0);
            // El motor, con las tiradas centrales.
            const r = decide(
              { ...startTurn(s, id, s.time + 1), rng: scriptedRng(Array<number>(40).fill(0.5)) },
              { type: "Attack", unitId: id, actionId, target: t.pos },
              CAT,
            );
            if (!r.ok) throw new Error(r.reason);
            const e = r.events.find(
              (x) => x.type === "AttackResolved" && x.defenderId === tid,
            ) as Extract<DomainEvent, { type: "AttackResolved" }>;
            expect(d.formula).toBe("golpe");
            expect(suma("bruto")).toBeCloseTo(e.baseDamage, 9);
            expect(d.bruto).toBeCloseTo(e.baseDamage, 12);
            expect(suma("impacto")).toBeCloseTo(e.hitMod, 9);
            expect(d.impacto).toBeCloseTo(e.hitMod, 12);
            expect(d.central).toBe(e.damage);
            expect(toPv((d.bruto ?? 0) * (d.impacto ?? 0), d.escala)).toBe(e.damage);
            // La ventaja ATQ − DEF y su efecto en el multiplicador.
            expect(d.ventaja?.diferencia).toBeCloseTo(
              e.attacker[w.hit.attack] - e.defender[w.hit.defense],
              9,
            );
            expect(d.ventaja?.efecto).toBeCloseTo(
              w.hit.attrCoef * (e.attacker[w.hit.attack] - e.defender[w.hit.defense]),
              9,
            );
            expect(d.suerte?.min).toBeLessThanOrEqual(d.impacto ?? 0);
            expect(d.suerte?.max).toBeGreaterThanOrEqual(d.impacto ?? 0);
            comprobados++;
          }
        }
      }
    }
    expect(comprobados).toBeGreaterThan(60);
    evidence("TC-941", "reconstruccion.json", { comprobados });
  });

  it("TC-941 cada apoyo lleva la unidad que lo da; cada estado y cada ajuste externo, su nombre", () => {
    // Soldado A1 ataca; A2 (soldado, Tormenta de Espadas: ATQ +2) a su lado; B2 (lancero, Muro de escudos: DEF +2)
    // junto al defensor B1.
    let s = partida(
      [
        { unitId: "unit.soldier", pos: [4, 4] },
        { unitId: "unit.soldier", pos: [3, 4] },
      ],
      [
        { unitId: "unit.soldier", pos: [4, 5] },
        { unitId: "unit.lancer", pos: [4, 6] },
      ],
    );
    s = conEstado(s, "A1", "state.furia", [{ attr: "FUE", add: 2 }]);
    const p = previewStrike(s, CAT, {
      attackerId: "A1",
      actionId: "weapon.simpleBlade",
      targetId: "B1",
      fuentes: {
        attrs: {
          A1: [
            { attr: "FUE", delta: 1, causa: "reliquia", origen: "rel.yunque", nombre: "Yunque" },
          ],
        },
        catalogo: {
          A1: {
            "weapon.simpleBlade": {
              causa: "ensenanza",
              origen: "luz.hoja",
              nombre: "Hoja del alba",
            },
          },
        },
      },
    });
    if (!p.ok || !p.objetivo?.desglose) throw new Error("sin desglose");
    const d = p.objetivo.desglose;
    const por = (clave: string, parte: string) =>
      d.sumandos.filter((x) => x.clave === clave && x.parte === parte);
    expect(por("arma", "bruto")[0]).toMatchObject({
      valor: 3,
      origen: {
        tipo: "arma",
        id: "weapon.simpleBlade",
        procedencia: { causa: "ensenanza", origen: "luz.hoja" },
      },
    });
    // FUE 1 de la unidad = 0 de base + 1 de la reliquia; el estado suma 2.
    expect(por("atributo", "bruto").find((x) => x.lado === "atacante")?.valor).toBe(0);
    expect(por("ajuste", "bruto")[0]).toMatchObject({
      etiqueta: "Yunque",
      valor: 1,
      origen: { tipo: "ajuste", id: "rel.yunque", causa: "reliquia", unitId: "A1" },
    });
    expect(por("estado", "bruto")[0]).toMatchObject({
      valor: 2,
      attr: "FUE",
      origen: { tipo: "estado", id: "state.furia" },
    });
    expect(por("atributo", "bruto").find((x) => x.lado === "defensor")).toMatchObject({
      valor: -1,
      attr: "RES",
    });
    const apoyos = por("apoyo", "impacto");
    expect(apoyos).toHaveLength(2);
    expect(apoyos.find((x) => x.lado === "atacante")).toMatchObject({
      attr: "ATQ",
      origen: { tipo: "apoyo", id: "support.blader", unitId: "A2" },
    });
    expect(apoyos.find((x) => x.lado === "atacante")?.valor).toBeCloseTo(0.2, 12);
    expect(apoyos.find((x) => x.lado === "defensor")).toMatchObject({
      attr: "DEF",
      origen: { tipo: "apoyo", id: "support.shields", unitId: "B2" },
    });
    expect(apoyos.find((x) => x.lado === "defensor")?.valor).toBeCloseTo(-0.2, 12);
    expect(d.bruto).toBe(5); // 3 de la espada + FUE 3 − RES 1
    expect(d.impacto).toBeCloseTo(1, 12); // 1 + 0,1·(ATQ 4 − DEF 4)
    expect(d.critico).toEqual({ probabilidad: 0.1, multiplicador: 2 });
    expect(d.roce).toEqual({ probabilidad: 0.1, multiplicador: 0.5 });
    evidence("TC-941", "desglose-con-origen.json", p.objetivo);
  });

  it("TC-941 [alternativo] daño en el mínimo, caída por distancia y multiplicadores: la suma sigue cuadrando", () => {
    // Daga (fuerza 0) contra RES 6: el bruto se queda en el mínimo 1 y aparece el sumando «Daño mínimo».
    const s = partida(
      [{ unitId: "unit.archer", pos: [4, 4] }],
      [{ unitId: "unit.soldier", pos: [4, 5], attrs: { RES: 6 } }],
    );
    const p = previewStrike(s, CAT, { attackerId: "A1", actionId: "weapon.knife", targetId: "B1" });
    if (!p.ok || !p.objetivo?.desglose) throw new Error("sin desglose");
    const d = p.objetivo.desglose;
    const suelo = d.sumandos.find((x) => x.clave === "suelo" && x.parte === "bruto");
    expect(suelo?.valor).toBe(6); // 0 + FUE 1 − RES 6 = −5 → mínimo 1
    expect(d.bruto).toBe(1);
    expect(d.sumandos.filter((x) => x.parte === "bruto").reduce((a, x) => a + x.valor, 0)).toBe(1);

    // Área con caída por distancia: el vecino del objetivo lleva el sumando «distancia» en bruto e impacto.
    const b = partida(
      [{ unitId: "unit.testBomber", pos: [2, 4], attrs: { FUE: 4 } }],
      [
        { unitId: "unit.soldier", pos: [4, 4] },
        { unitId: "unit.soldier", pos: [5, 4] },
      ],
    );
    const q = previewStrike(b, CAT, {
      attackerId: "A1",
      actionId: "weapon.testFalloff",
      target: [4, 4],
    });
    if (!q.ok) throw new Error(q.reason);
    const lejos = q.otros.find((x) => x.unitId === "B2")?.desglose;
    const dist = lejos?.sumandos.filter((x) => x.clave === "distancia") ?? [];
    expect(dist.map((x) => x.parte).sort()).toEqual(["bruto", "impacto"]);
    expect(dist.find((x) => x.parte === "bruto")?.valor).toBe(-1);
    expect(dist.find((x) => x.parte === "impacto")?.valor).toBeCloseTo(-0.1, 12);
    expect(q.objetivo?.desglose?.sumandos.some((x) => x.clave === "distancia")).toBe(false);

    // explainAttr con multiplicadores y suelo en 0: las partes suman el atributo efectivo.
    let m = partida(
      [{ unitId: "unit.soldier", pos: [4, 4] }],
      [{ unitId: "unit.soldier", pos: [4, 5] }],
    );
    m = conEstado(m, "A1", "state.debil", [
      { attr: "ATQ", mult: 0.5 },
      { attr: "FUE", add: -5 },
    ]);
    const u = m.units.A1;
    if (!u) throw new Error("A1");
    const capas = attrLayers(m, CAT, u, "attack");
    const efectivos = effectiveAttrs(m, CAT, u, "attack");
    for (const attr of ["ATQ", "FUE", "DEF"] as const) {
      const partes = explainAttr(u.attrs, capas, attr);
      expect(partes.reduce((a, x) => a + x.delta, 0)).toBeCloseTo(efectivos[attr], 12);
    }
    expect(efectivos.FUE).toBe(0);
  });
});

describe("TC-942 contraataque y ejemplo de referencia", () => {
  it("TC-942 soldado con espada contra soldado, con un apoyo: cifras exactas", () => {
    const s = partida(
      [
        { unitId: "unit.soldier", pos: [4, 4] },
        { unitId: "unit.soldier", pos: [3, 4] },
      ],
      [{ unitId: "unit.soldier", pos: [4, 5] }],
    );
    const p = previewStrike(s, CAT, {
      attackerId: "A1",
      actionId: "weapon.simpleBlade",
      targetId: "B1",
    });
    if (!p.ok || !p.objetivo) throw new Error("sin previsión");
    const o = p.objetivo;
    // bruto 3 + 1 − 1 = 3; impacto 1 + 0,1·(4 − 2) = 1,2 ± 0,5; ×0,5 de roce y ×2 de crítico; 200 PV.
    expect(o).toMatchObject({ unitId: "B1", probabilidad: 1, pv: 200, maxPv: 200, cura: false });
    expect(o.min).toBe(105); // 3 · 0,7 · 0,5
    expect(o.max).toBe(1020); // 3 · 1,7 · 2
    expect(o.desglose?.central).toBe(360);
    expect(o.tipico.esperado).toBeCloseTo(378, 0);
    expect(o.tipico.p10).toBeGreaterThanOrEqual(200);
    expect(o.tipico.p90).toBeLessThanOrEqual(520);
    expect(o.letal).toEqual({
      probabilidad: expect.any(Number) as number,
      seguro: false,
      posible: true,
    });
    expect(o.letal.probabilidad).toBeGreaterThan(0.9);
    expect(o.pvRestantes.min).toBe(0);
    expect(o.pvRestantes.max).toBe(95);
    expect(o.critico).toBeCloseTo(0.1, 12);
    expect(o.roce).toBeCloseTo(0.1, 12);
    // Contraataque: solo si sobrevive; misma estructura, contra el atacante.
    const c = p.contraataque;
    expect(c).not.toBeNull();
    expect(c).toMatchObject({ unitId: "A1", atacanteId: "B1", actionId: "weapon.simpleBlade" });
    expect(c?.probabilidad).toBeCloseTo(1 - o.letal.probabilidad, 12);
    expect(c?.min).toBe(75); // 3 · 0,5 · 0,5 (sin apoyo: 1 + 0,1·(2 − 2))
    expect(c?.max).toBe(900);
    expect(p.costeUt).toBe(12);
    expect(p.muestras).toBe(400);
    expect(p.preparado).toBeNull();
    expect(p.fallo).toBeNull();
    evidence("TC-942", "soldado-vs-soldado-con-apoyo.json", p);
  });

  it("TC-942 [alternativo] sin arma de contraataque, fuera de su alcance o si muere seguro, no hay contraataque", () => {
    const s = partida(
      [{ unitId: "unit.archer", pos: [4, 4] }],
      [
        { unitId: "unit.soldier", pos: [4, 6] },
        { unitId: "unit.archer", pos: [4, 5] },
        { unitId: "unit.soldier", pos: [5, 4] },
      ],
    );
    const lejos = previewStrike(s, CAT, {
      attackerId: "A1",
      actionId: "weapon.simpleBow",
      targetId: "B1",
    });
    expect(lejos.ok && lejos.contraataque).toBeNull();
    const sinArma = previewStrike(s, CAT, {
      attackerId: "A1",
      actionId: "weapon.knife",
      targetId: "B2",
    });
    expect(sinArma.ok && sinArma.contraataque).toBeNull();
    const moribundo = patchUnit(s, "B3", { damage: 199 });
    const letal = previewStrike(moribundo, CAT, {
      attackerId: "A1",
      actionId: "weapon.knife",
      targetId: "B3",
    });
    if (!letal.ok || !letal.objetivo) throw new Error("sin previsión");
    expect(letal.objetivo.letal).toEqual({ probabilidad: 1, seguro: true, posible: true });
    expect(letal.objetivo.pvRestantes.max).toBe(0);
    expect(letal.contraataque).toBeNull();
  });

  it("TC-942 es pura y determinista: no altera el estado y repite el resultado", () => {
    const s = escena(3);
    const antes = JSON.stringify(s);
    const args = {
      attackerId: "A1",
      actionId: CAT.units[s.units.A1?.unitId ?? ""]?.actions[0] ?? "",
    };
    const t = s.unitOrder.find((id) => s.units[id]?.side === "B") ?? "B1";
    const a = previewStrike(s, CAT, { ...args, targetId: t });
    const b = previewStrike(s, CAT, { ...args, targetId: t });
    expect(a).toEqual(b);
    expect(JSON.stringify(s)).toBe(antes);
  });
});

describe("TC-943 hechizos", () => {
  const base = () =>
    partida(
      [
        { unitId: "unit.testWizard", pos: [4, 4] },
        { unitId: "unit.druid", pos: [3, 4] },
        { unitId: "unit.testMage", pos: [5, 4] },
      ],
      [
        { unitId: "unit.soldier", pos: [4, 6], attrs: { VIT: 4 } },
        { unitId: "unit.soldier", pos: [4, 7] },
      ],
    );

  it("TC-943 daño con fórmula: probabilidad de fallo, sin contraataque y desglose con AM", () => {
    const p = previewStrike(base(), CAT, {
      attackerId: "A1",
      actionId: "spell.proyectilMagico",
      targetId: "B1",
    });
    if (!p.ok || !p.objetivo) throw new Error("sin previsión");
    expect(p.tipo).toBe("hechizo");
    expect(p.fallo).toEqual({ probabilidad: 0.1, efectos: [] });
    expect(p.objetivo.probabilidad).toBeCloseTo(0.9, 12);
    expect(p.contraataque).toBeNull();
    const d = p.objetivo.desglose;
    expect(d?.formula).toBe("golpe");
    expect(d?.bruto).toBe(3); // AM 4 − AM 1
    expect(d?.critico?.probabilidad).toBe(0);
    expect(d?.sumandos.find((x) => x.clave === "arma")?.origen).toMatchObject({ tipo: "hechizo" });
    expect(p.objetivo.min).toBe(150); // 3 · 0,5
    expect(p.objetivo.max).toBe(450); // 3 · 1,5
    expect(p.costeUt).toBe(8);
  });

  it("TC-943 daño plano, % de VIT y efecto de fallo sobre el lanzador", () => {
    const s = base();
    const plano = previewStrike(s, CAT, {
      attackerId: "A1",
      actionId: "spell.testFlat",
      targetId: "B1",
    });
    if (!plano.ok || !plano.objetivo) throw new Error("sin previsión");
    expect(plano.objetivo).toMatchObject({ min: 200, max: 200, acierto: 1 });
    expect(plano.objetivo.tipico).toEqual({ p10: 200, p90: 200, mediana: 200, esperado: 200 });
    expect(plano.objetivo.probabilidad).toBeCloseTo(0.8, 12);
    expect(plano.objetivo.desglose).toMatchObject({ formula: "plano", central: 200 });
    expect(plano.objetivo.desglose?.sumandos[0]).toMatchObject({ parte: "plano", valor: 200 });
    expect(plano.fallo?.probabilidad).toBeCloseTo(0.2, 12);
    expect(plano.fallo?.efectos[0]).toMatchObject({ unitId: "A1", min: 20, max: 20 });
    expect(plano.fallo?.efectos[0]?.desglose?.formula).toBe("porcentajeVit");
    expect(plano.fallo?.efectos[0]?.probabilidad).toBeCloseTo(0.2, 12);

    const pct = previewStrike(s, CAT, {
      attackerId: "A1",
      actionId: "spell.testDrain",
      targetId: "B1",
    });
    if (!pct.ok || !pct.objetivo) throw new Error("sin previsión");
    expect(pct.objetivo).toMatchObject({ min: 100, max: 100, probabilidad: 1 });
    expect(pct.objetivo.pvRestantes).toMatchObject({ min: 300, max: 300 });
    expect(pct.objetivo.desglose?.formula).toBe("porcentajeVit");
    expect(pct.fallo?.probabilidad).toBe(0);
  });

  it("TC-943 cura: importes de PV recuperados, nunca letal, limitada al daño sufrido", () => {
    const s = patchUnit(base(), "A1", { damage: 60 });
    const p = previewStrike(s, CAT, { attackerId: "A2", actionId: "spell.cura", targetId: "A1" });
    if (!p.ok || !p.objetivo) throw new Error("sin previsión");
    expect(p.objetivo).toMatchObject({ cura: true, min: 60, max: 60, pv: 140, maxPv: 200 });
    expect(p.objetivo.pvRestantes).toMatchObject({ min: 200, max: 200 });
    expect(p.objetivo.letal).toEqual({ probabilidad: 0, seguro: false, posible: false });
    expect(p.objetivo.desglose?.formula).toBe("cura");
  });

  it("TC-943 [alternativo] área con fuego amigo, estado aplicado y muerte del lanzador al fallar", () => {
    const s = base();
    // Rayo de área centrado en el soldado B1: alcanza también a B2.
    const rayo = previewStrike(s, CAT, {
      attackerId: "A3",
      actionId: "spell.testBolt",
      targetId: "B1",
    });
    if (!rayo.ok) throw new Error(rayo.reason);
    expect(rayo.objetivo?.unitId).toBe("B1");
    expect(rayo.otros.map((x) => x.unitId)).toEqual(["B2"]);
    expect(rayo.fallo?.efectos.map((x) => x.unitId)).toEqual(["A3"]);
    // Pacto: aplica «Paralizado» al objetivo o mata al lanzador.
    const cerca = partida(
      [{ unitId: "unit.testMage", pos: [4, 4] }],
      [{ unitId: "unit.soldier", pos: [4, 5] }],
    );
    const pacto = previewStrike(cerca, CAT, {
      attackerId: "A1",
      actionId: "spell.testDoom",
      targetId: "B1",
    });
    if (!pacto.ok || !pacto.objetivo) throw new Error("sin previsión");
    expect(pacto.objetivo.estados).toEqual([
      { stateId: "state.paralyzed", nombre: "Paralizado", probabilidad: 1 },
    ]);
    expect(pacto.objetivo).toMatchObject({ min: 0, max: 0, acierto: 0 });
    expect(pacto.objetivo.probabilidad).toBeCloseTo(0.5, 12);
    expect(pacto.objetivo.desglose?.formula).toBe("estado");
    expect(pacto.fallo?.efectos[0]).toMatchObject({ unitId: "A1", min: 200, max: 200 });
    expect(pacto.fallo?.efectos[0]?.letal.seguro).toBe(true);
    expect(pacto.fallo?.efectos[0]?.desglose?.formula).toBe("muerte");
    // Arma con estado: lo recibe siempre que sobreviva.
    const veneno = partida(
      [{ unitId: "unit.assassin", pos: [4, 4] }],
      [{ unitId: "unit.goliath", pos: [4, 5], attrs: { VIT: 12 } }],
    );
    const daga = previewStrike(veneno, CAT, {
      attackerId: "A1",
      actionId: "weapon.poisonedKnife",
      targetId: "B1",
    });
    expect(daga.ok && daga.objetivo?.estados).toEqual([
      { stateId: "state.poisoned", nombre: "Envenenado", probabilidad: 1 },
    ]);
  });
});

describe("TC-944 ataque preparado", () => {
  it("TC-944 da la UT de impacto y la previsión del golpe diferido, que coincide con el motor", () => {
    let s = partida(
      [{ unitId: "unit.goliath", pos: [4, 4] }],
      [{ unitId: "unit.soldier", pos: [4, 5], attrs: { VIT: 9 } }],
    );
    s = startTurn(s, "A1", 5);
    const p = previewStrike(s, CAT, { attackerId: "A1", actionId: "weapon.axe", targetId: "B1" });
    if (!p.ok || !p.objetivo) throw new Error("sin previsión");
    expect(p.preparado).toEqual({ ut: 5 + 8 });
    expect(p.costeUt).toBe(12 + 8);
    expect(p.proximaUt).toBe(5 + 20);
    // Hacha: bruto max(1, 2·2 + 4 − 1) = 7; impacto 1 + 0,1·(1 − 2) = 0,9 ± 0,5; roce ×0,1 y crítico ×4.
    expect(p.objetivo.desglose?.bruto).toBe(7);
    expect(p.objetivo.min).toBe(28);
    expect(p.objetivo.max).toBe(3920);
    expect(p.contraataque?.unitId).toBe("A1");
    // El motor, con la tirada central: el mismo golpe.
    const o = resolver(
      { ...s, rng: scriptedRng(Array<number>(40).fill(0.5)) },
      {
        type: "Attack",
        unitId: "A1",
        actionId: "weapon.axe",
        target: [4, 5],
      },
      1,
    );
    expect(o).not.toBeNull();
    const cuenta: Cuenta = {
      previsiones: 0,
      resoluciones: 0,
      golpes: 0,
      contraataques: 0,
      fallos: 0,
      conApoyo: 0,
      conEstado: 0,
      conDistancia: 0,
      hechizos: 0,
      preparados: 0,
    };
    comprobar(
      s,
      s,
      { type: "Attack", unitId: "A1", actionId: "weapon.axe", target: [4, 5] },
      p,
      400,
      cuenta,
    );
    expect(cuenta.golpes).toBe(400);
    evidence("TC-944", "hacha-preparada.json", p);
  });
});

describe("TC-945 cualquier unidad y casilla hipotética", () => {
  it("TC-945 una unidad que no tiene la activación da la misma previsión que cuando la tiene", () => {
    const s = partida(
      [
        { unitId: "unit.soldier", pos: [4, 4] },
        { unitId: "unit.lancer", pos: [3, 4] },
      ],
      [
        { unitId: "unit.assassin", pos: [4, 5] },
        { unitId: "unit.soldier", pos: [5, 4] },
      ],
    );
    expect(s.active?.unitId).not.toBe("B2");
    const pide = { attackerId: "B2", actionId: "weapon.simpleBlade", targetId: "A1" } as const;
    const sinTurno = previewStrike(s, CAT, pide);
    const ut = s.stack.find((a) => a.kind === "activation" && a.unitId === "B2")?.ut ?? 0;
    const conTurno = previewStrike(startTurn(s, "B2", ut), CAT, pide);
    if (!sinTurno.ok || !conTurno.ok) throw new Error("sin previsión");
    expect(sinTurno).toEqual(conTurno);
    expect(sinTurno.proximaUt).toBe(ut + 12);
    // Las rivales también: el desglose recoge el apoyo defensivo del lancero A2 sobre A1.
    expect(
      sinTurno.objetivo?.desglose?.sumandos.find((x) => x.clave === "apoyo")?.origen,
    ).toMatchObject({ id: "support.shields", unitId: "A2" });
  });

  it("TC-945 con `from`, la previsión es la de la unidad ya colocada en esa casilla (apoyos y alcance incluidos)", () => {
    const s = partida(
      [
        { unitId: "unit.archer", pos: [1, 1] },
        { unitId: "unit.soldier", pos: [4, 2] },
      ],
      [{ unitId: "unit.lancer", pos: [4, 5] }],
    );
    const pide = { attackerId: "A1", actionId: "weapon.simpleBow", targetId: "B1" } as const;
    const lejos = previewStrike(s, CAT, pide);
    expect(lejos).toMatchObject({ ok: false, reason: "FUERA_DE_ALCANCE" });
    const desde = previewStrike(s, CAT, { ...pide, from: [4, 3] });
    const movida = previewStrike(patchUnit(s, "A1", { pos: [4, 3] }), CAT, pide);
    if (!desde.ok || !movida.ok) throw new Error("sin previsión");
    expect(desde).toEqual(movida);
    expect(desde.from).toEqual([4, 3]);
    // En (4,3) la cubre la Tormenta de Espadas del soldado A2: aparece en el desglose.
    expect(desde.objetivo?.desglose?.sumandos.some((x) => x.clave === "apoyo")).toBe(true);
    const sinApoyo = previewStrike(s, CAT, { ...pide, from: [6, 5] });
    if (!sinApoyo.ok) throw new Error("sin previsión");
    expect(sinApoyo.objetivo?.desglose?.sumandos.some((x) => x.clave === "apoyo")).toBe(false);
    expect(desde.objetivo?.tipico.esperado).toBeGreaterThan(
      sinApoyo.objetivo?.tipico.esperado ?? 0,
    );
    // Y el motor, con la unidad movida de verdad, cae dentro.
    const cuenta: Cuenta = {
      previsiones: 0,
      resoluciones: 0,
      golpes: 0,
      contraataques: 0,
      fallos: 0,
      conApoyo: 0,
      conEstado: 0,
      conDistancia: 0,
      hechizos: 0,
      preparados: 0,
    };
    comprobar(
      s,
      startTurn(patchUnit(s, "A1", { pos: [4, 3] }), "A1", s.time + 1),
      { type: "Attack", unitId: "A1", actionId: "weapon.simpleBow", target: [4, 5] },
      desde,
      300,
      cuenta,
    );
    expect(cuenta.golpes).toBe(300);
  });
});

describe("TC-946 previsión: caminos de error", () => {
  it("TC-946 [error] devuelve el motivo del motor en vez de una previsión", () => {
    const s = partida(
      [
        { unitId: "unit.soldier", pos: [4, 4] },
        { unitId: "unit.testWizard", pos: [3, 4] },
      ],
      [
        { unitId: "unit.soldier", pos: [4, 5] },
        { unitId: "unit.soldier", pos: [8, 8] },
      ],
    );
    const motivo = (i: Parameters<typeof previewStrike>[2], st = s) => {
      const p = previewStrike(st, CAT, i);
      return p.ok ? "ok" : p.reason;
    };
    const espada = { attackerId: "A1", actionId: "weapon.simpleBlade" };
    expect(motivo({ ...espada, targetId: "B1" })).toBe("ok");
    expect(motivo({ ...espada, attackerId: "Z9", targetId: "B1" })).toBe("UNIDAD_INEXISTENTE");
    expect(motivo({ ...espada, actionId: "weapon.nada", targetId: "B1" })).toBe("ACCION_INVALIDA");
    expect(motivo({ ...espada, actionId: "weapon.simpleBow", targetId: "B1" })).toBe(
      "ACCION_INVALIDA",
    );
    expect(motivo({ ...espada, targetId: "B2" })).toBe("FUERA_DE_ALCANCE");
    expect(motivo({ ...espada, targetId: "A2" })).toBe("OBJETIVO_INVALIDO");
    expect(motivo({ ...espada, targetId: "B7" })).toBe("OBJETIVO_INVALIDO");
    expect(motivo({ ...espada })).toBe("OBJETIVO_INVALIDO");
    expect(motivo({ ...espada, target: [4, 3] })).toBe("OBJETIVO_INVALIDO");
    expect(motivo({ ...espada, target: [40, 3] })).toBe("FUERA_DEL_CAMPO");
    expect(motivo({ ...espada, targetId: "B1", from: [3, 4] })).toBe("CASILLA_OCUPADA");
    expect(motivo({ ...espada, targetId: "B1", from: [-1, 4] })).toBe("FUERA_DEL_CAMPO");
    const sinPm = patchUnit(s, "A2", { pm: 10 });
    expect(motivo({ attackerId: "A2", actionId: "spell.testDrain", targetId: "B1" }, sinPm)).toBe(
      "PM_INSUFICIENTES",
    );
    const muerta = patchUnit(s, "B1", { alive: false });
    expect(motivo({ ...espada, targetId: "B1" }, muerta)).toBe("OBJETIVO_INVALIDO");
    expect(motivo({ ...espada, targetId: "B1" }, { ...s, status: "ended" })).toBe(
      "PARTIDA_TERMINADA",
    );
  });
});

describe("TC-947 amenazas sobre una casilla", () => {
  const s0 = () =>
    partida(
      [{ unitId: "unit.soldier", pos: [4, 4] }],
      [
        { unitId: "unit.soldier", pos: [4, 5], attrs: { INI: 3 } }, // B1: adyacente
        { unitId: "unit.archer", pos: [4, 7], attrs: { INI: 1 } }, // B2: a distancia 3
        { unitId: "unit.goliath", pos: [8, 8] }, // B3: lejos
        { unitId: "unit.testWizard", pos: [1, 4], attrs: { INI: 0 } }, // B4: hechizos a distancia 3
        { unitId: "unit.druid", pos: [4, 3] }, // B5: solo cura y daga
      ],
    );

  it("TC-947 dice quién llega a la casilla, con qué acción, desde dónde y en qué UT", () => {
    const s = s0();
    const ts = threatsAt(s, CAT, [4, 4]);
    const de = (id: string) => ts.filter((t) => t.unitId === id);
    const utDe = (id: string) =>
      s.active?.unitId === id
        ? s.time
        : (s.stack.find((a) => a.kind === "activation" && a.unitId === id)?.ut ?? -1);
    // B1: su espada llega ya.
    expect(de("B1")).toEqual([
      {
        unitId: "B1",
        actionId: "weapon.simpleBlade",
        tipo: "arma",
        ut: utDe("B1"),
        utImpacto: utDe("B1"),
        ahora: true,
        desde: [4, 5],
        apunta: [4, 4],
        porArea: false,
        enCola: false,
      },
    ]);
    // B2: el arco llega ya (distancia 3); la daga, solo si se mueve.
    expect(de("B2").find((t) => t.actionId === "weapon.simpleBow")).toMatchObject({ ahora: true });
    const daga = de("B2").find((t) => t.actionId === "weapon.knife");
    expect(daga?.ahora).toBe(false);
    // B3: ni moviéndose llega con el hacha.
    expect(de("B3")).toEqual([]);
    // B4: sus hechizos de daño, no la cura del druida B5 (que sí amenaza con la daga).
    expect(
      de("B4")
        .map((t) => t.actionId)
        .sort(),
    ).toEqual(["spell.proyectilMagico", "spell.testDrain", "spell.testFire", "spell.testFlat"]);
    expect(de("B4").every((t) => t.tipo === "hechizo" && t.ahora)).toBe(true);
    expect(de("B5").map((t) => t.actionId)).toEqual(["weapon.knife"]);
    // Ordenadas por la UT en la que actúan; ninguna del bando amenazado.
    expect(ts.map((t) => t.ut)).toEqual([...ts.map((t) => t.ut)].sort((a, b) => a - b));
    expect(ts.some((t) => t.unitId.startsWith("A"))).toBe(false);
    // Cada amenaza es un golpe que la previsión acepta desde `desde`.
    for (const t of ts) {
      const p = previewStrike(s, CAT, {
        attackerId: t.unitId,
        actionId: t.actionId,
        target: t.apunta,
        from: t.desde,
        desglose: false,
      });
      expect(p.ok, `${t.unitId} ${t.actionId}`).toBe(true);
      if (p.ok) expect([p.objetivo, ...p.otros].some((x) => x?.unitId === "A1")).toBe(true);
    }
    evidence("TC-947", "amenazas.json", ts);
  });

  it("TC-947 [alternativo] sin movimiento, sin PM, por área, casilla vacía y ataque preparado en cola", () => {
    const s = s0();
    const quietas = threatsAt(s, CAT, [4, 4], { conMovimiento: false });
    expect(quietas.every((t) => t.ahora)).toBe(true);
    expect(quietas.some((t) => t.unitId === "B2" && t.actionId === "weapon.knife")).toBe(false);
    // Sin PM no hay hechizos.
    const seca = threatsAt(patchUnit(s, "B4", { pm: 0 }), CAT, [4, 4]);
    expect(seca.some((t) => t.unitId === "B4")).toBe(false);
    // Casilla vacía: hay que decir a qué bando se amenaza (por defecto, el de la unidad activa).
    expect(threatsAt(s, CAT, [5, 4], { side: "A" }).some((t) => t.unitId === "B1")).toBe(true);
    expect(threatsAt(s, CAT, [5, 4], { side: "B" }).every((t) => t.unitId.startsWith("A"))).toBe(
      true,
    );
    expect(threatsAt(s, CAT, [40, 4])).toEqual([]);
    expect(threatsAt({ ...s, status: "ended" }, CAT, [4, 4])).toEqual([]);
    // Por área: la bola de fuego de B4 llega a (5,4) apuntando a una casilla vecina.
    const area = threatsAt(s, CAT, [5, 4], { side: "A", conMovimiento: false }).find(
      (t) => t.actionId === "spell.testFire",
    );
    expect(area).toMatchObject({ porArea: true, ahora: true });
    // Ataque preparado ya en la pila contra A1, y el que prepararía B3 si estuviera al lado.
    let g = partida(
      [{ unitId: "unit.soldier", pos: [4, 4], attrs: { VIT: 9 } }],
      [{ unitId: "unit.goliath", pos: [4, 5] }],
    );
    g = startTurn(g, "B1", 3);
    const previsto = threatsAt(g, CAT, [4, 4]).find((t) => t.actionId === "weapon.axe");
    expect(previsto).toMatchObject({ ut: 3, utImpacto: 3 + 8, enCola: false });
    const r = decide(
      g,
      { type: "Attack", unitId: "B1", actionId: "weapon.axe", target: [4, 4] },
      CAT,
    );
    if (!r.ok) throw new Error(r.reason);
    const cola = threatsAt(applyAll(g, r.events), CAT, [4, 4]).filter((t) => t.enCola);
    expect(cola).toEqual([
      {
        unitId: "B1",
        actionId: "weapon.axe",
        tipo: "arma",
        ut: 11,
        utImpacto: 11,
        ahora: true,
        desde: [4, 5],
        apunta: [4, 4],
        porArea: false,
        enCola: true,
      },
    ]);
    expect(unitAt(g, [4, 4])?.id).toBe("A1");
  });
});

/**
 * Métricas de batalla de R2 (BRIEF-S §5, S2-02; ESP-010 §8.3). TC-754 (feliz): unidades y coste de cada bando, golpes
 * por baja, bajas de un solo golpe y bando de la primera baja, sobre asaltos construidos a mano. TC-755 (feliz):
 * «Sentencia»: batallas con portadora, muertes por Sentencia y derrotas en las que causó la primera baja. REQ-082.
 */
import type { DomainEvent } from "@perfectday/rules-core";
import { unitCost } from "@perfectday/protocol";
import { describe, expect, it } from "vitest";
import {
  POLITICAS,
  costesDeAsalto,
  metricasDeCombate,
  rivalCatalog,
  runSenda,
  type Politica,
  type RunState,
} from "../src";
import { act, newRun, strike } from "./helpers";
import { evidence, sendaCtx } from "./support";

const ctx = sendaCtx();
const SENTENCIA = ctx.config.rivales.sentencia.spellId;

/** Golpe con daño de `a` sobre `d`. */
const golpe = (a: string, d: string, damage = 50): DomainEvent =>
  ({ ...(strike(a, d) as object), damage }) as unknown as DomainEvent;
const contra = (a: string, d: string): DomainEvent =>
  ({ ...(golpe(a, d) as object), type: "CounterAttackResolved" }) as unknown as DomainEvent;
const hechizo = (
  c: string,
  t: string,
  o: { spellId?: string; effect?: string; damageDelta?: number; failure?: boolean } = {},
): DomainEvent =>
  ({
    type: "SpellEffectResolved",
    casterId: c,
    targetId: t,
    spellId: o.spellId ?? "spell.fireball",
    effect: o.effect ?? "damage",
    failure: o.failure ?? false,
    damageDelta: o.damageDelta ?? 40,
  }) as unknown as DomainEvent;
const muere = (id: string): DomainEvent =>
  ({ type: "UnitDied", unitId: id }) as unknown as DomainEvent;
const PROPIOS = new Set(["A1", "A2", "A3"]);

describe("TC-754 métricas de batalla", () => {
  it("TC-754 golpes por baja, bajas de un solo golpe y bando de la primera baja sobre un asalto construido a mano", () => {
    // B1 cae de un golpe; A2 recibe un golpe sin daño, un contraataque y un hechizo y cae (2 golpes con daño);
    // B2 recibe un tick (no es golpe) y cae sin golpes.
    const eventos = [
      golpe("A1", "B1"),
      muere("B1"),
      golpe("B2", "A2", 0),
      contra("B2", "A2"),
      hechizo("B2", "A2"),
      muere("A2"),
      { type: "StateTicked", targetId: "B2", damageDelta: 30 } as unknown as DomainEvent,
      muere("B2"),
    ];
    const m = metricasDeCombate(eventos, PROPIOS, SENTENCIA);
    expect(m).toEqual({
      bajas: 3,
      golpesBajas: 3,
      bajasUnGolpe: 1,
      golpesBajasPropias: [2],
      primeraBaja: "B",
      primeraBajaSentencia: false,
      muertesSentencia: 0,
    });
    // La primera baja es propia; sin bajas, null.
    expect(
      metricasDeCombate([golpe("B1", "A3"), muere("A3")], PROPIOS, SENTENCIA).primeraBaja,
    ).toBe("A");
    expect(metricasDeCombate([golpe("A1", "B1")], PROPIOS, SENTENCIA)).toMatchObject({
      bajas: 0,
      primeraBaja: null,
    });
    evidence("TC-754", "metricas-de-combate.json", { eventos, metricas: m });
  });

  it("TC-754 unidades y coste de cada bando con armyCost sobre rivalCatalog; runSenda los anota por asalto", () => {
    let run: RunState = newRun(ctx, 5, "guardia");
    const parada = Object.values(run.paradas).find((p) => p.acto === 1 && p.etapa === 1);
    if (!parada) throw new Error("sin parada");
    run = act(ctx, run, { type: "elegirParada", paradaId: parada.id });
    run = act(ctx, run, {
      type: "desplegar",
      unidades: run.compania.map((u) => u.key).slice(0, 2),
    });
    const p = run.pendiente;
    if (p?.fase !== "batalla") throw new Error("sin batalla");
    const cat = rivalCatalog(ctx);
    const c = costesDeAsalto(ctx, run);
    const rivales = p.rival.asaltos[0]?.units ?? [];
    expect(c.propias).toBe(2);
    expect(c.rivales).toBe(rivales.length);
    const coste = (xs: readonly { unitId: string; rank: number }[]) =>
      xs.reduce((s, u) => s + (unitCost(cat, u.unitId, u.rank) ?? 0), 0);
    expect(c.costePropio).toBe(coste(run.compania.slice(0, 2)));
    expect(c.costeRival).toBe(coste(rivales));
    expect(c.costeRival).toBeGreaterThan(0);
    // Fuera de la fase de batalla, ceros.
    expect(costesDeAsalto(ctx, newRun(ctx, 5, "guardia"))).toEqual({
      propias: 0,
      rivales: 0,
      costePropio: 0,
      costeRival: 0,
    });
    // En una senda jugada, cada parada de combate trae una métrica por asalto.
    const res = runSenda(ctx, {
      seed: 5,
      companyId: "guardia",
      politica: POLITICAS.cauto as Politica,
    });
    for (const b of res.batallas) {
      expect(b.metricas).toHaveLength(b.asaltos);
      for (const m of b.metricas) {
        expect(m.propias).toBeGreaterThan(0);
        expect(m.rivales).toBeGreaterThan(0);
        expect(m.golpesBajas).toBeGreaterThanOrEqual(m.bajasUnGolpe);
      }
    }
    evidence("TC-754", "costes-y-senda.json", { costes: c, batallas: res.batallas });
  }, 60_000);
});

describe("TC-755 «Sentencia» en las métricas", () => {
  it("TC-755 una muerte por Sentencia cuenta como tal y como primera baja; un hechizo fallido o un golpe posterior, no", () => {
    const sentencia = (t: string, failure = false) =>
      hechizo("B1", t, { spellId: SENTENCIA, effect: "death", damageDelta: 0, failure });
    const m = metricasDeCombate([sentencia("A1"), muere("A1")], PROPIOS, SENTENCIA);
    expect(m).toMatchObject({
      bajas: 1,
      golpesBajas: 1,
      bajasUnGolpe: 1,
      primeraBaja: "A",
      primeraBajaSentencia: true,
      muertesSentencia: 1,
    });
    // Fallida: no es golpe ni marca la baja; si después la remata un ataque, la baja no es de Sentencia.
    const fallida = metricasDeCombate(
      [sentencia("A1", true), golpe("B2", "A1"), muere("A1")],
      PROPIOS,
      SENTENCIA,
    );
    expect(fallida).toMatchObject({
      golpesBajas: 1,
      primeraBajaSentencia: false,
      muertesSentencia: 0,
    });
    const rematada = metricasDeCombate(
      [sentencia("A1"), golpe("B2", "A1"), muere("A1")],
      PROPIOS,
      SENTENCIA,
    );
    expect(rematada.muertesSentencia).toBe(0);
    // Otro hechizo de muerte no es Sentencia; una rival eliminada por Sentencia (no ocurre) no cuenta.
    expect(
      metricasDeCombate(
        [hechizo("B1", "A2", { effect: "death", damageDelta: 0 }), muere("A2")],
        PROPIOS,
        SENTENCIA,
      ).muertesSentencia,
    ).toBe(0);
    expect(
      metricasDeCombate([sentencia("B3"), muere("B3")], PROPIOS, SENTENCIA).muertesSentencia,
    ).toBe(0);
    evidence("TC-755", "sentencia.json", { m, fallida, rematada });
  });
});

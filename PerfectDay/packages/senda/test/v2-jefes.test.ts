/**
 * Élites, jefes, refuerzos y ajustes estructurales (ESP-012 §4.4, reglas 9 y 18; reglas cerradas 26 y 27 del carril
 * N): TC-690 (élites y jefes por plantilla; familia distinta en el acto 2), TC-691 (jefe final en dos asaltos),
 * TC-692 [alternativo] (plazo vencido), TC-706 (unidades extra y rango mínimo) y TC-707 (asalto extra y guardia).
 */
import { describe, expect, it } from "vitest";
import type { Luz } from "@perfectday/content";
import { bossFamily, generateRival, templateType } from "../src/rival";
import { arrivals } from "../src/run";
import type { Parada, RivalPendiente, RunState, SendaCtx } from "../src/types";
import { act, newRun, withConfig } from "./helpers";
import { clone, evidence, sendaCtx } from "./support";

const real = sendaCtx();
const ctx = withConfig(real, (c) => {
  c.malosEncuentros.lista = [];
  c.generador.probModificador = 0;
});
const SEMILLAS = 1000;
const LUCES: readonly Luz[] = ["dia", "crepusculo", "noche"];
const relojDe = (c: SendaCtx, luz: Luz): number =>
  c.config.reloj.franjas.findIndex((f) => f.luz === luz) * c.config.reloj.tramosPorFranja + 1;
const combate = (run: RunState): Parada[] =>
  Object.values(run.paradas)
    .filter((p) => p.tipo === "batalla" || p.tipo === "elite" || p.tipo === "jefe")
    .sort((a, b) => a.id.localeCompare(b.id));
const jefeDe = (run: RunState, acto: number): Parada =>
  Object.values(run.paradas).find((p) => p.acto === acto && p.tipo === "jefe") as Parada;
const plantilla = (c: SendaCtx, id: string) => c.config.rivales.plantillas.find((t) => t.id === id);
const heroes = (c: SendaCtx, r: RivalPendiente) =>
  r.asaltos.flatMap((a) => a.units).filter((u) => u.rank >= c.config.compania.rangoHeroe).length;
/** Rival sin avisos (la superioridad depende de la compañía). */
const sinAvisos = (r: RivalPendiente) => ({ ...r, avisos: [] });

describe("TC-690 élites y jefes por plantilla", () => {
  it("TC-690 en 1 000 semillas el jefe del acto 2 es de otra familia que el del acto 1, sea cual sea la luz", () => {
    const pares: Record<string, number> = {};
    for (let seed = 1; seed <= SEMILLAS; seed++) {
      const run = newRun(ctx, seed);
      const fam: string[] = [];
      for (const acto of [1, 2]) {
        const parada = jefeDe(run, acto);
        const familias = LUCES.map(
          (l) =>
            plantilla(ctx, generateRival(ctx, run, parada, relojDe(ctx, l)).plantillaId)?.familia,
        );
        expect(new Set(familias).size).toBe(1);
        expect(familias[0]).toBe(bossFamily(ctx, run, acto));
        fam.push(familias[0] ?? "");
      }
      expect(fam[0]).not.toBe(fam[1]);
      pares[fam.join(">")] = (pares[fam.join(">")] ?? 0) + 1;
    }
    evidence("TC-690", "familias.json", pares);
  }, 120_000);

  it("TC-690 todo jefe de acto tiene 2 asaltos y el segundo lleva su figura (verdugo o campeón); ningún rival lleva más de un héroe", () => {
    for (let seed = 1; seed <= 300; seed++) {
      const run = newRun(ctx, seed);
      for (const parada of combate(run)) {
        const r = generateRival(ctx, run, parada, relojDe(ctx, "dia"));
        expect(heroes(ctx, r)).toBeLessThanOrEqual(1);
        if (templateType(ctx.config, parada) !== "jefe") continue;
        expect(r.asaltos).toHaveLength(2);
        const figura = r.asaltos[1]?.units.map((u) => u.unitId) ?? [];
        expect(
          figura.some((id) => id === "unit.rival_verdugo" || id === "unit.rival_campeon"),
        ).toBe(true);
      }
    }
  });

  it("TC-690 el jefe del acto 2 es el mismo en arrivals() y al entrar en la parada", () => {
    const ejemplos: unknown[] = [];
    for (let seed = 1; seed <= 100; seed++) {
      const run = clone(newRun(ctx, seed));
      const parada = jefeDe(run, 2);
      const prev = (Object.values(run.paradas) as Parada[]).find((x) =>
        x.siguientes.some((s) => s.a === parada.id),
      );
      run.visitadas = prev ? [prev.id] : [];
      const llegada = arrivals(ctx, run as RunState).find((l) => l.paradaId === parada.id);
      const dentro = act(ctx, run as RunState, { type: "elegirParada", paradaId: parada.id });
      if (dentro.pendiente?.fase !== "despliegue") continue;
      expect(dentro.pendiente.rival).toEqual(llegada?.rival);
      if (ejemplos.length < 2) ejemplos.push(llegada?.rival);
    }
    evidence("TC-690", "jefe-acto-2.json", ejemplos);
  });
});

describe("TC-691 jefe final", () => {
  it("TC-691 el jefe final es la plantilla jefeFinal en dos asaltos: vanguardia y La Estratega con su guardia", () => {
    const out: unknown[] = [];
    for (let seed = 1; seed <= 50; seed++) {
      const run = newRun(ctx, seed);
      const r = generateRival(
        ctx,
        run,
        jefeDe(run, ctx.config.actos.length),
        relojDe(ctx, "noche"),
      );
      const t = plantilla(ctx, r.plantillaId);
      expect(t?.tipo).toBe("jefeFinal");
      expect(r.asaltos).toHaveLength(t?.asaltos.filter((a) => a.extra !== true).length ?? 0);
      expect(r.asaltos).toHaveLength(2);
      const nucleo2 = t?.asaltos[1]?.nucleo ?? [];
      expect(r.asaltos[1]?.units.slice(0, nucleo2.length).map((u) => u.unitId)).toEqual(
        nucleo2.map((u) => u.unitId),
      );
      expect(heroes(ctx, r)).toBe(1);
      if (seed <= 2) out.push(r);
    }
    evidence("TC-691", "jefe-final.json", out);
  });
});

describe("TC-692 [alternativo] plazo vencido", () => {
  it("TC-692 [alternativo] pasado el plazo el primer asalto trae las unidades de refuerzo y avisos incluye refuerzos", () => {
    const rc = ctx.config.reloj;
    const run = newRun(ctx, 7);
    const parada = combate(run)[0] as Parada;
    const antes = generateRival(ctx, run, parada, rc.plazo);
    expect(antes.refuerzosPlazo).toBe(0);
    const tarde = rc.plazo + rc.recargo.tramosPorUnidad * 2;
    const r = generateRival(ctx, run, parada, tarde);
    const n = Math.min(rc.recargo.maxUnidades, 2);
    expect(r.refuerzosPlazo).toBe(n);
    expect(r.avisos).toContain("refuerzos");
    const u = r.asaltos[0]?.units ?? [];
    expect(u.slice(u.length - n)).toEqual(
      Array.from({ length: n }, () => ({ unitId: rc.recargo.unidad, rank: 1, sentencia: false })),
    );
    // Los refuerzos no cuentan para unidadesMax: el resto del asalto no cambia.
    const sinPlazo = withConfig(ctx, (c) => (c.reloj.plazo = tarde + 100));
    expect(generateRival(sinPlazo, run, parada, tarde).asaltos[0]?.units).toEqual(
      u.slice(0, u.length - n),
    );
    evidence("TC-692", "plazo-vencido.json", { antes, despues: r });
  });
});

describe("TC-706 unidades extra y rango mínimo", () => {
  it("TC-706 con unidadesExtra.elite a [1,1,1] cada élite trae una unidad más en su primer asalto y todo lo demás es idéntico", () => {
    const extra = withConfig(ctx, (c) => (c.rivales.unidadesExtra.elite = [1, 1, 1]));
    let elites = 0;
    for (let seed = 1; seed <= SEMILLAS; seed++) {
      const run = newRun(ctx, seed);
      for (const parada of combate(run)) {
        const a = generateRival(ctx, run, parada, relojDe(ctx, "dia"));
        const b = generateRival(extra, run, parada, relojDe(ctx, "dia"));
        if (templateType(ctx.config, parada) !== "elite") {
          expect(b).toEqual(a);
          continue;
        }
        elites++;
        const [a1, ...aResto] = a.asaltos;
        const [b1, ...bResto] = b.asaltos;
        expect(bResto).toEqual(aResto);
        expect(b1?.units.length).toBe((a1?.units.length ?? 0) + 1);
        expect(b1?.units.slice(0, a1?.units.length)).toEqual(a1?.units);
        const nueva = b1?.units.at(-1);
        const t = plantilla(ctx, a.plantillaId);
        expect([...(t?.asaltos[0]?.cantera ?? []), ctx.config.reloj.recargo.unidad]).toContain(
          nueva?.unitId,
        );
        expect({ ...sinAvisos(b), asaltos: [] }).toEqual({ ...sinAvisos(a), asaltos: [] });
      }
    }
    expect(elites).toBeGreaterThan(0);
    evidence("TC-706", "unidades-extra.json", { elites });
  }, 120_000);

  it("TC-706 con rangoMin a [2,1,1] ninguna unidad de núcleo o relleno del acto 1 sale a rango 1", () => {
    const c2 = withConfig(ctx, (c) => (c.rivales.rangoMin = [2, 1, 1]));
    const recargo = ctx.config.reloj.recargo.unidad;
    let vistas = 0;
    for (let seed = 1; seed <= SEMILLAS; seed++) {
      const run = newRun(c2, seed);
      for (const parada of combate(run).filter((p) => p.acto === 1)) {
        const r = generateRival(c2, run, parada, relojDe(c2, "dia"));
        for (const u of r.asaltos.flatMap((a) => a.units)) {
          // Salvo la unidad del recargo a rango 1 (mínimo del primer asalto o refuerzos del plazo).
          if (u.unitId === recargo && u.rank === 1) continue;
          expect(u.rank).toBeGreaterThanOrEqual(2);
          vistas++;
        }
      }
    }
    expect(vistas).toBeGreaterThan(0);
  }, 120_000);
});

describe("TC-707 asalto extra y guardia del jefe final", () => {
  it("TC-707 con asaltosExtra 1 el jefe final tiene 3 asaltos y el mismo presupuesto", () => {
    const tres = withConfig(ctx, (c) => (c.rivales.jefeFinal.asaltosExtra = 1));
    for (let seed = 1; seed <= 50; seed++) {
      const run = newRun(ctx, seed);
      const parada = jefeDe(run, ctx.config.actos.length);
      const a = generateRival(ctx, run, parada, relojDe(ctx, "dia"));
      const b = generateRival(tres, run, parada, relojDe(ctx, "dia"));
      expect(a.asaltos).toHaveLength(2);
      expect(b.asaltos).toHaveLength(3);
      expect(b.presupuesto).toBe(a.presupuesto);
      // Los dos primeros asaltos traen las mismas unidades; la portadora de «Sentencia» puede cambiar, porque el
      // asalto extra añade candidatas (DEC-083: el campeón tiene AM para lanzarla). El tope no cambia.
      const sinMarca = (x: RivalPendiente["asaltos"]) =>
        x.map((as) => ({ ...as, units: as.units.map((u) => ({ ...u, sentencia: false })) }));
      expect(sinMarca(b.asaltos.slice(0, 2))).toEqual(sinMarca(a.asaltos));
      expect(
        b.asaltos.flatMap((as) => as.units).filter((u) => u.sentencia).length,
      ).toBeLessThanOrEqual(tres.config.rivales.sentencia.maxJefeFinal);
      const t = plantilla(ctx, a.plantillaId);
      expect(b.asaltos[2]?.nombre).toBe(t?.asaltos[2]?.nombre);
    }
  });

  it("TC-707 con rangoGuardiaExtra 1 solo la guardia sube un rango y ninguna llega a rangoHeroe", () => {
    const guardia = withConfig(ctx, (c) => {
      c.rivales.jefeFinal.rangoGuardiaExtra = 1;
      c.rivales.jefeFinal.asaltosExtra = 1;
    });
    const sinGuardia = withConfig(ctx, (c) => (c.rivales.jefeFinal.asaltosExtra = 1));
    const heroe = ctx.config.compania.rangoHeroe;
    const out: unknown[] = [];
    let guardias = 0;
    for (let seed = 1; seed <= 50; seed++) {
      const run = newRun(ctx, seed);
      const parada = jefeDe(run, ctx.config.actos.length);
      const a = generateRival(sinGuardia, run, parada, relojDe(ctx, "dia"));
      const b = generateRival(guardia, run, parada, relojDe(ctx, "dia"));
      const t = plantilla(ctx, a.plantillaId);
      expect(b.asaltos).toHaveLength(a.asaltos.length);
      // Se compara el núcleo: el relleno depende del presupuesto que queda tras el núcleo (número de balance,
      // §8.1) y cambia legítimamente al encarecerse la guardia.
      a.asaltos.forEach((asalto, i) => {
        const nucleo = t?.asaltos[i]?.nucleo ?? [];
        asalto.units.slice(0, nucleo.length).forEach((u, k) => {
          const v = b.asaltos[i]?.units[k];
          expect(v?.unitId).toBe(u.unitId);
          if (nucleo[k]?.guardia === true) {
            expect(v?.rank).toBe(Math.min(u.rank + 1, heroe - 1));
            expect(v?.rank).toBeLessThan(heroe);
            guardias++;
          } else {
            expect(v?.rank).toBe(u.rank);
          }
        });
      });
      if (seed === 1) out.push({ sin: a, con: b });
    }
    expect(guardias).toBeGreaterThan(0);
    evidence("TC-707", "guardia.json", out);
  });
});

/**
 * Ajustes estructurales de DEC-083 (N3-01b): TC-771 (supervivencia de la compañía solo en La Senda, por el catálogo de
 * la compañía y `compania.supervivencia`), TC-772 (plantillas con núcleo mínimo y relleno por presupuesto), TC-773
 * (La Estratega con AM para «Sentencia»; el hito de Los Noctámbulos es un número de senda.json) y TC-778
 * [alternativo] (configuraciones de supervivencia no válidas; tope de VIT).
 */
import { describe, expect, it } from "vitest";
import { parseSendaConfig } from "@perfectday/content";
import { initMatch, PM_PER_AM } from "@perfectday/rules-core";
import { battleSetup } from "../src/battle";
import { companyCatalog, companyVit, rivalCatalog } from "../src/catalog";
import { recruit } from "../src/effects";
import { generateRival } from "../src/rival";
import { unitMaxPv } from "../src/attrs";
import type { Parada, RunEvent, RunState, SendaCtx } from "../src/types";
import { createRun } from "../src/run";
import { enFase, newRun, withConfig } from "./helpers";
import { clone, evidence, sendaCtx } from "./support";

const real = sendaCtx();
const SUP = { vitMin: 3, vitFactor: 2 };
const fuerte = withConfig(real, (c) => {
  c.compania.supervivencia = SUP;
  delete c.ajustesUnidad; // DEC-085: aquí solo se prueba la supervivencia
});
const neutro = withConfig(real, (c) => {
  c.compania.supervivencia = { vitMin: 1, vitFactor: 1 };
  delete c.ajustesUnidad; // DEC-085: sin ajustes de balance de unidades
});
const TODOS = real.config.desbloqueos.map((d) => d.id);
const crear = (c: SendaCtx, seed: number, companyId: string): RunState => {
  const r = createRun(c, { seed, companyId, desbloqueos: TODOS });
  if (!r.ok) throw new Error(r.code);
  return r.run;
};
const combate = (run: RunState): Parada[] =>
  Object.values(run.paradas)
    .filter((p) => p.tipo === "batalla" || p.tipo === "elite" || p.tipo === "jefe")
    .sort((a, b) => a.id.localeCompare(b.id));

describe("TC-771 supervivencia de la compañía en La Senda", () => {
  it("TC-771 con supervivencia activa, la VIT de partida de cada unidad de la compañía sube según companyVit y el resto de atributos no cambia", () => {
    const filas: unknown[] = [];
    for (const comp of real.config.companias) {
      for (let seed = 1; seed <= 20; seed++) {
        const a = crear(neutro, seed, comp.id);
        const b = crear(fuerte, seed, comp.id);
        expect(b.compania.map((u) => u.unitId)).toEqual(a.compania.map((u) => u.unitId));
        b.compania.forEach((u, i) => {
          const v = a.compania[i];
          if (!v) throw new Error("falta unidad");
          const vitBase = real.catalog.units[u.unitId]?.baseAttrs.VIT ?? 0;
          expect(u.attrs.VIT - v.attrs.VIT).toBe(companyVit(SUP, vitBase) - vitBase);
          expect({ ...u.attrs, VIT: 0 }).toEqual({ ...v.attrs, VIT: 0 });
          // Empieza con los PV máximos, que salen de la VIT nueva.
          expect(u.pv).toBe(unitMaxPv(fuerte, b, u.key));
          expect(u.pv).toBe(u.attrs.VIT * real.catalog.rules.damageScale);
          if (seed === 1)
            filas.push({
              compania: comp.id,
              unidad: u.unitId,
              antes: v.attrs.VIT,
              despues: u.attrs.VIT,
            });
        });
      }
    }
    evidence("TC-771", "vit-de-partida.json", filas);
  });

  it("TC-771 los reclutas también salen con la VIT de la compañía", () => {
    const run = newRun(fuerte, 3);
    const ev: RunEvent[] = [];
    const r = recruit(fuerte, run, { unitId: "unit.archer", rank: 1 }, 0, () => 0, "prueba", ev);
    const nueva = r.compania.at(-1);
    const vitBase = real.catalog.units["unit.archer"]?.baseAttrs.VIT ?? 0;
    expect(nueva?.unitId).toBe("unit.archer");
    expect(nueva?.attrs.VIT).toBeGreaterThanOrEqual(companyVit(SUP, vitBase));
    const sinSup = recruit(
      neutro,
      newRun(neutro, 3),
      { unitId: "unit.archer", rank: 1 },
      0,
      () => 0,
      "prueba",
      [],
    );
    expect((nueva?.attrs.VIT ?? 0) - (sinSup.compania.at(-1)?.attrs.VIT ?? 0)).toBe(
      companyVit(SUP, vitBase) - vitBase,
    );
  });

  it("TC-771 en la batalla la compañía tiene los PV de su VIT nueva; los rivales y el catálogo de rivales no cambian", () => {
    const a = enFase(neutro, "batalla", { seed: 7 });
    const b = enFase(fuerte, "batalla", { seed: 7 });
    // El ejército rival (bando B) no depende de la supervivencia: unidades, rangos, atributos y casillas.
    const sa = battleSetup(neutro, a);
    expect(battleSetup(fuerte, a).armies.find((x) => x.side === "B")).toEqual(
      sa.armies.find((x) => x.side === "B"),
    );
    const sb = battleSetup(fuerte, b);
    const ma = initMatch(sa.catalog, sa.map, sa.armies, sa.seed).state;
    const mb = initMatch(sb.catalog, sb.map, sb.armies, sb.seed).state;
    for (const id of Object.keys(sb.unidades)) {
      const key = sb.unidades[id] as string;
      const u = b.compania.find((x) => x.key === key);
      expect(mb.units[id]?.maxPv).toBe(unitMaxPv(fuerte, b, key));
      const vitBase = real.catalog.units[u?.unitId ?? ""]?.baseAttrs.VIT ?? 0;
      expect(mb.units[id]?.maxPv ?? 0).toBeGreaterThanOrEqual(
        companyVit(SUP, vitBase) * real.catalog.rules.damageScale,
      );
    }
    expect(rivalCatalog(fuerte).units["unit.soldier"]?.baseAttrs.VIT).toBe(
      real.catalog.units["unit.soldier"]?.baseAttrs.VIT,
    );
    // El rival de cada parada no depende de la supervivencia.
    for (const parada of combate(a)) {
      expect(generateRival(fuerte, b, parada, 1)).toEqual(generateRival(neutro, a, parada, 1));
    }
    evidence("TC-771", "batalla.json", {
      compania: Object.keys(sb.unidades).map((id) => ({
        id,
        pvNeutro: ma.units[id]?.maxPv,
        pvSupervivencia: mb.units[id]?.maxPv,
      })),
    });
  });

  it("TC-771 con valores neutros el catálogo de la compañía es el catálogo base", () => {
    expect(companyCatalog(neutro, 0)).toBe(neutro.catalog);
    expect(companyCatalog(fuerte, 0)).not.toBe(fuerte.catalog);
    expect(companyCatalog(fuerte, 0)).toBe(companyCatalog(fuerte, 0));
  });
});

describe("TC-778 [alternativo] supervivencia no válida", () => {
  it("TC-778 [alternativo] parseSendaConfig rechaza vitMin fuera de 1..10, vitFactor no positivo o el bloque ausente", () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- los tests mutan copias libremente
    const casos: [string, (c: Record<string, any>) => void][] = [
      ["vitMin 0", (c) => (c.compania.supervivencia.vitMin = 0)],
      ["vitMin 11", (c) => (c.compania.supervivencia.vitMin = 11)],
      ["vitMin 1.5", (c) => (c.compania.supervivencia.vitMin = 1.5)],
      ["vitFactor 0", (c) => (c.compania.supervivencia.vitFactor = 0)],
      ["vitFactor -1", (c) => (c.compania.supervivencia.vitFactor = -1)],
      ["sin bloque", (c) => delete c.compania.supervivencia],
    ];
    const salida: Record<string, boolean> = {};
    for (const [nombre, mutar] of casos) {
      const c = clone(real.config);
      mutar(c);
      const r = parseSendaConfig(c);
      salida[nombre] = r.ok;
      expect(r.ok, nombre).toBe(false);
    }
    evidence("TC-778", "rechazos.json", salida);
  });

  it("TC-778 [alternativo] la VIT de partida no pasa de 10 ni baja de vitMin", () => {
    expect(companyVit({ vitMin: 1, vitFactor: 4 }, 6)).toBe(10);
    expect(companyVit({ vitMin: 4, vitFactor: 1 }, 1)).toBe(4);
    expect(companyVit({ vitMin: 1, vitFactor: 1 }, 2)).toBe(2);
    expect(companyVit({ vitMin: 1, vitFactor: 1.5 }, 1)).toBe(2);
  });
});

describe("TC-772 plantillas con núcleo mínimo y relleno por presupuesto", () => {
  /** Regla de diseño de N3-01b: el núcleo es lo mínimo que hace reconocible a la plantilla. */
  const NUCLEO_MAX = 3;

  it("TC-772 todo asalto de toda plantilla tiene un núcleo mínimo y una cantera no vacía", () => {
    const filas: unknown[] = [];
    for (const t of real.config.rivales.plantillas) {
      t.asaltos.forEach((a) => {
        expect(a.nucleo.length, `${t.id} ${a.nombre}`).toBeLessThanOrEqual(NUCLEO_MAX);
        expect(a.cantera.length, `${t.id} ${a.nombre}`).toBeGreaterThan(0);
        filas.push({
          plantilla: t.id,
          asalto: a.nombre,
          nucleo: a.nucleo.length,
          cantera: a.cantera,
        });
      });
    }
    evidence("TC-772", "plantillas.json", filas);
  });

  it("TC-772 el tamaño del rival lo da el presupuesto: con más presupuesto, cada plantilla trae de media más unidades en su primer asalto", () => {
    const conPresupuesto = (base: number) =>
      withConfig(real, (c) => {
        c.rivales.presupuestoBase = base;
        c.rivales.presupuestoPorParada = 0;
        c.rivales.escaladoPorDia = 0;
        c.rivales.unidadesMin = c.rivales.unidadesMin.map(() => 1);
        c.rivales.unidadesMax = c.rivales.unidadesMax.map(() => 8);
        c.rivales.maxPorClase = 4;
      });
    const poco = conPresupuesto(4);
    const mucho = conPresupuesto(200);
    const medias = (c: SendaCtx) => {
      const suma: Record<string, { n: number; u: number }> = {};
      for (let seed = 1; seed <= 150; seed++) {
        const run = newRun(c, seed);
        for (const parada of combate(run)) {
          for (const reloj of [1, 11, 31]) {
            const r = generateRival(c, run, parada, reloj);
            const fila = (suma[r.plantillaId] ??= { n: 0, u: 0 });
            fila.n++;
            fila.u += r.asaltos[0]?.units.length ?? 0;
          }
        }
      }
      return Object.fromEntries(Object.entries(suma).map(([k, v]) => [k, v.u / v.n]));
    };
    const a = medias(poco);
    const b = medias(mucho);
    const filas: unknown[] = [];
    for (const id of Object.keys(a)) {
      if (b[id] === undefined) continue;
      filas.push({ plantilla: id, poco: a[id], mucho: b[id] });
      expect(b[id], id).toBeGreaterThan(a[id] ?? 0);
    }
    expect(filas.length).toBe(real.config.rivales.plantillas.length);
    evidence("TC-772", "tamano-por-presupuesto.json", filas);
  }, 120_000);
});

describe("TC-773 La Estratega con Sentencia y el hito de Los Noctámbulos", () => {
  it("TC-773 el campeón tiene AM para lanzar Sentencia y La Estratega la lleva en alguna senda", () => {
    const st = real.config.rivales.sentencia;
    const cat = rivalCatalog(real);
    const campeon = cat.units["unit.rival_campeon"];
    const coste = cat.spells[st.spellId]?.pmCost ?? Infinity;
    expect(Math.round((campeon?.baseAttrs.AM ?? 0) * PM_PER_AM)).toBeGreaterThanOrEqual(coste);
    // Con el tope del jefe final a 1 y solo el campeón con AM suficiente, la portadora es siempre La Estratega.
    const solo = withConfig(real, (c) => {
      c.rivales.sentencia.maxJefeFinal = 1;
      const units = c.rivales.catalogo.units as Record<string, { baseAttrs: { AM: number } }>;
      for (const [id, u] of Object.entries(units)) {
        if (id !== "unit.rival_campeon") u.baseAttrs.AM = Math.min(u.baseAttrs.AM, 1);
      }
    });
    let vistas = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const run = newRun(solo, seed);
      const final = Object.values(run.paradas).find(
        (p) => p.tipo === "jefe" && p.acto === solo.config.actos.length,
      ) as Parada;
      const r = generateRival(solo, run, final, 1);
      const portadoras = r.asaltos.flatMap((a) => a.units).filter((u) => u.sentencia);
      expect(portadoras).toHaveLength(1);
      expect(portadoras[0]?.unitId).toBe("unit.rival_campeon");
      vistas++;
    }
    evidence("TC-773", "estratega.json", { amCampeon: campeon?.baseAttrs.AM, coste, vistas });
  });

  it("TC-773 el mínimo del hito de Los Noctámbulos es un número entero de senda.json", () => {
    const hito = real.config.desbloqueos.find((d) => d.id === "noctambulos")?.hito;
    const minimo = hito && "batallasConLuz" in hito ? hito.batallasConLuz?.minimo : undefined;
    expect(Number.isInteger(minimo)).toBe(true);
    evidence("TC-773", "hito-noctambulos.json", hito);
  });
});

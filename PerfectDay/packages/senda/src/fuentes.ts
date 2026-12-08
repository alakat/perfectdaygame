/**
 * Orígenes de La Senda para el desglose de la previsión de golpes (DEC-095, DEC-079): de dónde sale cada punto de
 * atributo de las unidades de una batalla (rango, cicatrices, reliquias, aflicciones, vigilia, afinidad de luz y
 * modificador de batalla) y qué armas, hechizos y apoyos vienen de una enseñanza. Solo son etiquetas para
 * `previewStrike(..., { fuentes })`: los atributos de la batalla ya van sumados en `BattleSetup.armies` y aquí no
 * se cambia ninguno.
 */
import { ATTRS, type Attr, type Attrs } from "@perfectday/content";
import type { AttrSource, CatalogSource, PreviewSources } from "@perfectday/rules-core";
import { companyAdjustments, rivalAttrs } from "./attrs";
import { lightTeachingId, PREFIJO_LUZ } from "./catalog";
import { effectiveConfig } from "./clock";
import { assaultDef } from "./rival";
import type { AjusteAtributo, BattleSetup, RunState, SendaCtx } from "./types";

const NOMBRE_LUZ = { dia: "día", crepusculo: "crepúsculo", noche: "noche" } as const;

/**
 * Orígenes de los atributos y de las acciones de las unidades de la batalla `setup` (la de `battleSetup(ctx, run)`),
 * por id de unidad en la partida ("A1", "B2"…). Por cada unidad y atributo, la base del catálogo más la suma de los
 * `delta` es exactamente el atributo con el que entra en la batalla.
 */
export function strikeSources(ctx: SendaCtx, run: RunState, setup: BattleSetup): PreviewSources {
  const config = effectiveConfig(ctx, run.ascension);
  const nombre = (a: AjusteAtributo): string => {
    switch (a.causa) {
      case "reliquia":
        return config.reliquias.lista.find((r) => r.id === a.origen)?.name ?? "Reliquia";
      case "afliccion":
        return config.aflicciones.lista.find((x) => x.id === a.origen)?.name ?? "Aflicción";
      case "cicatriz":
        return config.caidas.cicatrices.find((c) => c.id === a.origen)?.name ?? "Cicatriz";
      case "modificador":
        return config.modificadores.find((m) => m.id === a.origen)?.name ?? "Ajuste del asalto";
      case "vigilia":
        return "Vigilia";
      case "afinidad":
        return `Afinidad con la luz (${NOMBRE_LUZ[setup.luz]})`;
      case "rango":
        return "Rango";
    }
  };
  const etiquetar = (xs: readonly AjusteAtributo[]): AttrSource[] =>
    xs.map((a) => ({
      attr: a.attr,
      delta: a.delta,
      causa: a.causa,
      origen: a.origen,
      nombre: nombre(a),
    }));
  /** Cierra la suma contra los atributos finales: lo que falta es el rango (y, tras los ajustes, el suelo en 1). */
  const cerrar = (
    out: AttrSource[],
    base: Attrs | undefined,
    antes: Partial<Record<Attr, number>> | null,
    final: Attrs,
    rank: number,
  ): AttrSource[] => {
    if (!base) return out;
    const suma = (a: Attr) => out.reduce((s, x) => (x.attr === a ? s + x.delta : s), 0);
    for (const a of ATTRS) {
      // `antes`: atributo persistente (sin los ajustes de batalla) → separa el rango del suelo en 1.
      const persistente = antes?.[a];
      const resto = final[a] - base[a] - suma(a);
      const rango =
        persistente === undefined ? resto : persistente - base[a] - sumaDe(out, a, "cicatriz");
      if (rango !== 0) {
        out.push({ attr: a, delta: rango, causa: "rango", origen: null, nombre: `Rango ${rank}` });
      }
      if (resto - rango !== 0) {
        out.push({
          attr: a,
          delta: resto - rango,
          causa: "suelo",
          origen: null,
          nombre: "Mínimo 1",
        });
      }
    }
    return out;
  };

  const attrs: Record<string, readonly AttrSource[]> = {};
  const catalogo: Record<string, Record<string, CatalogSource>> = {};
  const p = run.pendiente?.fase === "batalla" ? run.pendiente : null;

  const unitsA = setup.armies.find((x) => x.side === "A")?.units ?? [];
  unitsA.forEach((input, i) => {
    const id = `A${i + 1}`;
    const u = run.compania.find((x) => x.key === setup.unidades[id]);
    if (!u || !input.attrs) return;
    const cicatrices: AjusteAtributo[] = [];
    for (const c of u.cicatrices) {
      const def = config.caidas.cicatrices.find((x) => x.id === c.id);
      if (c.attr !== null && def) {
        cicatrices.push({ attr: c.attr, delta: def.delta, causa: "cicatriz", origen: c.id });
      }
    }
    const { fijos, batalla } = companyAdjustments(ctx, run, u, {
      luz: setup.luz,
      reloj: setup.reloj,
      modificador: setup.modificador,
    });
    attrs[id] = cerrar(
      etiquetar([...cicatrices, ...fijos, ...batalla]),
      setup.catalog.units[input.unitId]?.baseAttrs,
      u.attrs,
      input.attrs,
      u.rank,
    );
    // Enseñanzas: el arma, hechizo o apoyo aprendido, con el id que tiene en el catálogo de la batalla.
    for (const e of u.ensenanzas) {
      const luz = e.id.startsWith(PREFIJO_LUZ)
        ? config.ensenanzas.deLuz.find((d) => d.id === e.id)
        : undefined;
      const cid = luz ? lightTeachingId(luz) : e.id;
      const entrada =
        setup.catalog.weapons[cid] ?? setup.catalog.spells[cid] ?? setup.catalog.supports[cid];
      (catalogo[id] ??= {})[cid] = {
        causa: "ensenanza",
        origen: e.id,
        nombre: luz?.name ?? entrada?.name ?? e.id,
      };
    }
  });

  const unitsB = setup.armies.find((x) => x.side === "B")?.units ?? [];
  const asalto = assaultDef(config, setup.plantillaId, setup.asalto);
  const rivales = p?.rival.asaltos[setup.asalto - 1]?.units ?? [];
  const sentencia = config.rivales.sentencia.spellId;
  unitsB.forEach((input, i) => {
    const id = `B${i + 1}`;
    const base = setup.catalog.units[input.unitId]?.baseAttrs;
    if (!input.attrs || !base) return;
    // La afinidad se busca con el id original (la variante de «Sentencia» no está en el catálogo de rivales).
    const original = rivales[i]?.unitId ?? input.unitId;
    const { batalla } = rivalAttrs(
      ctx,
      run,
      original,
      base,
      setup.luz,
      setup.modificador,
      asalto?.ajustes ?? [],
    );
    attrs[id] = cerrar(etiquetar(batalla), base, null, input.attrs, input.rank);
    if (rivales[i]?.sentencia && setup.catalog.spells[sentencia]) {
      (catalogo[id] ??= {})[sentencia] = {
        causa: "sentencia",
        origen: null,
        nombre: setup.catalog.spells[sentencia]?.name ?? sentencia,
      };
    }
  });
  return { attrs, catalogo };
}

const sumaDe = (xs: readonly AttrSource[], attr: Attr, causa: string): number =>
  xs.reduce((s, x) => (x.attr === attr && x.causa === causa ? s + x.delta : s), 0);

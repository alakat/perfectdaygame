/**
 * Enseñanzas de La Senda en la interfaz (ESP-008 §6.5 y §7.4, ESP-009 §4.4): nombre, tipo, base del catálogo,
 * efecto de una enseñanza de luz con cada luz (de `config.ensenanzas.deLuz`) y los números con los que se libra una
 * batalla, leídos del catálogo derivado de `runCatalog()`. Solo da formato: no recalcula ningún número. DEC-057,
 * DEC-059.
 */
import type { Catalog } from "@perfectday/content";
import { rivalCatalog } from "@perfectday/senda";
import type {
  AjusteEnsenanza,
  EnsenanzaLuzDef,
  Luz,
  RunUnit,
  SendaConfig,
  SendaCtx,
  TipoEnsenanza,
} from "@perfectday/senda";
import { LUZ_TEXTO, pct } from "./format";

export const LUCES: readonly Luz[] = ["dia", "crepusculo", "noche"];

export const TIPO_ENSENANZA_TEXTO: Readonly<Record<TipoEnsenanza, string>> = {
  arma: "arma",
  hechizo: "hechizo",
  apoyo: "apoyo",
};

/** Enseñanza de luz de la configuración, si el id es una de ellas («luz.…»). */
export const ensenanzaDeLuz = (config: SendaConfig, id: string): EnsenanzaLuzDef | undefined =>
  config.ensenanzas.deLuz.find((d) => d.id === id);

/**
 * Enseñanza de rival (ESP-012 §4.4, regla 13; BRIEF-C, C3-05): su id está en `rivales.ensenables` y se resuelve
 * contra `rivalCatalog`.
 */
export const esEnsenanzaDeRival = (config: SendaConfig, id: string): boolean =>
  config.rivales.ensenables.some((e) => e.id === id);

/**
 * Nombre del arma, hechizo o apoyo (o de la enseñanza de luz). `rivalCatalog` contiene el catálogo base y las piezas
 * de los rivales, así que resuelve también las enseñanzas de rival.
 */
export function nombreEnsenanza(ctx: SendaCtx, config: SendaConfig, id: string): string {
  const cat = rivalCatalog(ctx);
  return (
    ensenanzaDeLuz(config, id)?.name ??
    cat.weapons[id]?.name ??
    cat.spells[id]?.name ??
    cat.supports[id]?.name ??
    id
  );
}

/** «Hoja del alba (arma de luz, versión de Espada)», «Arco (arma)». */
export function describirEnsenanza(
  ctx: SendaCtx,
  config: SendaConfig,
  tipo: TipoEnsenanza,
  id: string,
): string {
  const luz = ensenanzaDeLuz(config, id);
  if (!luz && esEnsenanzaDeRival(config, id))
    return `${nombreEnsenanza(ctx, config, id)} (${TIPO_ENSENANZA_TEXTO[tipo]} de rival)`;
  if (!luz) return `${nombreEnsenanza(ctx, config, id)} (${TIPO_ENSENANZA_TEXTO[tipo]})`;
  const base = nombreEnsenanza(ctx, config, luz.baseId);
  return `${luz.name} (${TIPO_ENSENANZA_TEXTO[tipo]} de luz, versión de ${base})`;
}

const signo = (n: number): string => (n >= 0 ? `+${n}` : `−${Math.abs(n)}`);

function ajusteTexto(a: AjusteEnsenanza): string {
  const partes = [
    a.fuerza !== undefined ? `fuerza ${signo(a.fuerza)}` : null,
    a.alcance !== undefined ? `alcance ${signo(a.alcance)}` : null,
    a.pmFactor !== undefined ? `coste de PM × ${String(a.pmFactor).replace(".", ",")}` : null,
    a.efectoFactor !== undefined ? `curación × ${String(a.efectoFactor).replace(".", ",")}` : null,
    a.modificadoresFactor !== undefined
      ? `modificadores × ${String(a.modificadoresFactor).replace(".", ",")}`
      : null,
  ].filter((x): x is string => x !== null);
  return partes.join(", ");
}

/**
 * Efecto de una enseñanza de luz con cada luz, tal como lo escribe la configuración: «día: fuerza +2»,
 * «noche: como Espada» (la interfaz pone delante el icono de la luz). Una luz sin entrada usa los números de la base.
 */
export function efectoPorLuz(
  ctx: SendaCtx,
  def: EnsenanzaLuzDef,
  config: SendaConfig,
): readonly { readonly luz: Luz; readonly texto: string; readonly cambia: boolean }[] {
  const base = nombreEnsenanza(ctx, config, def.baseId);
  return LUCES.map((luz) => {
    const a = def.porLuz[luz];
    const t = a ? ajusteTexto(a) : "";
    return {
      luz,
      cambia: t !== "",
      texto: `${LUZ_TEXTO[luz]}: ${t !== "" ? t : `como ${base}`}`,
    };
  });
}

/** Números de un arma, hechizo o apoyo de un catálogo (el derivado de una batalla): «fuerza 5 · alcance 1–1». */
export function numerosEntrada(cat: Catalog, id: string): string {
  const w = cat.weapons[id];
  if (w) return `fuerza ${w.strength} · alcance ${w.reach.min}–${w.reach.max}`;
  const s = cat.spells[id];
  if (s) {
    const cura =
      s.effect.kind === "heal" ? ` · cura ${pct(s.effect.coef)} de ${s.effect.attr}` : "";
    return `${s.pmCost} PM · alcance ${s.reach.min}–${s.reach.max}${cura}`;
  }
  const a = cat.supports[id];
  if (a)
    return a.modifiers
      .map((m) =>
        m.add !== undefined ? `${m.attr} ${signo(m.add)}` : `${m.attr} × ${m.mult ?? 1}`,
      )
      .join(" · ");
  return "";
}

/**
 * Números de una enseñanza ofrecida, antes de aprenderla (sin luz): los de su pieza en `rivalCatalog`, que resuelve
 * las del catálogo base y las de rival (BRIEF-C, C3-05). Vacío si el id no existe.
 */
export const numerosEnsenanza = (ctx: SendaCtx, id: string): string =>
  numerosEntrada(rivalCatalog(ctx), id);

/**
 * Enseñanzas de una unidad con el id con el que entran en el catálogo de la batalla `cat` (el de `runCatalog`). La
 * variante de la unidad (`unit.senda_<key>`, ESP-009 §4.4) lleva sus acciones ampliadas en el orden en que las
 * aprendió y su apoyo sustituido; de ahí sale el id de cada una. Sin variante (sin enseñanzas), [].
 */
export function ensenanzasEnBatalla(
  ctx: SendaCtx,
  cat: Catalog,
  u: RunUnit,
): readonly { readonly tipo: TipoEnsenanza; readonly id: string; readonly enBatalla: string }[] {
  const variante = cat.units[`unit.senda_${u.key}`];
  const base = ctx.catalog.units[u.unitId];
  if (!variante || !base) return [];
  const acciones = variante.actions.slice(base.actions.length);
  let i = 0;
  return u.ensenanzas.map((e) => ({
    tipo: e.tipo,
    id: e.id,
    enBatalla: e.tipo === "apoyo" ? (variante.supportId ?? e.id) : (acciones[i++] ?? e.id),
  }));
}

/** Acciones (armas y hechizos) que tiene la unidad: las de su unidad del catálogo más las aprendidas. */
export function accionesDe(ctx: SendaCtx, u: RunUnit): number {
  return (
    (ctx.catalog.units[u.unitId]?.actions.length ?? 0) +
    u.ensenanzas.filter((e) => e.tipo !== "apoyo").length
  );
}

/** Armas que pierden alcance de noche: compara el catálogo de la batalla nocturna con el de día (runCatalog). */
export function alcancePerdido(
  dia: Catalog,
  noche: Catalog,
  unitId: string,
): readonly {
  readonly id: string;
  readonly nombre: string;
  readonly antes: number;
  readonly ahora: number;
}[] {
  const u = noche.units[unitId];
  if (!u) return [];
  return u.actions.flatMap((id) => {
    const wd = dia.weapons[id];
    const wn = noche.weapons[id];
    return wd && wn && wn.reach.max < wd.reach.max
      ? [{ id, nombre: wn.name, antes: wd.reach.max, ahora: wn.reach.max }]
      : [];
  });
}

/** Id con el que una unidad de la compañía entra en el catálogo de la batalla: su variante si la tiene. */
export function unidadEnBatalla(cat: Catalog, u: RunUnit): string {
  const v = `unit.senda_${u.key}`;
  return cat.units[v] ? v : u.unitId;
}

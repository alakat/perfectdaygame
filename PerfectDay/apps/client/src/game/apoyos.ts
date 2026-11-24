/**
 * Apoyos en la interfaz (DEC-084; ESP-011 §5.1 y §5.2): qué da un apoyo, a quién y cuándo, quién está
 * apoyado ahora y quién apoya en un golpe. Todo sale del catálogo y de `aurasAt` del núcleo de reglas
 * (DEC-007): la interfaz no recalcula reglas (DEC-079), solo las cuenta.
 *
 * Corrige el error de la ficha de La Senda: el apoyo solo enseñaba su nombre y su zona, y la única frase
 * que había debajo era la de «ser acertada» por el rival tipo, que se leía como si fuera su explicación.
 */
import type { Attr, Catalog, Modifier, Shape, Side, Support } from "@perfectday/content";
import { aurasAt, type MatchState, type StrikeEventData } from "@perfectday/rules-core";
import { shapeGrid } from "../editor/preview";

const ATTR_NOMBRE: Readonly<Record<Attr, string>> = {
  ATQ: "Ataque",
  DEF: "Defensa",
  FUE: "Fuerza",
  RES: "Resistencia",
  INI: "Iniciativa",
  VIT: "Vitalidad",
  AM: "Afinidad mágica",
  MOV: "Movimiento",
};

const num = (n: number) =>
  Number.isInteger(n) ? String(n) : String(Number(n.toFixed(2))).replace(".", ",");

/** «+2 ATQ», «×1,25 FUE»: un modificador con su signo y la sigla del atributo. */
export function textoModificador(m: Modifier): string {
  const partes: string[] = [];
  if (m.add !== undefined && m.add !== 0)
    partes.push(`${m.add > 0 ? "+" : "−"}${num(Math.abs(m.add))} ${m.attr}`);
  if (m.mult !== undefined && m.mult !== 1) partes.push(`×${num(m.mult)} ${m.attr}`);
  return partes.join(" ");
}

/** Zona de influencia en palabras («las 4 casillas contiguas (arriba, abajo, izquierda y derecha)»). */
export function textoZona(s: Shape): string {
  const n = shapeGrid(s).reachCount;
  const casillas = `${n} ${n === 1 ? "casilla" : "casillas"}`;
  const hasta = (u: string) =>
    s.min <= 1 ? `a ${s.max} ${u} o menos` : `a entre ${s.min} y ${s.max} ${u}`;
  if (s.kind === "cross" && s.min === 1 && s.max === 1)
    return `las ${casillas} contiguas (arriba, abajo, izquierda y derecha)`;
  if (s.kind === "cross")
    return `las ${casillas} en línea recta (sin diagonales) ${hasta("casillas")}`;
  if (s.kind === "square") return `las ${casillas} del cuadrado que la rodea, ${hasta("casillas")}`;
  return `las ${casillas} ${hasta("pasos")}`;
}

export interface ExplicacionApoyo {
  readonly id: string;
  readonly nombre: string;
  readonly orden: "ofensivo" | "defensivo";
  /** «+2 ATQ» (todos los modificadores, separados por comas). */
  readonly efecto: string;
  /** «+2 Ataque»: el efecto con el nombre de cada atributo. */
  readonly efectoLargo: string;
  readonly aQuien: string;
  readonly cuando: string;
  /** Frase completa: qué da, a quién y en qué condiciones. */
  readonly texto: string;
}

/** Qué da un apoyo, a quién y cuándo, a partir de su definición del catálogo. */
export function explicarApoyo(s: Support): ExplicacionApoyo {
  const ofensivo = s.order === "offensive";
  const efecto = s.modifiers.map(textoModificador).filter(Boolean).join(", ");
  const efectoLargo = s.modifiers
    .map((m) => textoModificador(m).replace(new RegExp(`${m.attr}$`), ATTR_NOMBRE[m.attr]))
    .filter(Boolean)
    .join(", ");
  const aQuien = `los aliados en ${textoZona(s.influence)} de quien lo lleva (a sí mismo no)`;
  const cuando = ofensivo
    ? "cuando atacan desde una de esas casillas"
    : "cuando les atacan estando en una de esas casillas";
  const tipo = ofensivo ? "ofensivo" : "defensivo";
  // Un apoyo sin modificadores (una variante de luz inactiva) no da nada ahora.
  const texto =
    efecto === ""
      ? `Apoyo ${tipo} inactivo: ahora no da nada a ${aQuien} (con otra luz sí puede dar).`
      : `Apoyo ${tipo}: da ${efectoLargo} a ${aQuien}, ${cuando}. Se pierde si quien lo lleva se aleja o cae.`;
  return {
    id: s.id,
    nombre: s.name,
    orden: tipo,
    efecto: efecto === "" ? "sin efecto ahora" : efecto,
    efectoLargo: efectoLargo === "" ? "nada" : efectoLargo,
    aQuien,
    cuando,
    texto,
  };
}

/** Explicación del apoyo de un id del catálogo, o null si no existe. */
export function explicarApoyoId(catalog: Catalog, id: string): ExplicacionApoyo | null {
  const s = catalog.supports[id];
  return s ? explicarApoyo(s) : null;
}

export interface ApoyoRecibido {
  readonly providerId: string;
  readonly supportId: string;
  readonly nombre: string;
  readonly orden: "ofensivo" | "defensivo";
  readonly efecto: string;
}

/** Apoyos de aliados que cubren ahora la casilla de una unidad viva (ofensivos y defensivos). */
export function apoyosRecibidos(
  state: MatchState,
  catalog: Catalog,
  unitId: string,
): readonly ApoyoRecibido[] {
  const u = state.units[unitId];
  if (!u?.alive) return [];
  const de = (role: "attack" | "defense") =>
    aurasAt(state, catalog, u.pos, u.side, role, u.id).map((a) => ({
      providerId: a.providerId,
      supportId: a.supportId,
      nombre: catalog.supports[a.supportId]?.name ?? a.supportId,
      orden: role === "attack" ? ("ofensivo" as const) : ("defensivo" as const),
      efecto: a.modifiers.map(textoModificador).filter(Boolean).join(", "),
    }));
  return [...de("attack"), ...de("defense")];
}

/** Unidades vivas que tienen al menos un apoyo de un aliado sobre su casilla, con cuántos. */
export function unidadesApoyadas(
  state: MatchState,
  catalog: Catalog,
): Readonly<Record<string, number>> {
  const out: Record<string, number> = {};
  for (const id of state.unitOrder) {
    const n = apoyosRecibidos(state, catalog, id).length;
    if (n > 0) out[id] = n;
  }
  return out;
}

/** Quién apoya en un golpe: ofensivos del bando del atacante sobre su casilla y defensivos del defensor. */
export interface ApoyosDelGolpe {
  readonly atacante: string;
  readonly defensor: string;
  readonly ofensivos: readonly string[];
  readonly defensivos: readonly string[];
}

export function apoyosDelGolpe(
  state: MatchState,
  catalog: Catalog,
  e: Pick<StrikeEventData, "attackerId" | "defenderId" | "from" | "to">,
  lados?: { readonly atacante: Side; readonly defensor: Side },
): ApoyosDelGolpe {
  const ladoA = lados?.atacante ?? state.units[e.attackerId]?.side;
  const ladoD = lados?.defensor ?? state.units[e.defenderId]?.side;
  const ids = (
    cell: StrikeEventData["from"],
    side: Side | undefined,
    role: "attack" | "defense",
    ex: string,
  ) =>
    side
      ? [...new Set(aurasAt(state, catalog, cell, side, role, ex).map((a) => a.providerId))]
      : [];
  return {
    atacante: e.attackerId,
    defensor: e.defenderId,
    ofensivos: ids(e.from, ladoA, "attack", e.attackerId),
    defensivos: ids(e.to, ladoD, "defense", e.defenderId),
  };
}

/**
 * Ficha de unidad (HU-035, REQ-063): atributos base y efectivos (estados alterados + apoyos que la
 * cubren), PV enteros (DEC-018), PM, estados con duración restante, acciones y apoyo que aporta.
 * Todo sale de rules-core (applyModifiers, aurasAt): la vista no recalcula reglas.
 */
import { ATTRS, type Attr, type Catalog } from "@perfectday/content";
import { applyModifiers, aurasAt, stateModifiers } from "@perfectday/rules-core";
import type { MatchState } from "@perfectday/rules-core";
import { unitActions } from "./selection";

export interface SheetAttr {
  readonly attr: Attr;
  readonly base: number;
  readonly effective: number;
}

export interface SheetState {
  /** P-09: id del estado en el catálogo (icono de `hoja-estados`). */
  readonly stateId: string;
  readonly name: string;
  readonly remainingUt: number;
  readonly endsAt: number;
  readonly effect: string;
}

export type UnitSheet =
  | { readonly kind: "desconocida"; readonly id: string }
  | {
      readonly kind: "muerta";
      readonly id: string;
      readonly name: string;
      readonly side: "A" | "B";
    }
  | {
      readonly kind: "viva";
      readonly id: string;
      readonly name: string;
      readonly side: "A" | "B";
      readonly rank: number;
      readonly pv: number;
      readonly maxPv: number;
      readonly damage: number;
      readonly pm: number;
      readonly attrs: readonly SheetAttr[];
      readonly states: readonly SheetState[];
      /** Apoyos de aliados que cubren su casilla ahora mismo. */
      readonly supportsReceived: readonly string[];
      readonly actions: readonly string[];
      readonly support: string | null;
      readonly pos: readonly [number, number];
    };

/** Número legible: enteros tal cual; decimales (multiplicadores) con coma y 2 cifras. */
export function fmtNum(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(".", ",");
}

function modText(mods: readonly { attr: Attr; add?: number; mult?: number }[]): string {
  return mods
    .map((m) =>
      [
        m.add ? `${m.add > 0 ? "+" : ""}${m.add} ${m.attr}` : "",
        m.mult !== undefined && m.mult !== 1 ? `×${fmtNum(m.mult)} ${m.attr}` : "",
      ]
        .filter(Boolean)
        .join(" "),
    )
    .filter(Boolean)
    .join(", ");
}

export function unitSheet(state: MatchState, catalog: Catalog, id: string): UnitSheet {
  const u = state.units[id];
  if (!u) return { kind: "desconocida", id };
  if (!u.alive) return { kind: "muerta", id, name: u.name, side: u.side };
  const attack = aurasAt(state, catalog, u.pos, u.side, "attack", u.id);
  const defense = aurasAt(state, catalog, u.pos, u.side, "defense", u.id);
  const mods = [
    ...stateModifiers(u),
    ...attack.flatMap((a) => a.modifiers),
    ...defense.flatMap((a) => a.modifiers),
  ];
  const eff = applyModifiers(u.attrs, mods);
  const def = catalog.units[u.unitId];
  const support = def?.supportId ? catalog.supports[def.supportId] : undefined;
  return {
    kind: "viva",
    id: u.id,
    name: u.name,
    side: u.side,
    rank: u.rank,
    pv: Math.max(0, Math.round(u.maxPv - u.damage)),
    maxPv: Math.round(u.maxPv),
    damage: Math.round(u.damage),
    pm: Math.round(u.pm),
    attrs: ATTRS.map((attr) => ({ attr, base: u.attrs[attr], effective: eff[attr] })),
    states: u.states.map((s) => {
      const st = catalog.states[s.stateId];
      const tick = st?.tick ? `daño periódico cada ${st.tick.everyUt} UT` : "";
      return {
        stateId: s.stateId,
        name: st?.name ?? s.stateId,
        remainingUt: Math.max(0, s.endsAt - state.time),
        endsAt: s.endsAt,
        effect: [modText(s.modifiers), tick].filter(Boolean).join(", "),
      };
    }),
    supportsReceived: [...attack, ...defense].map(
      (a) =>
        // P-08: quien apoya, por su nombre (el código de la partida ya no se ve en el tablero).
        `${catalog.supports[a.supportId]?.name ?? a.supportId} de ${state.units[a.providerId]?.name ?? a.providerId} (${modText(a.modifiers)})`,
    ),
    actions: unitActions(catalog, u).map((a) =>
      a.kind === "hechizo" ? `${a.name} (${a.pmCost} PM)` : a.prepared ? `${a.name} ⏳` : a.name,
    ),
    support: support ? `${support.name} (${modText(support.modifiers)})` : null,
    pos: u.pos,
  };
}

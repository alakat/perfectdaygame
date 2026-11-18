/**
 * Perfiles de IA con nombre (DEC-045): cada rival es una combinación de evaluadores. El perfil por defecto
 * («equilibrada») es EXACTAMENTE DEFAULT_EVALUATORS: tests y simulaciones anteriores no cambian (DEC-028).
 * Los evaluadores de perfil solo SUMAN o descartan sobre intenciones de atacar o lanzar hechizos, de modo que
 * la partida siempre progresa (nunca premian quedarse quieto).
 */
import type { Cell, MatchState, UnitState } from "@perfectday/rules-core";
import { DEFAULT_EVALUATORS, type Evaluator } from "./index";

const unitAt = (s: MatchState, c: Cell): UnitState | undefined =>
  s.unitOrder
    .map((id) => s.units[id])
    .find((u): u is UnitState => !!u?.alive && u.pos[0] === c[0] && u.pos[1] === c[1]);

/** Agresiva: nunca gasta la activación en curar. */
export const neverHeal: Evaluator = ({ catalog }, i) =>
  i.type === "Cast" && catalog.spells[i.spellId]?.effect.kind === "heal" ? -Infinity : 0;

/** Prudente: curar a un aliado herido va antes que cualquier golpe. */
export const healFirst: Evaluator = ({ state, catalog, self }, i) => {
  if (i.type !== "Cast" || catalog.spells[i.spellId]?.effect.kind !== "heal") return 0;
  const t = unitAt(state, i.target);
  return t && t.side === self.side && t.damage > 0 ? 5_000 : 0;
};

/** ¿La unidad sabe curar? (lleva algún hechizo de curación). */
const isHealer: (ctx: Parameters<Evaluator>[0], u: UnitState) => boolean = ({ catalog }, u) =>
  (catalog.units[u.unitId]?.actions ?? []).some((a) => catalog.spells[a]?.effect.kind === "heal");

/** Cazadora de curanderos: golpear a un curandero enemigo va antes que rematar a otro. */
export const huntHealers: Evaluator = (ctx, i) => {
  if (i.type !== "Attack" && i.type !== "Cast") return 0;
  if (i.type === "Cast" && ctx.catalog.spells[i.spellId]?.effect.kind === "heal") return 0;
  const t = unitAt(ctx.state, i.target);
  return t && t.side !== ctx.self.side && isHealer(ctx, t) ? 3_000 : 0;
};

/** Hechicera: un hechizo ofensivo sobre un enemigo va antes que cualquier arma. */
export const preferSpells: Evaluator = ({ state, catalog, self }, i) => {
  if (i.type !== "Cast") return 0;
  const kind = catalog.spells[i.spellId]?.effect.kind;
  if (!kind || kind === "heal") return 0;
  const t = unitAt(state, i.target);
  if (!t || t.side === self.side) return 0;
  // Un hechizo de daño ya puntúa como un arma; uno de estado parte de 5.000 y necesita más empuje.
  return kind === "damage" ? 3_000 : 8_000;
};

export const PROFILE_IDS = [
  "equilibrada",
  "agresiva",
  "prudente",
  "cazadora",
  "hechicera",
] as const;
export type ProfileId = (typeof PROFILE_IDS)[number];

export interface AiProfile {
  readonly id: ProfileId;
  /** Nombre del rival tal como lo ve el jugador. */
  readonly name: string;
  readonly description: string;
  readonly evaluators: readonly Evaluator[];
}

export const DEFAULT_PROFILE_ID: ProfileId = "equilibrada";

interface ProfileSeed {
  readonly name: string;
  readonly description: string;
  /** Evaluadores que se añaden a los de siempre (vacío = comportamiento por defecto). */
  readonly extra: readonly Evaluator[];
}

const SEEDS: Readonly<Record<ProfileId, ProfileSeed>> = {
  equilibrada: {
    name: "La Estratega",
    description: "Equilibrada: remata al enemigo más débil y cura cuando compensa.",
    extra: [],
  },
  agresiva: {
    name: "La Furia",
    description: "Agresiva: nunca se para a curar, solo golpea.",
    extra: [neverHeal],
  },
  prudente: {
    name: "La Guardiana",
    description: "Prudente: cura a los suyos antes de golpear.",
    extra: [healFirst],
  },
  cazadora: {
    name: "La Cazadora",
    description: "Cazadora de curanderos: va primero a por quien cura.",
    extra: [huntHealers],
  },
  hechicera: {
    name: "La Hechicera",
    description: "Hechicera: prefiere la magia a las armas.",
    extra: [preferSpells],
  },
};

// Se construyen al primer uso: este módulo se evalúa antes que el cuerpo de index.ts (importación circular).
const built = new Map<ProfileId, AiProfile>();

export function isProfileId(id: string | null | undefined): id is ProfileId {
  return !!id && (PROFILE_IDS as readonly string[]).includes(id);
}

/** Perfil por id; un id desconocido o ausente devuelve el perfil por defecto (comportamiento de siempre). */
export function profileById(id: string | null | undefined): AiProfile {
  const pid = isProfileId(id) ? id : DEFAULT_PROFILE_ID;
  let p = built.get(pid);
  if (!p) {
    const seed = SEEDS[pid];
    p = {
      id: pid,
      name: seed.name,
      description: seed.description,
      // El perfil por defecto devuelve el MISMO array DEFAULT_EVALUATORS, no una copia.
      evaluators:
        seed.extra.length === 0 ? DEFAULT_EVALUATORS : [...DEFAULT_EVALUATORS, ...seed.extra],
    };
    built.set(pid, p);
  }
  return p;
}

/** Todos los perfiles, en el orden de PROFILE_IDS. */
export function aiProfiles(): readonly AiProfile[] {
  return PROFILE_IDS.map(profileById);
}

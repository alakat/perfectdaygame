/**
 * Números de la ficha de unidad y del ascenso (ESP-011 §5.2 y §5.7; ESP-012 §4.4, regla 16; BRIEF-C, reglas cerradas
 * 11 y 17). Acierto y daño se enseñan contra el rival tipo (`typicalRival(ctx)` o `previewAscension(...).rivalTipo`):
 * el daño es la calculadora del editor (`expectedStrike`) y el acierto, la probabilidad de que el golpe quite PV
 * sobre la misma malla de tiradas con `strikeOutcome` del núcleo de reglas, como el «Acierto» del pronóstico de
 * combate. Los costes en UT salen de `initiativeCost`. Aquí no hay ninguna regla propia. DEC-079.
 */
import type { Attrs, Catalog, Spell, Weapon } from "@perfectday/content";
import { initiativeCost, strikeOutcome } from "@perfectday/rules-core";
import type { RivalTipo, RunState } from "@perfectday/senda";
import { expectedStrike, type ExpectedStrike } from "../../editor/preview";

/** Lado de la malla de tiradas (la misma que usa `expectedStrike` por defecto). */
const MALLA = 40;

/** Probabilidad de que un golpe de `w` quite PV a `defensor` (impacto y daño mayores que 0). */
export function aciertoContra(
  w: Pick<Weapon, "hit" | "damage" | "strength">,
  atacante: Attrs,
  defensor: Attrs,
  escala: number,
): number {
  let aciertos = 0;
  for (let i = 0; i < MALLA; i++)
    for (let j = 0; j < MALLA; j++) {
      const o = strikeOutcome(
        w.hit,
        w.damage,
        w.strength,
        atacante,
        defensor,
        (i + 0.5) / MALLA,
        (j + 0.5) / MALLA,
        escala,
      );
      if (o.damage > 0) aciertos += 1;
    }
  return aciertos / (MALLA * MALLA);
}

export interface NumerosArma {
  readonly danio: ExpectedStrike;
  readonly acierto: number;
  /** Coste en UT del ataque con la INI de la unidad. */
  readonly ut: number;
  /** UT de preparación (0: golpe inmediato). */
  readonly preparacion: number;
}

/** Daño, acierto y coste de un arma de la unidad (`attrs`) contra el rival tipo. */
export function numerosArma(
  cat: Catalog,
  w: Weapon,
  attrs: Attrs,
  rival: Pick<RivalTipo, "attrs">,
): NumerosArma {
  const escala = cat.rules.damageScale;
  return {
    danio: expectedStrike(w, attrs, rival.attrs, escala),
    acierto: aciertoContra(w, attrs, rival.attrs, escala),
    ut: initiativeCost(cat.rules.costs.combat, attrs.INI),
    preparacion: w.preparationUt,
  };
}

/** Coste en UT de un hechizo con la INI de la unidad. */
export function utHechizo(cat: Catalog, s: Spell, attrs: Attrs): number {
  return initiativeCost(s.castUt ?? cat.rules.costs.cast, attrs.INI);
}

/** «Ser acertada»: la primera arma del rival tipo contra la unidad, con los papeles cambiados. Null sin armas. */
export function serAcertada(
  cat: Catalog,
  rival: RivalTipo,
  attrs: Attrs,
): { readonly arma: Weapon; readonly danio: ExpectedStrike; readonly acierto: number } | null {
  const arma = rival.unit.actions.map((id) => cat.weapons[id]).find((w) => w !== undefined);
  if (!arma) return null;
  const escala = cat.rules.damageScale;
  return {
    arma,
    danio: expectedStrike(arma, rival.attrs, attrs, escala),
    acierto: aciertoContra(arma, rival.attrs, attrs, escala),
  };
}

/** Ficha abierta: de una unidad de la compañía o de una unidad rival (arquetipo y rango). */
export type FichaAbierta =
  | { readonly kind: "propia"; readonly key: string }
  | {
      readonly kind: "rival";
      readonly unitId: string;
      readonly rank: number;
      /** Atributos con los que combate, si se conocen (en combate); si no, los de su arquetipo. */
      readonly attrs?: Attrs;
    };

/**
 * ¿Sigue existiendo la unidad de la ficha? Si era de la compañía y ya no está (murió), la ficha se cierra y se avisa
 * (ESP-011 §5.2, «Vacío y error»).
 */
export function fichaVigente(
  run: RunState,
  ficha: FichaAbierta | null,
): { readonly ficha: FichaAbierta | null; readonly aviso: string | null } {
  if (!ficha || ficha.kind === "rival") return { ficha, aviso: null };
  if (run.compania.some((u) => u.key === ficha.key)) return { ficha, aviso: null };
  const muerta = run.muertas.find((u) => u.key === ficha.key);
  return {
    ficha: null,
    aviso: `${muerta?.nombre ?? "La unidad"} ya no está en la compañía: su ficha se ha cerrado.`,
  };
}

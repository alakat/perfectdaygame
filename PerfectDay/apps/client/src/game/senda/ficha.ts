/**
 * Números de la ficha de unidad y del ascenso (ESP-011 §5.2 y §5.7; ESP-012 §4.4, regla 16; BRIEF-C, reglas cerradas
 * 11 y 17). Acierto y daño se enseñan contra el rival tipo (`typicalRival(ctx)` o `previewAscension(...).rivalTipo`):
 * el daño es la calculadora del editor (`expectedStrike`) y el acierto, la probabilidad de que el golpe quite PV
 * sobre la misma malla de tiradas con `strikeOutcome` del núcleo de reglas, como el «Acierto» del pronóstico de
 * combate. Los costes en UT salen de `initiativeCost`. Aquí no hay ninguna regla propia. DEC-079.
 */
import { pvScaleOf, type Attrs, type Catalog, type Spell, type Weapon } from "@perfectday/content";
import {
  initialActivationUt,
  initiativeCost,
  PM_PER_AM,
  strikeOutcome,
} from "@perfectday/rules-core";
import type { RivalTipo, RunState } from "@perfectday/senda";
import { expectedStrike, type ExpectedStrike } from "../../editor/preview";
import type { EstadoVisible } from "../estados"; // P-17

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
    danio: expectedStrike(w, attrs, rival.attrs, escala, 0, MALLA, pvScaleOf(cat.rules)), // DEC-096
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
    danio: expectedStrike(arma, rival.attrs, attrs, escala, 0, MALLA, pvScaleOf(cat.rules)), // DEC-096
    acierto: aciertoContra(arma, rival.attrs, attrs, escala),
  };
}

const pct = (x: number) => `${Math.round(x * 100)} %`;
const pv = (x: number) => String(Math.round(x));

/**
 * P-05: nota «Aguante ante un rival tipo» de la ficha. Solo compone el texto con números ya dados: el acierto y el daño
 * medio de `serAcertada` y los golpes para derribarla de `expectedStrike` (`hitsToKill`, división de los PV máximos
 * entre el daño medio). Las cifras están en PV enteros (escala ×100, DEC-018), igual que la vida de la unidad. Con
 * las reglas de impacto (DEC-006) un golpe de arma siempre quita algo (el impacto multiplica el daño, con suelo), de
 * modo que el acierto de un arma es el 100 %, como en el pronóstico de combate. DEC-079.
 */
/** Ola 3.1: «acierto N %» solo si hay tirada (menos del 100 %); con las reglas v2, null. */
export function textoAcierto(acierto: number): string | null {
  return acierto >= 0.995 ? null : `acierto ${pct(acierto)}`;
}

export function textoAguante(
  rival: Pick<RivalTipo, "unit" | "rank">,
  acertada: {
    readonly arma: Pick<Weapon, "name">;
    readonly danio: Pick<ExpectedStrike, "expected" | "hitsToKill">;
    readonly acierto: number;
  },
  pvMax: number,
  enemigo: boolean,
): string {
  const quien = `Un ${rival.unit.name}${enemigo ? " enemigo" : ""} de rango ${rival.rank} con ${acertada.arma.name}`;
  // Ola 3.1: sin tirada (reglas v2) siempre acierta: no se dice «el 100 % de las veces».
  const acierto =
    textoAcierto(acertada.acierto) === null
      ? ""
      : ` acertaría a esta unidad el ${pct(acertada.acierto)} de las veces y`;
  const danio = pv(acertada.danio.expected);
  const golpes = acertada.danio.hitsToKill;
  if (golpes === null || acertada.danio.expected <= 0) return `${quien} no le haría daño.`;
  if (golpes <= 1)
    return `${quien}${acierto} le quitaría de media ${danio} PV por golpe, más que sus ${pvMax} PV: la derribaría de un solo golpe.`;
  return `${quien}${acierto} le quitaría de media ${danio} de sus ${pvMax} PV por golpe (unos ${golpes} golpes para derribarla).`;
}

/** Ficha abierta: de una unidad de la compañía o de una unidad rival (arquetipo y rango). */
export type FichaAbierta = (
  | {
      readonly kind: "propia";
      readonly key: string;
      /**
       * DEC-120: abierta desde la batalla, los estados de CADA unidad de la compañía en ese momento (por clave), para
       * que las flechas de anterior y siguiente no los pierdan.
       */
      readonly estadosCompania?: Readonly<Record<string, readonly EstadoVisible[]>>;
    }
  | {
      readonly kind: "rival";
      readonly unitId: string;
      readonly rank: number;
      /** Atributos con los que combate, si se conocen (en combate); si no, los de su arquetipo. */
      readonly attrs?: Attrs;
    }
) & {
  /** P-17: estados alterados que tiene en la batalla en curso (solo si la ficha se abre desde el combate). */
  readonly estados?: readonly EstadoVisible[];
};

/**
 * DEC-120: la ficha de otra unidad de la compañía (flechas de anterior y siguiente). Si se abrió desde la batalla,
 * conserva los estados de la batalla: los de la nueva unidad y el mapa de toda la compañía.
 */
export function cambiarFicha(ficha: FichaAbierta, key: string): FichaAbierta {
  const mapa = ficha.kind === "propia" ? ficha.estadosCompania : undefined;
  if (!mapa) return { kind: "propia", key };
  return { kind: "propia", key, estados: mapa[key] ?? [], estadosCompania: mapa };
}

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

/** Una línea de «Qué cambia» del ascenso (ESP-011 §5.7): un número de antes y de después. */
export interface CambioAscenso {
  readonly id: string;
  readonly texto: string;
  readonly antes: string;
  readonly despues: string;
  /** Es un número de una acción de la unidad (arma o hechizo). */
  readonly accion: boolean;
  readonly cambia: boolean;
}

/**
 * Todo lo que depende de los atributos de una unidad, antes y después de un punto de ascenso (los atributos y los PV
 * máximos los da `previewAscension`): PV, PM, casillas de movimiento, coste en UT, orden inicial, daño, acierto y
 * coste de cada arma y hechizo contra el rival tipo, y «ser acertada». `unitId` es el de la unidad en batalla (con
 * sus enseñanzas).
 */
export function cambiosAscenso(
  cat: Catalog,
  unitId: string,
  antes: Attrs,
  despues: Attrs,
  pvMax: { readonly antes: number; readonly despues: number },
  rival: RivalTipo,
): readonly CambioAscenso[] {
  const out: CambioAscenso[] = [];
  const add = (id: string, texto: string, a: string, d: string, accion = false) =>
    out.push({ id, texto, antes: a, despues: d, accion, cambia: a !== d });
  const contra = `contra un ${rival.unit.name} de rango ${rival.rank}`;
  add("pv", "PV máximos", String(pvMax.antes), String(pvMax.despues));
  add(
    "pm",
    "PM",
    String(Math.round(antes.AM * PM_PER_AM)),
    String(Math.round(despues.AM * PM_PER_AM)),
  );
  add("mov", "Casillas por movimiento", String(antes.MOV), String(despues.MOV));
  add(
    "ut-mover",
    "Coste de mover (UT)",
    String(initiativeCost(cat.rules.costs.move, antes.INI)),
    String(initiativeCost(cat.rules.costs.move, despues.INI)),
  );
  add(
    "inicio",
    "Primera activación (UT)",
    String(initialActivationUt(antes.INI)),
    String(initialActivationUt(despues.INI)),
  );
  const ids = [...new Set(cat.units[unitId]?.actions ?? [])];
  for (const id of ids) {
    const w = cat.weapons[id];
    const sp = cat.spells[id];
    if (w) {
      const a = numerosArma(cat, w, antes, rival);
      const d = numerosArma(cat, w, despues, rival);
      add(
        `arma-${id}-danio`,
        `Daño de ${w.name} ${contra}`,
        pv(a.danio.expected),
        pv(d.danio.expected),
        true,
      );
      add(
        `arma-${id}-acierto`,
        `Acierto de ${w.name} ${contra}`,
        pct(a.acierto),
        pct(d.acierto),
        true,
      );
      add(`arma-${id}-ut`, `Coste de ${w.name} (UT)`, String(a.ut), String(d.ut), true);
    } else if (sp) {
      add(
        `hechizo-${id}-ut`,
        `Coste de ${sp.name} (UT)`,
        String(utHechizo(cat, sp, antes)),
        String(utHechizo(cat, sp, despues)),
        true,
      );
      add(
        `hechizo-${id}-usos`,
        `Usos de ${sp.name} con los PM llenos`,
        String(sp.pmCost > 0 ? Math.floor((antes.AM * PM_PER_AM) / sp.pmCost) : 0),
        String(sp.pmCost > 0 ? Math.floor((despues.AM * PM_PER_AM) / sp.pmCost) : 0),
        true,
      );
    }
  }
  const sa = serAcertada(cat, rival, antes);
  const sd = serAcertada(cat, rival, despues);
  if (sa && sd) {
    add(
      "ser-acertada-acierto",
      `Te acierta un ${rival.unit.name} de rango ${rival.rank}`,
      pct(sa.acierto),
      pct(sd.acierto),
    );
    add(
      "ser-acertada-danio",
      `Daño que te hace un ${rival.unit.name} de rango ${rival.rank}`,
      pv(sa.danio.expected),
      pv(sd.danio.expected),
    );
  }
  return out;
}

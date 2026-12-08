/**
 * P-09: estados alterados visibles (icono en el tablero y en la ventana de la unidad, con popup que explica qué le
 * pasa). Solo presentación (DEC-079): nombre, modificadores, efecto periódico y duración salen del estado de la
 * partida (`UnitState.states`, con los modificadores que el núcleo copió al aplicarlo), del catálogo (`StateDef`) y
 * de la pila (`stateTick`: cuándo toca el siguiente efecto). La interfaz no recalcula reglas: el efecto periódico se
 * da con el porcentaje del catálogo, no con un daño calculado aquí.
 */
import type { Attr, Catalog, Effect, Modifier } from "@perfectday/content";
import type { MatchState } from "@perfectday/rules-core";
import { iconoImagen } from "../art/assets";
import { ayudaDe, ICONO_ATRIBUTO } from "./ayuda";
import { fmtNum } from "./unitSheet";

/** Icono de respaldo de un estado sin icono propio en `hoja-estados`. */
export const ICONO_ESTADO_GENERICO = "ui.recurso.afliccion";
/** P-09: iconos de estado junto a la mini en el tablero; los demás se resumen en «+N». */
export const MAX_ICONOS_TABLERO = 3;

export interface EstadoVisible {
  readonly instanceId: string;
  readonly stateId: string;
  readonly nombre: string;
  /** Id del icono (`Icono`): el del estado en `hoja-estados` o el genérico de aflicción. */
  readonly icono: string;
  /** Efectos con su valor, uno por línea («Fuerza (FUE) −2», «Pierde el 8 % de su vida máxima cada 5 UT»). */
  readonly efectos: readonly string[];
  /** UT que le quedan (fin del estado menos el reloj de la partida). */
  readonly restanteUt: number;
  readonly finUt: number;
  /** UT que faltan para su próximo efecto periódico; null sin efecto periódico pendiente. */
  readonly proximoTickUt: number | null;
  /** Mejora (verde) o empeora (rojo) a la unidad, por el signo de sus modificadores y su efecto periódico. */
  readonly tono: "mejora" | "empeora";
}

/** El estado tiene icono propio aprobado (`hoja-estados`, DEC-089). */
export function tieneIconoPropio(stateId: string): boolean {
  return iconoImagen(stateId) !== undefined;
}

export function iconoEstado(stateId: string): string {
  return tieneIconoPropio(stateId) ? stateId : ICONO_ESTADO_GENERICO;
}

const signo = (n: number) => (n > 0 ? `+${fmtNum(n)}` : `−${fmtNum(Math.abs(n))}`);

function nombreAtributo(attr: Attr): string {
  return ayudaDe(ICONO_ATRIBUTO[attr]).nombre;
}

/** Un modificador en texto: «Fuerza (FUE) −2», «Ataque (ATQ) ×0,50». */
export function textoModificador(m: Modifier): string {
  const partes = [
    m.add ? signo(m.add) : "",
    m.mult !== undefined && m.mult !== 1 ? `×${fmtNum(m.mult)}` : "",
  ].filter(Boolean);
  return `${nombreAtributo(m.attr)} ${partes.join(" ")}`;
}

/** Efecto periódico en texto, con los valores del catálogo. */
export function textoTick(effect: Effect, cadaUt: number): string {
  const cada = `cada ${cadaUt} UT`;
  switch (effect.kind) {
    case "percentVitDamage":
      return `Pierde el ${fmtNum(effect.percent)} % de su vida máxima ${cada}`;
    case "flatDamage":
      return `Recibe daño (${fmtNum(effect.coef)} × ${nombreAtributo(effect.attr)}) ${cada}`;
    case "heal":
      return `Recupera vida (${fmtNum(effect.coef)} × ${nombreAtributo(effect.attr)}) ${cada}`;
    default:
      return `Efecto periódico ${cada}`;
  }
}

/** Estados activos de una unidad, en el orden en que se aplicaron. Vacío si no existe o ha caído. */
export function estadosDeUnidad(
  state: MatchState,
  catalog: Catalog,
  unitId: string,
): readonly EstadoVisible[] {
  const u = state.units[unitId];
  if (!u?.alive) return [];
  return u.states.map((s) => {
    const def = catalog.states[s.stateId];
    const tick = def?.tick;
    const proximo = state.stack.find(
      (a) => a.kind === "stateTick" && a.instanceId === s.instanceId,
    );
    const efectos = [
      ...s.modifiers.map(textoModificador),
      ...(tick ? [textoTick(tick.effect, tick.everyUt)] : []),
    ];
    const suma = s.modifiers.reduce(
      (t, m) => t + (m.add ?? 0) + (m.mult !== undefined ? m.mult - 1 : 0),
      0,
    );
    const daña = tick !== undefined && tick.effect.kind !== "heal" && tick.effect.kind !== "none";
    return {
      instanceId: s.instanceId,
      stateId: s.stateId,
      nombre: def?.name ?? s.stateId,
      icono: iconoEstado(s.stateId),
      efectos: efectos.length > 0 ? efectos : ["Sin efecto sobre los atributos"],
      restanteUt: Math.max(0, s.endsAt - state.time),
      finUt: s.endsAt,
      proximoTickUt: proximo ? Math.max(0, proximo.ut - state.time) : null,
      tono: daña || suma < 0 ? "empeora" : "mejora",
    };
  });
}

/** Duración en texto: «quedan 18 UT (hasta la UT 48)». */
export function textoDuracion(e: EstadoVisible): string {
  return `Quedan ${e.restanteUt} UT (hasta la UT ${e.finUt})`;
}

/** Frase completa para el lector de pantalla y el `title`: nombre, efectos, duración y próximo efecto. */
export function textoEstado(e: EstadoVisible): string {
  const prox = e.proximoTickUt !== null ? ` Próximo efecto en ${e.proximoTickUt} UT.` : "";
  return `${e.nombre}: ${e.efectos.join("; ")}. ${textoDuracion(e)}.${prox}`;
}

/** P-09: los `max` primeros estados con icono y cuántos quedan para el «+N». */
export function resumenEstados(
  estados: readonly EstadoVisible[],
  max = MAX_ICONOS_TABLERO,
): { readonly visibles: readonly EstadoVisible[]; readonly resto: number } {
  return { visibles: estados.slice(0, max), resto: Math.max(0, estados.length - max) };
}

/** Unidades vivas con algún estado activo (para la capa del tablero). */
export function unidadesConEstados(
  state: MatchState,
  catalog: Catalog,
): readonly { readonly unitId: string; readonly estados: readonly EstadoVisible[] }[] {
  return state.unitOrder.flatMap((id) => {
    const estados = estadosDeUnidad(state, catalog, id);
    return estados.length > 0 ? [{ unitId: id, estados }] : [];
  });
}

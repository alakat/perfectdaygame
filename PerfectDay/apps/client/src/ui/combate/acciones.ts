/**
 * Acciones de la unidad activa para la barra de acciones y el panel de unidad (DEC-077; ESP-011 §5.1;
 * HU-062): icono del inventario de ESP-011 §4, coste en UT, detalle y, si no está disponible, el
 * motivo. Los costes salen de rules-core (`actionCost`, `castCost`): la interfaz no recalcula reglas.
 */
import type { Catalog } from "@perfectday/content";
import {
  actionCost,
  attackTargets,
  castCost,
  reachableCells,
  type MatchState,
  type UnitState,
} from "@perfectday/rules-core";

/** Icono de un arma por su id (el inventario cerrado de ESP-011 §4 tiene cinco). */
export function iconoArma(weaponId: string): string {
  if (/axe|hacha/.test(weaponId)) return "ui.combate.hacha";
  if (/spear|lanza/.test(weaponId)) return "ui.combate.lanza";
  if (/bow|arco|cannon/.test(weaponId)) return "ui.combate.arco";
  if (/knife|dagger|daga/.test(weaponId)) return "ui.combate.daga";
  return "ui.combate.espada";
}

export interface AccionVista {
  readonly id: string;
  readonly kind: "mover" | "arma" | "hechizo" | "esperar" | "terminar" | "cargar";
  readonly nombre: string;
  readonly icono: string;
  /** Coste en UT de la acción (sin lo ya gastado en la activación). */
  readonly ut: number;
  /** Una línea de detalle («3 casillas», «inmediato», «preparación 8 UT»…). */
  readonly detalle: string;
  /** Motivo por el que no está disponible ahora, o null. */
  readonly motivo: string | null;
}

/** Armas, hechizos y apoyo de una unidad, para el panel (daño y coste en UT). */
export function armasDe(state: MatchState, catalog: Catalog, u: UnitState): AccionVista[] {
  const out: AccionVista[] = [];
  for (const id of [...new Set(catalog.units[u.unitId]?.actions ?? [])]) {
    const w = catalog.weapons[id];
    const s = catalog.spells[id];
    if (w) {
      out.push({
        id,
        kind: "arma",
        nombre: w.name,
        icono: iconoArma(id),
        ut: actionCost(state, catalog, u, "combat") + w.preparationUt,
        detalle:
          w.preparationUt > 0
            ? `fuerza ${w.strength} · preparación ${w.preparationUt} UT`
            : `fuerza ${w.strength} · inmediato`,
        motivo:
          attackTargets(state, catalog, u.id, id).length === 0 ? "Sin objetivo al alcance" : null,
      });
    } else if (s) {
      out.push({
        id,
        kind: "hechizo",
        nombre: s.name,
        icono: "ui.combate.hechizo",
        ut: castCost(state, catalog, u, s),
        detalle: `${s.pmCost} PM${s.failChance > 0 ? ` · falla ${Math.round(s.failChance * 100)} %` : ""}`,
        motivo: u.pm < s.pmCost ? "Faltan PM" : null,
      });
    }
  }
  return out;
}

/** Todas las acciones de la barra, en su orden: mover, armas y hechizos, esperar, terminar, cargar. */
export function accionesDe(state: MatchState, catalog: Catalog, u: UnitState): AccionVista[] {
  const a = state.active;
  const moved = a?.moved === true;
  const chargeSteps = a?.chargeSteps ?? 0;
  const mov = u.attrs.MOV;
  const mover: AccionVista = {
    id: "mover",
    kind: "mover",
    nombre: moved && chargeSteps > 0 ? "Paso extra" : "Mover",
    icono: "ui.combate.mov",
    ut: moved ? 0 : actionCost(state, catalog, u, "move"),
    detalle:
      moved && chargeSteps > 0 ? "gratis tras la carga" : `${mov} casilla${mov === 1 ? "" : "s"}`,
    motivo:
      moved && chargeSteps === 0
        ? "Ya ha movido"
        : reachableCells(state, catalog, u.id).length === 0
          ? "Sin casillas libres"
          : null,
  };
  const tries = a?.chargeTries ?? 0;
  return [
    mover,
    ...armasDe(state, catalog, u),
    {
      id: "esperar",
      kind: "esperar",
      nombre: "Esperar",
      icono: "ui.combate.esperar",
      ut: actionCost(state, catalog, u, "wait"),
      detalle: "pasa un poco de tiempo",
      motivo: null,
    },
    {
      id: "terminar",
      kind: "terminar",
      nombre: "Terminar",
      icono: "ui.combate.terminar",
      ut: (a?.turnTime ?? 0) > 0 ? 0 : actionCost(state, catalog, u, "wait"),
      detalle: "acaba la activación",
      motivo: null,
    },
    {
      id: "cargar",
      kind: "cargar",
      nombre: "¡A por ellos!",
      icono: "ui.combate.cargar",
      ut: actionCost(state, catalog, u, "chargeFail"),
      detalle: `si falla · intento ${Math.min(tries + 1, catalog.rules.charge.maxTries)} de ${catalog.rules.charge.maxTries}`,
      motivo: tries >= catalog.rules.charge.maxTries ? "Sin intentos" : null,
    },
  ];
}

/**
 * Acciones de la unidad activa para la barra de acciones y el panel de unidad (DEC-077; ESP-011 §5.1;
 * HU-062): icono del inventario de ESP-011 §4, coste en UT, detalle y, si no está disponible, el
 * motivo. Los costes salen de rules-core (`actionCost`, `castCost`): la interfaz no recalcula reglas.
 * D-8: un arma o hechizo ya no se describe por su «fuerza» sino por su DAÑO (`dano`), contra la unidad señalada o,
 * sin ella, contra el enemigo más cercano (daño de referencia); sale de `previewStrike` (DEC-095).
 */
import type { Catalog } from "@perfectday/content";
import {
  actionCost,
  activationEndUt,
  attackTargets,
  chargeOdds,
  castCost,
  reachableCells,
  type MatchState,
  type PreviewSources,
  type UnitState,
} from "@perfectday/rules-core";
import { danoDeAccion, type DanoAccion } from "../../game/prevision"; // D-8
import { textoCargar, textoEsperar, textoTerminar } from "../../game/textosCombate"; // A-13 (ola 6)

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
  /** D-8: daño del arma o hechizo contra la unidad señalada o de referencia; null si no aplica o no hay contra quién. */
  readonly dano?: DanoAccion | null;
  /** A-13 (ola 6): explicación completa (title y lector de pantalla): Esperar frente a Terminar, «¡A por ellos!». */
  readonly ayuda?: string;
}

/**
 * Armas, hechizos y apoyo de una unidad, para el panel (daño y coste en UT). `objetivoId`: unidad señalada contra la
 * que se da el daño (D-8); `fuentes`: orígenes de La Senda para la previsión.
 */
export function armasDe(
  state: MatchState,
  catalog: Catalog,
  u: UnitState,
  objetivoId: string | null = null,
  fuentes?: PreviewSources,
): AccionVista[] {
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
        // D-8: sin «fuerza N»; el daño va aparte, en `dano`.
        detalle: w.preparationUt > 0 ? `preparación ${w.preparationUt} UT` : "inmediato",
        motivo:
          attackTargets(state, catalog, u.id, id).length === 0 ? "Sin objetivo al alcance" : null,
        dano: danoDeAccion(state, catalog, u.id, id, objetivoId, fuentes),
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
        dano: danoDeAccion(state, catalog, u.id, id, objetivoId, fuentes),
      });
    }
  }
  return out;
}

/** Todas las acciones de la barra, en su orden: mover, armas y hechizos, esperar, terminar, cargar. */
export function accionesDe(
  state: MatchState,
  catalog: Catalog,
  u: UnitState,
  objetivoId: string | null = null,
  fuentes?: PreviewSources,
): AccionVista[] {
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
  // A-13 (ola 6): las UT con las que acaba la activación al Esperar o Terminar y lo que se juega en «¡A por ellos!»
  // las da el núcleo (activationEndUt, chargeOdds); aquí solo se ponen en palabras.
  const gastado = a?.turnTime ?? 0;
  const finEsperar = activationEndUt(state, catalog, u.id, "esperar");
  const finTerminar = activationEndUt(state, catalog, u.id, "terminar");
  const esperar = finEsperar === null ? null : textoEsperar(finEsperar - gastado, finEsperar);
  const terminar = finTerminar === null ? null : textoTerminar(gastado, finTerminar);
  const carga = textoCargar(chargeOdds(state, catalog, u.id));
  return [
    mover,
    ...armasDe(state, catalog, u, objetivoId, fuentes),
    {
      id: "esperar",
      kind: "esperar",
      nombre: "Esperar",
      icono: "ui.combate.esperar",
      ut: actionCost(state, catalog, u, "wait"),
      detalle: esperar?.detalle ?? "pasa un poco de tiempo",
      motivo: null,
      ...(esperar ? { ayuda: esperar.ayuda } : {}),
    },
    {
      id: "terminar",
      kind: "terminar",
      nombre: "Terminar",
      icono: "ui.combate.terminar",
      ut: finTerminar === null ? 0 : finTerminar - gastado,
      detalle: terminar?.detalle ?? "acaba la activación",
      motivo: null,
      ...(terminar ? { ayuda: terminar.ayuda } : {}),
    },
    {
      id: "cargar",
      kind: "cargar",
      nombre: "¡A por ellos!",
      icono: "ui.combate.cargar",
      ut: actionCost(state, catalog, u, "chargeFail"),
      detalle:
        carga?.detalle ??
        `si falla · intento ${Math.min(tries + 1, catalog.rules.charge.maxTries)} de ${catalog.rules.charge.maxTries}`,
      motivo: tries >= catalog.rules.charge.maxTries ? "Sin intentos" : null,
      ...(carga ? { ayuda: carga.ayuda } : {}),
    },
  ];
}

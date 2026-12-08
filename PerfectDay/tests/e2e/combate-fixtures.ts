// Ola 1 de feedback del combate (D-6, D-8, A-08, P-11): batallas de La Senda retomables en una situación exacta
// (posiciones, PV, estados, orden de activación y ataques preparados), para probar la pantalla de combate sin
// depender de lo que haga la IA. Como `estados-fixtures.ts`, el registro se construye con el núcleo: eventos de
// despliegue, los eventos fabricados que colocan la escena (aplicados con `applyAll`, así el estado es coherente) y
// el primer `advance`. El cliente lo retoma como una batalla guardada.
import type { Cell, DomainEvent, MatchState } from "../../packages/rules-core/src/index";
import {
  advance,
  applyAll,
  initMatch,
  nextAccidentId,
  previewStrike,
  replay,
} from "../../packages/rules-core/src/index";
import type { Catalog } from "../../packages/content/src/index";
import { applyInitialPv, battleSetup, type RunState } from "../../packages/senda/src/index";
import {
  conPrimeraParada,
  desplegarTodas,
  marchar,
  nueva,
  SEMILLA,
  sendaCtx,
} from "./senda-fixtures";

/** «El Círculo»: Mago (hechizo que daña), Asesino (dagas con estado; contraataca) y Goliath (hacha preparada). */
export const COMPANIA = "circulo";

export interface Escenario {
  readonly state: MatchState;
  readonly catalog: Catalog;
  /** Id en la partida («A1»…) de la primera unidad viva con ese `unitId` del catálogo. */
  id(unitId: string, side?: "A" | "B"): string;
  /** Coloca la unidad en la casilla (sin gastar movimiento ni tiempo). */
  mover(id: string, to: Cell): Escenario;
  /** Deja la unidad con `pv` puntos de vida. */
  dejarEnPv(id: string, pv: number): Escenario;
  /** Fija la UT de la próxima activación de la unidad. */
  activarEn(id: string, ut: number): Escenario;
  /**
   * Aplica un estado que termina en la UT `fin` (por defecto, su duración del catálogo); `tick` adelanta su primer
   * efecto periódico a esa UT.
   */
  estado(id: string, stateId: string, fin?: number, tick?: number): Escenario;
  /** Encola un ataque preparado de `atacante` sobre `objetivo` que impacta en la UT `ut`. */
  preparar(atacante: string, objetivo: string, actionId: string, ut: number): Escenario;
  /** Retira una unidad de la batalla (ha caído). */
  derribar(id: string): Escenario;
  /** Consume `n` tiradas del generador de la partida (para elegir el resultado del siguiente golpe). */
  tiradas(n: number): Escenario;
  /** Cierra la escena: primer `advance` y registro listo para inyectar. */
  listo(): { readonly run: RunState; readonly registro: string; readonly state: MatchState };
}

/** Escena de combate de La Senda (primera parada de batalla) con la compañía pedida, lista para colocar. */
export function escenario(companyId = COMPANIA): Escenario {
  const run = desplegarTodas(marchar(conPrimeraParada("batalla", nueva(SEMILLA, companyId))));
  const ctx = sendaCtx();
  const setup = battleSetup(ctx, run);
  const init = initMatch(setup.catalog, setup.map, setup.armies, setup.seed);
  let s = applyInitialPv(replay(init.events), setup);
  const fabricados: DomainEvent[] = [];
  const emitir = (...es: DomainEvent[]) => {
    fabricados.push(...es);
    s = applyAll(s, es);
  };
  const unidad = (id: string) => {
    const u = s.units[id];
    if (!u) throw new Error(`unidad desconocida: ${id}`);
    return u;
  };
  const esc: Escenario = {
    get state() {
      return s;
    },
    catalog: setup.catalog,
    id(unitId, side = unitId.includes("rival") ? "B" : "A") {
      const u = s.unitOrder
        .map((id) => s.units[id])
        .find((x) => x?.alive && x.side === side && x.unitId === unitId);
      if (!u) throw new Error(`sin ${unitId} en el bando ${side}`);
      return u.id;
    },
    mover(id, to) {
      const u = unidad(id);
      emitir({
        type: "UnitMoved",
        unitId: id,
        from: u.pos,
        to,
        path: [u.pos, to],
        utCost: 0,
        charge: false,
      });
      return esc;
    },
    dejarEnPv(id, pv) {
      const u = unidad(id);
      const actual = u.maxPv - u.damage;
      emitir({
        type: "SpellEffectResolved",
        casterId: id,
        targetId: id,
        spellId: "escena",
        effect: "flatDamage",
        failure: false,
        rolls: [],
        hitMod: null,
        crit: false,
        weak: false,
        damageDelta: actual - pv,
      });
      return esc;
    },
    activarEn(id, ut) {
      const a = s.stack.find((x) => x.kind === "activation" && x.unitId === id);
      if (!a) throw new Error(`sin activación pendiente de ${id}`);
      emitir(
        { type: "ActivationStarted", accidentId: a.id, unitId: id, ut: s.time },
        { type: "ActivationEnded", unitId: id, accidentId: a.id, turnTime: 0, nextUt: ut },
      );
      return esc;
    },
    estado(id, stateId, fin, primerTick) {
      const def = setup.catalog.states[stateId];
      if (!def) throw new Error(`estado desconocido: ${stateId}`);
      const endsAt = fin ?? s.time + def.durationUt;
      const tick = def.tick ? (primerTick ?? s.time + def.tick.everyUt) : null;
      emitir({
        type: "StateApplied",
        targetId: id,
        stateId,
        instanceId: `st-${s.nextInstance}`,
        ut: s.time,
        endsAt,
        modifiers: def.modifiers,
        firstTickUt: tick !== null && tick <= endsAt ? tick : null,
        replacedInstanceId: null,
      });
      return esc;
    },
    preparar(atacante, objetivo, actionId, ut) {
      emitir({
        type: "PreparedAttackQueued",
        accidentId: nextAccidentId(s),
        attackerId: atacante,
        defenderId: objetivo,
        actionId,
        ut,
      });
      return esc;
    },
    derribar(id) {
      emitir({ type: "UnitDied", unitId: id, cause: "escena", purged: [] });
      return esc;
    },
    tiradas(n) {
      const id = s.unitOrder[0] ?? "A1";
      for (let i = 0; i < n; i++)
        emitir({
          type: "ChargeAttempted",
          unitId: id,
          attempt: 1,
          probability: 0,
          rolls: [0.5],
          success: false,
        });
      return esc;
    },
    listo() {
      const first = advance(s, setup.catalog);
      const state = applyAll(s, first);
      const registro = JSON.stringify({
        paradaId: setup.paradaId,
        asalto: setup.asalto,
        seed: setup.seed,
        eventos: [...init.events, ...fabricados, ...first],
      });
      return { run, registro, state };
    },
  };
  return esc;
}

/** Previsión del núcleo de un golpe en la escena (para elegir PV y comprobar lo que enseña la pantalla). */
export function previsto(e: Escenario, atacante: string, actionId: string, objetivo: string) {
  const p = previewStrike(e.state, e.catalog, {
    attackerId: atacante,
    actionId,
    targetId: objetivo,
  });
  if (!p.ok || !p.objetivo) throw new Error(`sin previsión: ${p.ok ? "sin objetivo" : p.message}`);
  return p;
}

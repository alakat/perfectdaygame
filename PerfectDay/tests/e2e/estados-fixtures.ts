// P-09: batalla de La Senda retomable con estados alterados ya aplicados, para ver sus iconos en el tablero y en la
// ventana de la unidad sin depender de que la IA lance un hechizo. El registro se construye con el núcleo: los
// eventos de despliegue, un `StateApplied` por estado (con los valores del catálogo, como lo emitiría `applyStateTo`)
// y el primer `advance`. El cliente lo retoma igual que una batalla guardada (`LocalConnection`, `resume`).
import type { DomainEvent, MatchState } from "../../packages/rules-core/src/index";
import { advance, applyAll, initMatch, replay } from "../../packages/rules-core/src/index";
import { applyInitialPv, battleSetup, type RunState } from "../../packages/senda/src/index";
import { conPrimeraParada, desplegarTodas, marchar, nueva, sendaCtx } from "./senda-fixtures";

/** Senda en batalla (primera parada, toda la compañía desplegada). */
export function sendaEnBatalla(): RunState {
  return desplegarTodas(marchar(conPrimeraParada("batalla", nueva())));
}

/**
 * Registro de batalla con `estados` (id de la unidad en la partida → ids de estado) aplicados en la UT 0, antes de la
 * primera activación. Devuelve también el estado resultante, para comprobar los datos esperados en el test.
 */
export function batallaConEstados(
  run: RunState,
  estados: Readonly<Record<string, readonly string[]>>,
): { readonly registro: string; readonly state: MatchState } {
  const ctx = sendaCtx();
  const setup = battleSetup(ctx, run);
  const init = initMatch(setup.catalog, setup.map, setup.armies, setup.seed);
  let s = applyInitialPv(replay(init.events), setup);
  const aplicados: DomainEvent[] = [];
  for (const [targetId, ids] of Object.entries(estados))
    for (const stateId of ids) {
      const def = setup.catalog.states[stateId];
      if (!def) throw new Error(`estado desconocido: ${stateId}`);
      const firstTick = def.tick ? s.time + def.tick.everyUt : null;
      const endsAt = s.time + def.durationUt;
      const e: DomainEvent = {
        type: "StateApplied",
        targetId,
        stateId,
        instanceId: `st-${s.nextInstance}`,
        ut: s.time,
        endsAt,
        modifiers: def.modifiers,
        firstTickUt: firstTick !== null && firstTick <= endsAt ? firstTick : null,
        replacedInstanceId: null,
      };
      aplicados.push(e);
      s = applyAll(s, [e]);
    }
  const first = advance(s, setup.catalog);
  s = applyAll(s, first);
  const registro = JSON.stringify({
    paradaId: setup.paradaId,
    asalto: setup.asalto,
    seed: setup.seed,
    eventos: [...init.events, ...aplicados, ...first],
  });
  return { registro, state: s };
}

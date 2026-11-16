// Recorrido de la preparación (REQ-032) con dos clientes falsos, para los tests que necesitan una partida en juego.
import { mirrorArmies } from "@perfectday/ai";
import type { GameMap } from "@perfectday/content";
import type { Army } from "@perfectday/protocol";
import { VERTICAL_SLICE_UNITS } from "../../src/content";
import type { FakePlayer } from "./FakePlayer";

/** Ejército del vertical slice de F2 (soldado + arquero, rango 1): mismo resultado que simulate() con mirrorArmies. */
export const SLICE_ARMY: Army = {
  units: VERTICAL_SLICE_UNITS.map((unitId) => ({ unitId, rank: 1 })),
};

export interface PrepPlan {
  readonly armyA?: Army;
  readonly armyB?: Army;
  readonly mapId?: string;
  /** Posiciones por bando; "auto" = despliegue automático del servidor. Por defecto las de mirrorArmies (F2). */
  readonly deployA?: readonly (readonly [number, number])[] | "auto";
  readonly deployB?: readonly (readonly [number, number])[] | "auto";
}

/** Ana crea (con `create`), Bruno entra por código y ambos llegan a EN_PARTIDA. */
export async function playThroughPrep(
  ana: FakePlayer,
  bruno: FakePlayer,
  map: GameMap,
  createOptions: Record<string, unknown> = {},
  plan: PrepPlan = {},
): Promise<void> {
  await ana.create(createOptions);
  await ana.waitPhase("LOBBY");
  await bruno.joinById(ana.room.roomId);
  await bruno.waitPhase("INVITADO");
  bruno.accept();
  await ana.waitPhase("EJERCITOS");
  await bruno.waitPhase("EJERCITOS");
  ana.submitArmy(plan.armyA ?? SLICE_ARMY);
  bruno.submitArmy(plan.armyB ?? SLICE_ARMY);
  await ana.waitPhase("MAPA");
  ana.chooseMap(plan.mapId ?? map.id);
  await ana.waitPhase("DESPLIEGUE");
  await bruno.waitPhase("DESPLIEGUE");
  const mirror = mirrorArmies(map, VERTICAL_SLICE_UNITS);
  const deploy = (p: FakePlayer, d: PrepPlan["deployA"], side: 0 | 1) => {
    if (d === "auto") p.autoDeploy();
    else p.submitDeployment(d ?? mirror[side]?.units.map((u) => u.pos) ?? []);
  };
  deploy(ana, plan.deployA, 0);
  deploy(bruno, plan.deployB, 1);
  await ana.waitPhase("LISTOS");
  await bruno.waitPhase("LISTOS");
  ana.ready();
  bruno.ready();
  await ana.waitPhase("EN_PARTIDA");
  await bruno.waitPhase("EN_PARTIDA");
}

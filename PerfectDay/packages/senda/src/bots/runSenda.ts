/**
 * Juega una senda entera con una política (ESP-009 §6, BRIEF-S §4). Las batallas pasan por battleSetup, playBattle
 * y resolveBattle: aquí no hay otro bucle de batalla. Nunca lanza: corta con `error`. DEC-054.
 */
import type { Luz } from "@perfectday/content";
import { battleSetup, playBattle, resolveBattle } from "../battle";
import { effectiveConfig } from "../clock";
import { costesDeAsalto, metricasDeCombate, type MetricasAsalto } from "./informe";
import { applyAction, createRun, legalActions } from "../run";
import type { BattleSetup, RunAction, RunState, SendaCtx } from "../types";
import type { Politica } from "./politicas";

/** Acciones de la política tras las que `runSenda` corta con `LIMITE_DE_ACCIONES`. */
export const MAX_ACCIONES = 2000;

/** Una parada de combate jugada (todos sus asaltos). */
export interface BatallaJugada {
  readonly paradaId: string;
  readonly ganada: boolean;
  /** El último asalto quedó atascado. */
  readonly atascada: boolean;
  /** UT de todos los asaltos. */
  readonly ut: number;
  /** Unidades propias eliminadas en los asaltos. */
  readonly caidas: number;
  readonly luz: Luz;
  /** Asaltos jugados. */
  readonly asaltos: number;
  /** Claves de RunUnit desplegadas en algún asalto, en orden de key (para la participación, ESP-010 §8.3). */
  readonly desplegadas: readonly string[];
  /** Métricas de combate de cada asalto, en orden (R2, S2-02). */
  readonly metricas: readonly MetricasAsalto[];
  /** Algún asalto llevaba una portadora de «Sentencia» (R2). */
  readonly conSentencia: boolean;
}

export interface ResultadoSenda {
  /** Estado final. null solo si `createRun` rechaza la entrada (entonces `error` lleva su código). */
  readonly run: RunState | null;
  readonly batallas: readonly BatallaJugada[];
  readonly acciones: readonly RunAction[];
  /** Código si la política devolvió una acción ilegal, se superó el límite de acciones o createRun falló. */
  readonly error: string | null;
  /**
   * Veces que se ofreció cada enseñanza de rival (R3, S3-04 (c)): una por ocasión (un botín o una visita al mercado)
   * en la que alguna opción o artículo la enseña. Ausente si createRun falla.
   */
  readonly ofertasDeRival?: Readonly<Record<string, number>>;
}

export function runSenda(
  ctx: SendaCtx,
  input: {
    seed: number;
    companyId: string;
    politica: Politica;
    ascension?: number;
    desbloqueos?: readonly string[];
    /** Modo de la senda (DEC-080); por defecto, el de `modos.porDefecto`. Toda política juega los dos modos. */
    muertePermanente?: boolean;
    maxEvents?: number;
    /** Acciones de la política tras las que corta con `LIMITE_DE_ACCIONES` (por defecto MAX_ACCIONES). Ampliación del contrato (R2). */
    maxAcciones?: number;
    /** Se llama con el RunState en fase "batalla", justo antes de jugarla. Su valor de retorno se ignora. */
    onBatalla?: (run: RunState) => void;
    /** Se llama con cada asalto jugado: su planteamiento y la partida (ola 7, P-18: medir golpes). */
    onAsalto?: (setup: BattleSetup, partida: ReturnType<typeof playBattle>) => void;
  },
): ResultadoSenda {
  const creada = createRun(ctx, {
    seed: input.seed,
    companyId: input.companyId,
    ...(input.ascension !== undefined ? { ascension: input.ascension } : {}),
    ...(input.desbloqueos !== undefined ? { desbloqueos: input.desbloqueos } : {}),
    ...(input.muertePermanente !== undefined ? { muertePermanente: input.muertePermanente } : {}),
  });
  if (!creada.ok) return { run: null, batallas: [], acciones: [], error: creada.code };
  let run = creada.run;
  const batallas: BatallaJugada[] = [];
  const acciones: RunAction[] = [];
  const ofertasDeRival: Record<string, number> = {};
  const ocasiones = new Set<string>();
  const ensenables = new Set(
    effectiveConfig(ctx, run.ascension).rivales.ensenables.map((e) => e.id),
  );
  const corte = (error: string): ResultadoSenda => ({
    run,
    batallas,
    acciones,
    error,
    ofertasDeRival,
  });
  // Lo acumulado en la parada de combate en curso, asalto a asalto (BRIEF-S §2, regla cerrada 5).
  const sentenciaId = effectiveConfig(ctx, run.ascension).rivales.sentencia.spellId;
  const nuevaParada = () => ({
    asaltos: 0,
    caidas: 0,
    desplegadas: new Set<string>(),
    metricas: [] as MetricasAsalto[],
  });
  let enParada = nuevaParada();
  while (run.fase !== "fin") {
    if (run.fase === "batalla") {
      input.onBatalla?.(run);
      const setup = battleSetup(ctx, run);
      const partida = playBattle(
        ctx,
        setup,
        input.maxEvents !== undefined ? { maxEvents: input.maxEvents } : {},
      );
      input.onAsalto?.(setup, partida);
      const r = resolveBattle(ctx, run, partida);
      if (!r.ok) return corte(r.code);
      enParada.metricas.push({
        ...costesDeAsalto(ctx, run),
        ...metricasDeCombate(partida.events, new Set(Object.keys(setup.unidades)), sentenciaId),
      });
      const pb = run.pendiente;
      const conSentencia =
        pb?.fase === "batalla" && pb.rival.asaltos.some((a) => a.units.some((u) => u.sentencia));
      const ev = r.eventos.find((e) => e.tipo === "batallaResuelta");
      enParada.asaltos += 1;
      enParada.caidas += Object.entries(setup.unidades).filter(
        ([id]) => partida.state.units[id]?.alive === false,
      ).length;
      for (const key of Object.values(setup.unidades)) enParada.desplegadas.add(key);
      // La parada termina al ganar su último asalto o al no ganar uno; si quedan asaltos, la fase vuelve a
      // "despliegue" y la política elige el relevo.
      if (ev?.tipo === "batallaResuelta") {
        batallas.push({
          paradaId: ev.paradaId,
          ganada: ev.ganada,
          atascada: partida.atascada,
          ut: ev.ut,
          caidas: enParada.caidas,
          luz: ev.luz,
          asaltos: enParada.asaltos,
          desplegadas: [...enParada.desplegadas].sort(
            (a, b) => Number(a.slice(1)) - Number(b.slice(1)),
          ),
          metricas: enParada.metricas,
          conSentencia,
        });
        enParada = nuevaParada();
      }
      run = r.run;
      continue;
    }
    anotarOfertas(run, ensenables, ocasiones, ofertasDeRival);
    if (acciones.length >= (input.maxAcciones ?? MAX_ACCIONES)) return corte("LIMITE_DE_ACCIONES");
    const accion = input.politica(ctx, run, legalActions(ctx, run));
    acciones.push(accion);
    const r = applyAction(ctx, run, accion);
    if (!r.ok) return corte(r.code);
    run = r.run;
  }
  return { run, batallas, acciones, error: null, ofertasDeRival };
}

/** Anota las enseñanzas de rival que ofrece el botín o el mercado pendiente, una vez por ocasión (S3-04 (c)). */
function anotarOfertas(
  run: RunState,
  ensenables: ReadonlySet<string>,
  ocasiones: Set<string>,
  ofertas: Record<string, number>,
): void {
  const p = run.pendiente;
  if (p?.fase !== "botin" && p?.fase !== "mercado") return;
  const ocasion = `${p.fase}:${p.paradaId}`;
  if (ocasiones.has(ocasion)) return;
  ocasiones.add(ocasion);
  const ids = new Set<string>();
  if (p.fase === "botin") {
    for (const o of p.opciones)
      for (const e of o.efectos) if (e.kind === "ensenanza" && ensenables.has(e.id)) ids.add(e.id);
  } else {
    for (const a of p.articulos)
      if (a.ensenanza && ensenables.has(a.ensenanza.id)) ids.add(a.ensenanza.id);
  }
  for (const id of ids) ofertas[id] = (ofertas[id] ?? 0) + 1;
}

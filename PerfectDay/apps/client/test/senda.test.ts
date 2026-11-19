// Ola 3, carril C (R1): sesión de La Senda en el cliente, adaptador a LocalConnection, guardado, unidad más
// valiosa y formato del reloj de la senda (DEC-054, DEC-055). Sin números de balance: todo se lee del núcleo.
import { describe, expect, it } from "vitest";
import {
  applyAction,
  createRun,
  legalActions,
  mostValuable,
  playBattle,
  serializeRun,
  slotAt,
  type RunState,
  type SendaCtx,
} from "@perfectday/senda";
import { battleReport } from "../src/game/battleReport";
import type { StorageLike } from "../src/game/dailyChallenge";
import { sendaContext } from "../src/game/senda/context";
import { formatDuracion, formatHora, formatReloj, parseSemilla } from "../src/game/senda/format";
import {
  aplicar,
  prepararBatalla,
  resolver,
  sendaConnectionOptions,
} from "../src/game/senda/session";
import { loadRun, saveRun, SENDA_RUN_KEY } from "../src/game/senda/storage";
import { LocalConnection } from "../src/net/LocalConnection";
import { evidence, manualScheduler } from "./support";

function contexto(): SendaCtx {
  const r = sendaContext();
  if (!r.ok) throw new Error(r.errors.join("; "));
  return r.ctx;
}

function nueva(
  ctx: SendaCtx,
  seed: number,
  companyId = ctx.config.companias[0]?.id ?? "",
): RunState {
  const r = createRun(ctx, { seed, companyId });
  if (!r.ok) throw new Error(`${r.code}: ${r.message}`);
  return r.run;
}

function act(ctx: SendaCtx, run: RunState, action: Parameters<typeof applyAction>[2]): RunState {
  const r = applyAction(ctx, run, action);
  if (!r.ok) throw new Error(`${r.code}: ${r.message}`);
  return r.run;
}

/** Marcha a la primera parada y despliega a toda la compañía que quepa. */
function enBatalla(ctx: SendaCtx, run: RunState): RunState {
  const marcha = legalActions(ctx, run).find((a) => a.type === "elegirParada");
  if (!marcha) throw new Error("sin parada elegible");
  const r = act(ctx, run, marcha);
  const desp = legalActions(ctx, r).filter((a) => a.type === "desplegar");
  const mayor = desp.reduce((m, a) =>
    a.type === "desplegar" && m.type === "desplegar" && a.unidades.length > m.unidades.length
      ? a
      : m,
  );
  return act(ctx, r, mayor);
}

/** Almacenamiento en memoria; con `lanza`, cada escritura lanza (cuota agotada). */
function memoria(lanza = false): StorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => {
      if (lanza) throw new DOMException("cuota", "QuotaExceededError");
      data.set(k, v);
    },
  };
}

describe("TC-473 La Senda en el cliente: adaptador, sesión, guardado, unidad más valiosa y reloj", () => {
  const ctx = contexto();

  it("TC-473 el adaptador da a la partida los PV iniciales de la compañía y los atributos de battleSetup", () => {
    // Una unidad herida para que los PV iniciales no sean los máximos.
    const base = nueva(ctx, 4242);
    const herida: RunState = {
      ...base,
      compania: base.compania.map((u, i) => (i === 0 ? { ...u, pv: Math.max(1, u.pv - 3) } : u)),
    };
    const run = enBatalla(ctx, herida);
    const setup = prepararBatalla(ctx, run);
    expect(setup).not.toBeNull();
    if (!setup) return;
    const conn = new LocalConnection({
      ...sendaConnectionOptions(setup, 0),
      scheduler: manualScheduler(),
    });
    const s = conn.getState();
    const filas: unknown[] = [];
    for (const army of setup.armies) {
      army.units.forEach((u, i) => {
        const id = `${army.side}${i + 1}`;
        const mu = s.units[id];
        expect(mu, id).toBeDefined();
        if (!mu) return;
        expect(mu.attrs).toEqual(u.attrs);
        expect(mu.maxPv - mu.damage).toBe(setup.pvIniciales[id]);
        filas.push({ id, pv: mu.maxPv - mu.damage, attrs: mu.attrs });
      });
    }
    // Bando A: los PV iniciales son los de la compañía (RunUnit.pv).
    for (const [id, key] of Object.entries(setup.unidades)) {
      const u = run.compania.find((x) => x.key === key);
      const mu = s.units[id];
      expect(mu && mu.maxPv - mu.damage).toBe(u?.pv);
    }
    expect(conn.controlledSides).toEqual(["A"]);
    conn.close();
    evidence("TC-473", "adaptador.json", { paradaId: setup.paradaId, luz: setup.luz, filas });
  });

  it("TC-473 sin almacenamiento y con uno que lanza al escribir, la senda sigue y avisa de que no guarda", () => {
    const run = nueva(ctx, 7);
    const marcha = legalActions(ctx, run).find((a) => a.type === "elegirParada");
    if (!marcha) throw new Error("sin parada");

    const sin = aplicar(ctx, run, marcha, null);
    expect(sin.ok && sin.guardado).toBe(false);
    expect(sin.ok && sin.run.reloj).toBeGreaterThan(run.reloj);
    expect(saveRun(null, run)).toBe(false);
    expect(loadRun(null, ctx)).toEqual({ kind: "vacio" });

    const lanza = memoria(true);
    const conCuota = aplicar(ctx, run, marcha, lanza);
    expect(conCuota.ok).toBe(true);
    expect(conCuota.ok && conCuota.guardado).toBe(false);
    expect(lanza.data.size).toBe(0);
    const lecturaRota: StorageLike = {
      getItem: () => {
        throw new DOMException("denegado", "SecurityError");
      },
      setItem: () => undefined,
    };
    expect(loadRun(lecturaRota, ctx)).toEqual({ kind: "vacio" });

    const bien = memoria();
    const ok = aplicar(ctx, run, marcha, bien);
    expect(ok.ok && ok.guardado).toBe(true);
    const leido = loadRun(bien, ctx);
    expect(leido.kind).toBe("valido");
    expect(leido.kind === "valido" && serializeRun(leido.run)).toBe(ok.ok && serializeRun(ok.run));

    // Un rechazo del núcleo no guarda nada.
    const rechazo = aplicar(ctx, run, { type: "elegirParada", paradaId: "no-existe" }, bien);
    expect(rechazo.ok).toBe(false);

    // Guardados que no se pueden cargar.
    const roto = memoria();
    roto.data.set(SENDA_RUN_KEY, "{roto");
    expect(loadRun(roto, ctx)).toEqual({ kind: "invalido", code: "FORMATO" });
    roto.data.set(SENDA_RUN_KEY, JSON.stringify({ ...run, configHash: "sha256:otra" }));
    expect(loadRun(roto, ctx)).toEqual({ kind: "invalido", code: "CONFIG_DISTINTA" });
    evidence("TC-473", "sesion-sin-guardado.json", {
      sinAlmacenamiento: sin.ok && { guardado: sin.guardado, reloj: sin.run.reloj },
      cuotaAgotada: conCuota.ok && { guardado: conCuota.guardado },
      rechazo: !rechazo.ok && rechazo.code,
    });
  });

  it("TC-473 resolver dos veces la misma batalla no cambia el estado la segunda", () => {
    const run = enBatalla(ctx, nueva(ctx, 99));
    const setup = prepararBatalla(ctx, run);
    if (!setup) throw new Error("sin batalla");
    const { state, events } = playBattle(ctx, setup);
    const store = memoria();
    const primera = resolver(ctx, run, setup.paradaId, { state, events }, store);
    expect(primera?.ok).toBe(true);
    if (!primera?.ok) return;
    const guardadoTrasPrimera = store.data.get(SENDA_RUN_KEY);
    const segunda = resolver(ctx, primera.run, setup.paradaId, { state, events }, store);
    expect(segunda).toBeNull();
    expect(store.data.get(SENDA_RUN_KEY)).toBe(guardadoTrasPrimera);
    // Otra parada: tampoco resuelve.
    expect(resolver(ctx, run, "otra-parada", { state, events }, store)).toBeNull();
    expect(prepararBatalla(ctx, primera.run)).toBeNull();
    evidence("TC-473", "resolver-dos-veces.json", {
      paradaId: setup.paradaId,
      faseTrasPrimera: primera.run.fase,
      segunda,
    });
  });

  it("TC-473 mostValuable coincide con battleReport().mvp.A en 20 batallas jugadas con playBattle", () => {
    const filas: {
      seed: number;
      companyId: string;
      mostValuable: string | null;
      mvp: string | null;
    }[] = [];
    const companias = ctx.config.companias.map((c) => c.id);
    for (let i = 0; i < 20; i++) {
      const seed = 1000 + i;
      const companyId = companias[i % companias.length] ?? "";
      const run = enBatalla(ctx, nueva(ctx, seed, companyId));
      const setup = prepararBatalla(ctx, run);
      if (!setup) throw new Error("sin batalla");
      const { state, events } = playBattle(ctx, setup);
      const mv = mostValuable(events, state, "A");
      const mvp = battleReport(events, state).mvp.A;
      expect(mv, `semilla ${seed}`).toBe(mvp);
      filas.push({ seed, companyId, mostValuable: mv, mvp });
    }
    evidence("TC-473", "unidad-mas-valiosa.json", filas);
  }, 120_000);

  it("TC-473 el día y la hora de la cabecera en los cambios de franja y de día", () => {
    const franjas = ctx.config.reloj.franjas;
    const casos: { reloj: number; texto: string; franja: string }[] = [];
    const anotar = (reloj: number) =>
      casos.push({ reloj, texto: formatReloj(reloj), franja: slotAt(ctx.config, reloj) });
    for (const dia of [0, 1, 2]) {
      for (const f of franjas) {
        const reloj = dia * 1440 + f.desde;
        anotar(reloj - 1);
        anotar(reloj);
        expect(slotAt(ctx.config, reloj)).toBe(f.id);
        const h = Math.floor(f.desde / 60);
        const m = f.desde % 60;
        expect(formatReloj(reloj)).toBe(
          `Día ${dia + 1} · ${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`,
        );
      }
      anotar(dia * 1440 + 1439);
      anotar((dia + 1) * 1440);
      expect(formatReloj(dia * 1440 + 1439)).toBe(`Día ${dia + 1} · 23:59`);
      expect(formatReloj((dia + 1) * 1440)).toBe(`Día ${dia + 2} · 00:00`);
    }
    expect(formatReloj(ctx.config.reloj.inicio)).toBe(
      `Día 1 · ${formatHora(ctx.config.reloj.inicio)}`,
    );
    expect(formatDuracion(150)).toBe("2 h 30 min");
    expect(formatDuracion(45)).toBe("45 min");
    expect(formatDuracion(120)).toBe("2 h");
    expect(parseSemilla("0")).toBe(0);
    expect(parseSemilla("4294967295")).toBe(4294967295);
    expect(parseSemilla("4294967296")).toBeNull();
    expect(parseSemilla("12ab")).toBeNull();
    expect(parseSemilla("-3")).toBeNull();
    expect(parseSemilla("1.5")).toBeNull();
    expect(parseSemilla("")).toBeNull();
    evidence("TC-473", "formato-reloj.json", casos);
  });
});

/**
 * TC-496 (HU-048, feliz) y TC-497 (HU-048, error): malos encuentros al marchar de noche y al acampar al raso, y
 * sus límites. Configuraciones de prueba con probabilidad 0 y 1; números desde ctx.config.
 */
import { stableHash } from "@perfectday/content";
import { describe, expect, it } from "vitest";
import {
  applyAction,
  arrivals,
  legalActions,
  parseRun,
  restOptions,
  serializeRun,
  type MalEncuentroDef,
  type Parada,
  type RunAction,
  type RunState,
  type SendaCtx,
} from "../src";
import { act, fakeOutcome, lineal, newRun, resolve, toBattle, withConfig } from "./helpers";
import { clone, evidence, sendaCtx } from "./support";

const real = sendaCtx();
const lista = real.config.malosEncuentros.lista;
/** Primer reloj (tramos desde el alba del día 1) de una franja del día indicado, más `mas` tramos. */
const inicioFranja = (c: SendaCtx, id: string, dia = 1, mas = 0): number => {
  const T = c.config.reloj.tramosPorFranja;
  const idx = c.config.reloj.franjas.findIndex((f) => f.id === id);
  return (dia - 1) * 4 * T + Math.max(0, idx) * T + mas;
};
/** Un tramo después del comienzo de la franja de noche del día 2. */
const NOCHE = inicioFranja(real, "noche", 2, 1);

function ctxWith(prob: number, defs: readonly MalEncuentroDef[] = lista): SendaCtx {
  return withConfig(lineal(real), (c) => {
    c.malosEncuentros = {
      ...real.config.malosEncuentros,
      probMarchaNocturna: prob,
      probAlRaso: prob,
      lista: defs,
    };
  });
}
/** Senda en el mapa ante a1e1p0 con el reloj indicado. */
function at(
  c: SendaCtx,
  reloj: number,
  f: (r: ReturnType<typeof clone>) => void = () => {},
): RunState {
  const r = clone(newRun(c, 12, "guardia"));
  r.reloj = reloj;
  r.ultimaAcampada = reloj;
  r.provisiones = 200;
  f(r);
  return r as RunState;
}
const firstOption = (c: SendaCtx, r: RunState): RunAction => {
  const a = legalActions(c, r).find((x) => x.type === "elegirOpcion");
  if (!a) throw new Error("sin opción");
  return a;
};
const tramosOpcion = (r: RunState, a: RunAction) => {
  const p = r.pendiente;
  const o =
    p?.fase === "malEncuentro" && a.type === "elegirOpcion"
      ? p.opciones.find((x) => x.id === a.opcionId)
      : undefined;
  return o?.coste.tramos ?? 0;
};
/** Un tramo después del comienzo de la primera franja con luz de día del día 1. */
const dia = (c: SendaCtx) =>
  inicioFranja(c, c.config.reloj.franjas.find((f) => f.luz === "dia")?.id ?? "dia", 1, 1);

describe("TC-496 malos encuentros", () => {
  it("TC-496 de día no sale nunca; de noche con probabilidad 1 sale y tras elegir se llega con el reloj de la marcha más el de la opción", () => {
    const c = ctxWith(1);
    const deDia = at(c, dia(c));
    expect(arrivals(c, deDia)[0]?.riesgo).toBe(0);
    expect(act(c, deDia, { type: "elegirParada", paradaId: "a1e1p0" }).fase).toBe("despliegue");
    const run = at(c, NOCHE);
    const ll = arrivals(c, run)[0];
    expect(ll?.riesgo).toBe(1);
    const mal = act(c, run, { type: "elegirParada", paradaId: "a1e1p0" });
    expect(mal.fase).toBe("malEncuentro");
    expect(mal.reloj).toBe(run.reloj);
    expect(mal.malosEncuentrosActo).toBe(1);
    const p = mal.pendiente;
    expect(p?.fase === "malEncuentro" && p.origen).toBe("marcha");
    expect(p?.fase === "malEncuentro" && p.destino).toBe("a1e1p0");
    const a = firstOption(c, mal);
    const next = act(c, mal, a);
    expect(next.fase).toBe("despliegue");
    expect(next.reloj - run.reloj).toBe((ll?.tramos ?? 0) + tramosOpcion(mal, a));
    evidence("TC-496", "marcha-nocturna.json", { pendiente: p, eventos: next.cronica.slice(-6) });
  });

  it("TC-496 al raso con probabilidad 1 sale al acampar y tras elegir el descanso se completa", () => {
    const c = ctxWith(1);
    const run = at(c, dia(c));
    const o = restOptions(c, run).find((x) => x.descanso === "acamparAlba");
    expect(o?.riesgo).toBe(1);
    expect(restOptions(c, run).find((x) => x.descanso === "alto")?.riesgo).toBe(0);
    const mal = act(c, run, { type: "descansar", descanso: "acamparAlba" });
    expect(mal.fase).toBe("malEncuentro");
    expect(mal.pendiente?.fase === "malEncuentro" && mal.pendiente.origen).toBe("acampada");
    const next = act(c, mal, firstOption(c, mal));
    expect(next.fase).toBe("mapa");
    expect(next.reloj).toBe(o?.hasta);
    expect(next.ultimaAcampada).toBe(o?.hasta);
    expect(
      next.cronica.some((e) => e.tipo === "descansoHecho" && e.descanso === "acamparAlba"),
    ).toBe(true);
  });

  it("TC-496 con probabilidad 0 no sale ni de noche ni al raso", () => {
    const c = ctxWith(0);
    const run = at(c, NOCHE);
    expect(arrivals(c, run)[0]?.riesgo).toBe(0);
    expect(act(c, run, { type: "elegirParada", paradaId: "a1e1p0" }).fase).toBe("despliegue");
    expect(act(c, at(c, dia(c)), { type: "descansar", descanso: "acamparAlba" }).fase).toBe("mapa");
  });

  it("TC-496 cada mal encuentro del senda.json real se resuelve por todas sus opciones", () => {
    expect(lista.length).toBeGreaterThan(0);
    expect(new Set(lista.map((d) => d.id)).size).toBe(lista.length);
    const out: Record<string, string[]> = {};
    for (const def of lista) {
      const c = ctxWith(1, [def]);
      const mal = def.cuando.includes("marcha")
        ? act(c, at(c, NOCHE), { type: "elegirParada", paradaId: "a1e1p0" })
        : act(c, at(c, dia(c)), { type: "descansar", descanso: "acamparAlba" });
      expect(mal.fase).toBe("malEncuentro");
      const ops = mal.pendiente?.fase === "malEncuentro" ? mal.pendiente.opciones : [];
      expect(ops).toHaveLength(def.opciones.length);
      for (const o of ops) {
        const res = applyAction(c, mal, { type: "elegirOpcion", opcionId: o.id });
        expect(res.ok).toBe(true);
      }
      out[def.id] = ops.map((o) => o.id);
    }
    evidence("TC-496", "malos-encuentros-reales.json", out);
  });
});

describe("TC-497 [alternativo] límites de los malos encuentros", () => {
  it("TC-497 [alternativo] no más de maxPorActo por acto; el contador vuelve a 0 tras el jefe", () => {
    const c = ctxWith(1);
    const max = c.config.malosEncuentros.maxPorActo;
    const run = at(c, NOCHE, (r) => (r.malosEncuentrosActo = max));
    expect(arrivals(c, run)[0]?.riesgo).toBe(0);
    expect(restOptions(c, run).every((o) => o.riesgo === 0)).toBe(true);
    expect(act(c, run, { type: "elegirParada", paradaId: "a1e1p0" }).fase).toBe("despliegue");
    // Tras vencer al jefe de un acto no final, el contador vuelve a 0.
    const dos = withConfig(c, (x) => (x.actos = real.config.actos.slice(0, 2)));
    const r = clone(newRun(dos, 12));
    const jefe = (Object.values(r.paradas) as Parada[]).find(
      (p) => p.acto === 1 && p.tipo === "jefe",
    ) as Parada;
    // Una parada de la etapa anterior al jefe.
    r.visitadas = (Object.values(r.paradas) as Parada[])
      .filter((p) => p.acto === 1 && p.etapa === jefe.etapa - 1)
      .map((p) => p.id)
      .slice(0, 1);
    r.malosEncuentrosActo = max;
    const b = toBattle(dos, act(dos, r as RunState, { type: "elegirParada", paradaId: jefe.id }));
    const after = resolve(dos, b, fakeOutcome(dos, b, { winner: "A", time: 50 }));
    expect(after.malosEncuentrosActo).toBe(0);
  });

  it("TC-497 [alternativo] el Brasero anula el riesgo al raso; en un campamento no hay riesgo", () => {
    const c = ctxWith(1);
    const brasero = c.config.reliquias.lista.find((r) =>
      r.efectos.some((e) => e.kind === "sinRiesgoAlRaso"),
    );
    const run = at(c, dia(c), (r) => (r.reliquias = [brasero?.id]));
    expect(restOptions(c, run).every((o) => o.riesgo === 0)).toBe(true);
    expect(act(c, run, { type: "descansar", descanso: "acamparAlba" }).fase).toBe("mapa");
    // Mapa lineal: el campamento de la última etapa, tras visitar las anteriores.
    const p1 = Object.values(at(c, 0).paradas).filter((p) => p.acto === 1);
    const campId = p1.find((p) => p.tipo === "campamento");
    if (!campId) throw new Error("acto 1 sin campamento");
    const camp = at(c, dia(c), (r) => {
      r.visitadas = p1
        .filter((p) => p.etapa < campId.etapa)
        .sort((a, b) => a.etapa - b.etapa)
        .map((p) => p.id);
    });
    const enCamp = act(c, camp, { type: "elegirParada", paradaId: campId.id });
    expect(
      enCamp.pendiente?.fase === "campamento" &&
        enCamp.pendiente.descansos.every((d) => d.riesgo === 0),
    ).toBe(true);
    expect(act(c, enCamp, { type: "campamento", accion: "acamparAlba" }).fase).toBe("mapa");
  });

  it("TC-497 [alternativo] una opción impagable no está disponible y queda otra; herir no baja de 1 PV", () => {
    const ladrones = lista.find(
      (d) => d.opciones.some((o) => (o.coste?.provisiones ?? 0) > 0) && d.cuando.includes("marcha"),
    );
    if (!ladrones) throw new Error("sin mal encuentro con coste");
    const c = ctxWith(1, [ladrones]);
    const mal = act(
      c,
      at(c, NOCHE, (r) => (r.provisiones = 0)),
      { type: "elegirParada", paradaId: "a1e1p0" },
    );
    const ops = mal.pendiente?.fase === "malEncuentro" ? mal.pendiente.opciones : [];
    const cara = ops.find((o) => o.coste.provisiones > 0);
    expect(cara).toMatchObject({ disponible: false, motivo: "PROVISIONES_INSUFICIENTES" });
    expect(ops.some((o) => o.disponible)).toBe(true);
    const herir = lista.find((d) =>
      d.opciones.some((o) => o.efectos.some((e) => e.kind === "herir")),
    );
    if (!herir) throw new Error("sin herir");
    const h = ctxWith(1, [herir]);
    const m2 = act(
      h,
      at(h, NOCHE, (r) => r.compania.forEach((u: { pv: number }) => (u.pv = 1))),
      { type: "elegirParada", paradaId: "a1e1p0" },
    );
    const op = herir.opciones.find((o) => o.efectos.some((e) => e.kind === "herir"));
    const after = act(h, m2, { type: "elegirOpcion", opcionId: op?.id ?? "" });
    expect(after.compania.every((u) => u.pv >= 1)).toBe(true);
  });

  it("TC-497 [alternativo] descansoSinCura deja el descanso sin cura", () => {
    const pes = lista.find((d) =>
      d.opciones.some((o) => o.efectos.some((e) => e.kind === "descansoSinCura")),
    );
    if (!pes) throw new Error("sin descansoSinCura");
    const c = ctxWith(1, [pes]);
    const run = at(c, dia(c), (r) => r.compania.forEach((u: { pv: number }) => (u.pv = 1)));
    const mal = act(c, run, { type: "descansar", descanso: "acamparAlba" });
    const op = pes.opciones.find((o) => o.efectos.some((e) => e.kind === "descansoSinCura"));
    const after = act(c, mal, { type: "elegirOpcion", opcionId: op?.id ?? "" });
    expect(after.compania.every((u) => u.pv === 1)).toBe(true);
    const otra = pes.opciones.find((o) => o !== op);
    const cura = applyAction(c, mal, { type: "elegirOpcion", opcionId: otra?.id ?? "" });
    expect(cura.ok && cura.run.compania.some((u) => u.pv > 1)).toBe(true);
  });

  it("TC-497 [alternativo] un guardado en fase malEncuentro se recupera sin repetir el sorteo", () => {
    const c = ctxWith(1);
    const mal = act(c, at(c, NOCHE), { type: "elegirParada", paradaId: "a1e1p0" });
    const back = parseRun(c, serializeRun(mal));
    if (!back.ok) throw new Error(back.code);
    expect(stableHash(back.run)).toBe(stableHash(mal));
    const a = firstOption(c, mal);
    expect(stableHash(act(c, back.run, a))).toBe(stableHash(act(c, mal, a)));
    evidence("TC-497", "guardado-mal-encuentro.json", back.run.pendiente);
  });
});

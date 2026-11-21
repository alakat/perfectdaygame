/**
 * TC-645 (feliz): «cauto» compra una plaza según su regla y despliega llenando las plazas. TC-646 (feliz): «cauto» con
 * muerte permanente no arriesga a una herida si hay reserva más sana y recluta cuando le faltan unidades.
 * TC-647 (alternativo): fase o acción desconocidas, primera acción legal. REQ-082, ESP-010 §5.6, BRIEF-S §3.
 */
import { describe, expect, it } from "vitest";
import {
  CAUTO,
  POLITICAS,
  applyAction,
  aleatorio,
  cauto,
  cautoCompraPlaza,
  codicioso,
  costeAcampada,
  legalActions,
  slotOffer,
  unitMaxPv,
  type Parada,
  type Politica,
  type RunAction,
  type RunState,
  type RunUnit,
} from "../src";
import { enterStop } from "../src/stops";
import { act, newRun, withConfig } from "./helpers";
import { evidence, sendaCtx } from "./support";

/**
 * Configuración de prueba: el umbral de malherida por debajo de la reserva de «cauto» con muerte permanente
 * (CAUTO.reservaMuerte), para que una unidad pueda estar herida sin estar malherida (ESP-012 §8.1: no depende del
 * `caidas.umbralMalherida` de senda.json).
 */
const ctx = withConfig(sendaCtx(), (c) => {
  c.caidas.umbralMalherida = CAUTO.reservaMuerte / 2;
});
const elige = (p: Politica, run: RunState): RunAction => p(ctx, run, legalActions(ctx, run));

/** Copia de una unidad con otra clave (y, si se pide, otra unidad del catálogo). */
const copia = (u: RunUnit, key: string, unitId = u.unitId): RunUnit => ({
  ...u,
  key,
  unitId,
  nombre: `Copia ${key}`,
});

/** La Guardia con `n` unidades (copias de u3 a partir de la cuarta), en el modo pedido. */
function guardiaDe(n: number, muertePermanente: boolean, extra: Partial<RunState> = {}): RunState {
  const base = newRun(ctx, 3, "guardia", { muertePermanente });
  const u3 = base.compania[2] as RunUnit;
  const compania = [...base.compania];
  for (let i = compania.length + 1; i <= n; i++) compania.push(copia(u3, `u${i}`));
  return { ...base, compania: compania.slice(0, n), unidadesCreadas: n, ...extra };
}

/** Senda dentro de un mercado o un campamento generado por el núcleo (enterStop). */
function enParada(run: RunState, tipo: "mercado" | "campamento"): RunState {
  const parada: Parada = { id: "a1e2p0", acto: 1, etapa: 2, tipo, siguientes: [], entrada: null };
  return enterStop(ctx, { ...run, paradas: { ...run.paradas, [parada.id]: parada } }, parada, []);
}

/** Llega a la primera parada elegible (fase "despliegue") y fija la luz de la batalla. */
function aDesplegar(run: RunState, luz: "dia" | "noche" = "dia"): RunState {
  const a = legalActions(ctx, run).find((x) => x.type === "elegirParada");
  if (!a) throw new Error("sin parada");
  const r = act(ctx, run, a);
  const p = r.pendiente;
  if (p?.fase !== "despliegue") throw new Error("sin despliegue");
  return { ...r, pendiente: { ...p, luz } };
}

/** Copia con los PV de algunas unidades a una fracción de su máximo (mínimo 1). */
const conPv = (run: RunState, f: Readonly<Record<string, number>>): RunState => ({
  ...run,
  compania: run.compania.map((u) =>
    f[u.key] === undefined
      ? u
      : { ...u, pv: Math.max(1, Math.round(unitMaxPv(ctx, run, u.key) * (f[u.key] ?? 1))) },
  ),
});

/** Juega una política en la parada (mercado o campamento) hasta salir de ella; devuelve sus acciones. */
function jugarParada(p: Politica, run: RunState): { acciones: RunAction[]; run: RunState } {
  let r = run;
  const acciones: RunAction[] = [];
  const fase = r.fase;
  for (let i = 0; i < 20 && r.fase === fase; i++) {
    const a = elige(p, r);
    acciones.push(a);
    const res = applyAction(ctx, r, a);
    if (!res.ok) throw new Error(`${res.code}: ${JSON.stringify(a)}`);
    r = res.run;
  }
  return { acciones, run: r };
}

/** Precio de la recluta más barata a la venta en un mercado. */
function reclutaMasBarata(run: RunState): number {
  const p = run.pendiente;
  if (p?.fase !== "mercado") throw new Error("sin mercado");
  const precios = p.articulos.filter((a) => a.tipo === "recluta").map((a) => a.coste.provisiones);
  return Math.min(...precios);
}

describe("TC-645 cauto compra plaza y despliega según la regla", () => {
  const registro: Record<string, unknown> = {};

  it("TC-645 con una unidad en la reserva compra la plaza solo si le quedan dos acampadas pagadas", () => {
    const base = guardiaDe(4, false);
    const precio = slotOffer(ctx, { ...base, fase: "mercado" }).precio ?? 0;
    const justo = precio + 2 * costeAcampada(ctx, base, 4);
    const conJusto = enParada({ ...base, provisiones: justo }, "mercado");
    expect(cautoCompraPlaza(ctx, conJusto, legalActions(ctx, conJusto))).toBe(true);
    const { acciones, run } = jugarParada(cauto, conJusto);
    expect(acciones[0]).toEqual({ type: "comprarPlaza" });
    expect(run.plazas).toBe(base.plazas + 1);
    expect(run.fase).toBe("mapa");
    const corto = enParada({ ...base, provisiones: justo - 1 }, "mercado");
    expect(cautoCompraPlaza(ctx, corto, legalActions(ctx, corto))).toBe(false);
    expect(elige(cauto, corto)).toEqual({ type: "salirDelMercado" });
    registro.conReserva = { precio, justo, acciones };
  });

  it("TC-645 sin reserva compra la plaza si además puede pagar una recluta que la ocupe, y la recluta", () => {
    const base = guardiaDe(3, false);
    const mercado = enParada({ ...base, provisiones: 1000 }, "mercado");
    const precio = slotOffer(ctx, mercado).precio ?? 0;
    const justo = precio + reclutaMasBarata(mercado) + 2 * costeAcampada(ctx, base, 4);
    const conJusto = enParada({ ...base, provisiones: justo }, "mercado");
    const { acciones, run } = jugarParada(cauto, conJusto);
    expect(acciones[0]).toEqual({ type: "comprarPlaza" });
    expect(acciones[1]?.type === "comprar" && acciones[1].articuloId.startsWith("recluta.")).toBe(
      true,
    );
    expect(run.compania).toHaveLength(4);
    expect(run.plazas).toBe(4);
    const corto = enParada(
      { ...base, provisiones: precio + reclutaMasBarata(mercado) - 1 },
      "mercado",
    );
    expect(elige(cauto, corto)).toEqual({ type: "salirDelMercado" });
    // En el campamento, la misma regla con el recluta del campamento (muerte permanente).
    const camp = enParada({ ...guardiaDe(4, true), provisiones: justo + 1000 }, "campamento");
    expect(elige(cauto, camp)).toEqual({ type: "comprarPlaza" });
    registro.sinReserva = { precio, justo, acciones };
  });

  it("TC-645 despliega llenando las plazas: primero la luz de la batalla, nunca una malherida si sobra una sana", () => {
    // Cinco unidades y cuatro plazas: u5 es nocturna (asesino) y la batalla es de día.
    const base = guardiaDe(4, false);
    const u3 = base.compania[2] as RunUnit;
    const cinco: RunState = {
      ...base,
      plazas: 4,
      compania: [...base.compania, copia(u3, "u5", "unit.assassin")],
      unidadesCreadas: 5,
    };
    const dia = aDesplegar(cinco, "dia");
    expect(dia.pendiente?.fase === "despliegue" && dia.pendiente.maximo).toBe(4);
    expect(elige(cauto, dia)).toEqual({ type: "desplegar", unidades: ["u1", "u2", "u3", "u4"] });
    // De noche la nocturna entra y queda fuera la de menos PV entre las diurnas.
    const noche = aDesplegar(conPv(cinco, { u2: 0.8 }), "noche");
    expect(elige(cauto, noche)).toEqual({ type: "desplegar", unidades: ["u1", "u3", "u4", "u5"] });
    // Con una malherida y cuatro sanas, la malherida se queda en la reserva aunque su luz sea la buena.
    const mal = ctx.config.caidas.umbralMalherida / 2;
    const conMal = aDesplegar(conPv(cinco, { u5: mal }), "noche");
    expect(elige(cauto, conMal)).toEqual({
      type: "desplegar",
      unidades: ["u1", "u2", "u3", "u4"],
    });
    registro.despliegue = { dia: elige(cauto, dia), noche: elige(cauto, noche) };
    evidence("TC-645", "cauto-plazas.json", registro);
  });
});

describe("TC-646 cauto con muerte permanente: reserva y reclutas", () => {
  const registro: Record<string, unknown> = {};

  it("TC-646 no despliega a una unidad por debajo del 50 % si la reserva tiene otra más sana; en el modo clásico, sí", () => {
    // u1 a u3 diurnas (u1 al 40 %, sin llegar a malherida) y u4 nocturna sana; batalla de día y 3 plazas.
    const crear = (muertePermanente: boolean): RunState => {
      const base = guardiaDe(3, muertePermanente);
      const u3 = base.compania[2] as RunUnit;
      return conPv(
        { ...base, compania: [...base.compania, copia(u3, "u4", "unit.assassin")] },
        { u1: 0.4 },
      );
    };
    const permanente = aDesplegar(crear(true));
    expect(permanente.pendiente?.fase === "despliegue" && permanente.pendiente.malheridas).toEqual(
      [],
    );
    expect(elige(cauto, permanente)).toEqual({
      type: "desplegar",
      unidades: ["u2", "u3", "u4"],
    });
    // Sin muerte permanente manda la luz: las tres diurnas.
    expect(elige(cauto, aDesplegar(crear(false)))).toEqual({
      type: "desplegar",
      unidades: ["u1", "u2", "u3"],
    });
    // Sin reserva más sana, la herida ocupa su plaza.
    const sinReserva = aDesplegar(conPv(guardiaDe(3, true), { u1: 0.4 }));
    expect(elige(cauto, sinReserva)).toEqual({
      type: "desplegar",
      unidades: ["u1", "u2", "u3"],
    });
    registro.despliegue = "u1 al 40 % se queda en la reserva solo con muerte permanente";
  });

  it("TC-646 con menos unidades vivas que plazas recluta: en el campamento, en el mercado y yendo al campamento", () => {
    // Una muerta: dos unidades para tres plazas.
    const dos = guardiaDe(2, true, { provisiones: 200 });
    const camp = enParada(dos, "campamento");
    const pc = camp.pendiente;
    expect(pc?.fase === "campamento" && pc.recluta !== null).toBe(true);
    expect(elige(cauto, camp)).toEqual({ type: "comprar", articuloId: "recluta.campamento" });
    const tras = act(ctx, camp, elige(cauto, camp));
    expect(tras.compania).toHaveLength(3);
    expect(elige(cauto, tras)).toEqual({ type: "campamento", accion: "seguir" });
    // En el mercado, la recluta más cara que puede pagar.
    const mercado = enParada(dos, "mercado");
    const pm = mercado.pendiente;
    if (pm?.fase !== "mercado") throw new Error("sin mercado");
    const a = elige(cauto, mercado);
    expect(a.type === "comprar" && a.articuloId.startsWith("recluta.")).toBe(true);
    const caras = pm.articulos.filter((x) => x.tipo === "recluta" && x.disponible);
    const precio = pm.articulos.find((x) => a.type === "comprar" && x.id === a.articuloId)?.coste
      .provisiones;
    expect(precio).toBe(Math.max(...caras.map((x) => x.coste.provisiones)));
    // En el mapa, entre una batalla y un campamento, va al campamento a reclutar.
    const ids = legalActions(ctx, dos).flatMap((x) =>
      x.type === "elegirParada" ? [x.paradaId] : [],
    );
    const [b, c] = ids;
    if (!b || !c) throw new Error("faltan paradas elegibles");
    const paradas = {
      ...dos.paradas,
      [b]: { ...(dos.paradas[b] as Parada), tipo: "batalla" as const },
      [c]: { ...(dos.paradas[c] as Parada), tipo: "campamento" as const },
    };
    expect(elige(cauto, { ...dos, paradas })).toEqual({ type: "elegirParada", paradaId: c });
    // Con las plazas llenas no recluta ni desvía la ruta.
    expect(elige(cauto, { ...guardiaDe(3, true, { provisiones: 200 }), paradas }).type).toBe(
      "elegirParada",
    );
    registro.reclutas = { campamento: "recluta.campamento", mercado: a, mapa: c };
    evidence("TC-646", "cauto-muerte-permanente.json", registro);
  });
});

describe("TC-647 fase o acción desconocida", () => {
  it("TC-647 [alternativo] en una fase o con acciones que no conoce, cada política elige la primera legal que no sea abandonar", () => {
    const run = newRun(ctx, 1, "guardia");
    const raras = [
      { type: "abandonar" },
      { type: "accionNueva" },
      { type: "otraNueva" },
    ] as unknown as RunAction[];
    const enFaseRara = { ...run, fase: "faseNueva" } as unknown as RunState;
    const elegidas: Record<string, unknown> = {};
    for (const [nombre, p] of Object.entries(POLITICAS)) {
      const a = p(ctx, enFaseRara, raras);
      if (p !== aleatorio) expect(a).toEqual({ type: "accionNueva" });
      expect(a.type).not.toBe("abandonar");
      // Con solo abandonar entre las legales, devuelven abandonar (la única legal).
      expect(p(ctx, enFaseRara, [{ type: "abandonar" }])).toEqual({ type: "abandonar" });
      elegidas[nombre] = a;
    }
    // En una fase conocida pero sin la acción que buscan (despliegue sin `desplegar`), la primera legal.
    const despliegue = aDesplegar(run);
    for (const p of [cauto, codicioso]) {
      expect(p(ctx, despliegue, raras)).toEqual({ type: "accionNueva" });
    }
    evidence("TC-647", "primera-legal.json", elegidas);
  });
});

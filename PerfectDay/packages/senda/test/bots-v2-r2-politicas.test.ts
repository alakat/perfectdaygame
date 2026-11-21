/**
 * Políticas de R2 (BRIEF-S §3 y §5, S2-01; ESP-010 §5.6) con estados a medida. TC-750 (feliz): «ancho» lo gasta todo
 * en plazas y reclutas. TC-751 (feliz): «alto» no compra plazas y gasta en sus tres primeras unidades. TC-752 (feliz):
 * «nocturno» busca la noche y el crepúsculo. TC-753 (feliz): relevo entre asaltos. Los números salen de `ctx.config`
 * o de una configuración de prueba (ESP-012 §8.1). REQ-082.
 */
import { describe, expect, it } from "vitest";
import {
  RELEVO,
  alto,
  ancho,
  arrivals,
  cauto,
  codicioso,
  legalActions,
  nocturno,
  slotOffer,
  unitMaxPv,
  type OpcionPendiente,
  type Parada,
  type Politica,
  type RunAction,
  type RunState,
  type RunUnit,
} from "../src";
import { enterStop } from "../src/stops";
import { act, newRun, toBattle, winFake } from "./helpers";
import { evidence, sendaCtx } from "./support";

const ctx = sendaCtx();
const elige = (p: Politica, run: RunState): RunAction => p(ctx, run, legalActions(ctx, run));
const D = 4 * ctx.config.reloj.tramosPorFranja;
const franja = (id: string): number =>
  ctx.config.reloj.franjas.findIndex((f) => f.id === id) * ctx.config.reloj.tramosPorFranja;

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

/** Senda dentro de un mercado o un campamento generado por el núcleo (enterStop), en el acto pedido. */
function enParada(run: RunState, tipo: "mercado" | "campamento", acto = 1): RunState {
  const id = `a${acto}e2p0`;
  const parada: Parada = { id, acto, etapa: 2, tipo, siguientes: [], entrada: null };
  return enterStop(ctx, { ...run, paradas: { ...run.paradas, [id]: parada } }, parada, []);
}

/** Juega una política en la parada (mercado o campamento) hasta salir de ella; devuelve sus acciones. */
function jugarParada(p: Politica, run: RunState): { acciones: RunAction[]; run: RunState } {
  let r = run;
  const acciones: RunAction[] = [];
  const fase = r.fase;
  for (let i = 0; i < 30 && r.fase === fase; i++) {
    const a = elige(p, r);
    acciones.push(a);
    r = act(ctx, r, a);
  }
  return { acciones, run: r };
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

/** Senda en el botín de su primera batalla con estas opciones. */
function botinCon(opciones: readonly OpcionPendiente[]): RunState {
  const r = winFake(ctx, toBattle(ctx, newRun(ctx, 1, "guardia")));
  if (r.pendiente?.fase !== "botin") throw new Error("sin botín");
  return { ...r, pendiente: { ...r.pendiente, opciones } };
}
const opcion = (id: string, efectos: OpcionPendiente["efectos"], pideUnidad = false) => ({
  id,
  texto: id,
  descripcion: "",
  coste: { provisiones: 0, tramos: 0 },
  efectos,
  pideUnidad,
  disponible: true,
  motivo: null,
});

const esRecluta = (a: RunAction | undefined): boolean =>
  a?.type === "comprar" && a.articuloId.startsWith("recluta");

describe("TC-750 «ancho»: todo a plazas y reclutas", () => {
  const registro: Record<string, unknown> = {};

  it("TC-750 en el mercado compra la plaza y la recluta que la ocupa; nunca enseñanzas", () => {
    const mercado = enParada(guardiaDe(3, true, { provisiones: 1000 }), "mercado", 2);
    const { acciones, run } = jugarParada(ancho, mercado);
    // Primero las plazas que pueda pagar; después, reclutas para ocuparlas.
    expect(acciones[0]).toEqual({ type: "comprarPlaza" });
    const primeraRecluta = acciones.findIndex(esRecluta);
    expect(primeraRecluta).toBeGreaterThan(0);
    expect(acciones.slice(0, primeraRecluta).every((a) => a.type === "comprarPlaza")).toBe(true);
    expect(run.plazas).toBeGreaterThan(mercado.plazas);
    expect(run.compania.length).toBeGreaterThan(mercado.compania.length);
    expect(run.compania.length).toBeLessThanOrEqual(run.plazas);
    const p = mercado.pendiente;
    const ensenanzas =
      p?.fase === "mercado"
        ? p.articulos.filter((x) => x.tipo === "ensenanza").map((x) => x.id)
        : [];
    expect(acciones.some((a) => a.type === "comprar" && ensenanzas.includes(a.articuloId))).toBe(
      false,
    );
    registro.mercado = { acciones, plazas: run.plazas, ensenanzasOfrecidas: ensenanzas };
  });

  it("TC-750 en el campamento compra la plaza y la recluta y no entrena; en el botín no toma la enseñanza", () => {
    const camp = enParada(guardiaDe(3, true, { provisiones: 1000 }), "campamento");
    const { acciones } = jugarParada(ancho, camp);
    expect(acciones[0]).toEqual({ type: "comprarPlaza" });
    expect(acciones.some(esRecluta)).toBe(true);
    expect(acciones.some((a) => a.type === "campamento" && a.accion === "entrenar")).toBe(false);
    const botin = botinCon([
      opcion("ensenanza", [{ kind: "ensenanza", tipo: "arma", id: "weapon.bow" }], true),
      opcion("provisiones", [{ kind: "provisiones", cantidad: 10 }]),
    ]);
    expect(elige(ancho, botin)).toEqual({ type: "elegirBotin", opcionId: "provisiones" });
    // «cauto» sí la toma: la diferencia es de la política.
    expect((elige(cauto, botin) as { opcionId?: string }).opcionId).toBe("ensenanza");
    registro.campamento = acciones;
    evidence("TC-750", "ancho.json", registro);
  });
});

describe("TC-751 «alto»: sin plazas, gasta en sus tres primeras unidades", () => {
  const registro: Record<string, unknown> = {};

  it("TC-751 en el mercado nunca compra la plaza aunque pueda pagarla; compra para una titular", () => {
    const mercado = enParada(guardiaDe(3, true, { provisiones: 1000 }), "mercado", 2);
    expect(slotOffer(ctx, mercado).disponible).toBe(true);
    const { acciones, run } = jugarParada(alto, mercado);
    expect(acciones.some((a) => a.type === "comprarPlaza")).toBe(false);
    expect(acciones.some(esRecluta)).toBe(false);
    expect(run.plazas).toBe(mercado.plazas);
    const p = mercado.pendiente;
    if (p?.fase !== "mercado") throw new Error("sin mercado");
    const compradas = acciones.flatMap((a) =>
      a.type === "comprar" ? [p.articulos.find((x) => x.id === a.articuloId)?.tipo] : [],
    );
    expect(compradas.length).toBeGreaterThan(0);
    expect(compradas.every((t) => t === "ensenanza" || t === "reliquia")).toBe(true);
    registro.mercado = { acciones, compradas };
  });

  it("TC-751 en el campamento entrena a la titular a la que menos le falta y no compra la plaza", () => {
    const base = guardiaDe(3, false, { provisiones: 1000 });
    const camp = enParada(
      {
        ...base,
        compania: base.compania.map((u) => ({ ...u, experiencia: u.key === "u2" ? 5 : 0 })),
      },
      "campamento",
    );
    const a = elige(alto, camp);
    expect(a).toEqual({ type: "campamento", accion: "entrenar", unidad: "u2" });
    expect(elige(codicioso, camp)).toEqual({ type: "comprarPlaza" });
    registro.campamento = a;
  });

  it("TC-751 con muerte permanente recluta solo para reponer una titular muerta", () => {
    const dos = enParada(guardiaDe(2, true, { provisiones: 1000 }), "campamento");
    expect(esRecluta(elige(alto, dos))).toBe(true);
    // Con las tres titulares vivas y una plaza comprada, no recluta (cauto, sí).
    const tres = enParada(guardiaDe(3, true, { provisiones: 1000, plazas: 4 }), "campamento");
    expect(esRecluta(elige(alto, tres))).toBe(false);
    expect(esRecluta(elige(cauto, tres))).toBe(true);
    registro.reponer = { dos: elige(alto, dos), tres: elige(alto, tres) };
    evidence("TC-751", "alto.json", registro);
  });
});

/** Senda en el mapa con dos paradas de combate elegibles a las que se llega con `entradas` tramos, a esta hora. */
function mapaConCombates(
  reloj: number,
  entradas: readonly number[],
): { run: RunState; ids: string[] } {
  const base = newRun(ctx, 3, "guardia");
  const ids = legalActions(ctx, base).flatMap((a) =>
    a.type === "elegirParada" ? [a.paradaId] : [],
  );
  const paradas = { ...base.paradas };
  ids.forEach((id, i) => {
    const p = paradas[id] as Parada;
    const entrada = entradas[i];
    paradas[id] =
      entrada === undefined ? { ...p, tipo: "encrucijada" } : { ...p, tipo: "batalla", entrada };
  });
  return { run: { ...base, paradas, reloj, ultimaAcampada: reloj }, ids };
}

describe("TC-752 «nocturno»: ruta y descansos para luchar de noche o en el crepúsculo", () => {
  const registro: Record<string, unknown> = {};

  it("TC-752 entre una llegada de día y otra en el crepúsculo elige el crepúsculo; «cauto» (diurna), el día", () => {
    // Al final del día: una marcha corta llega aún de día y una larga, en el ocaso.
    const finDia = franja("ocaso") - 2;
    const { run, ids } = mapaConCombates(finDia, [1, 4]);
    const luces = arrivals(ctx, run).map((l) => [l.paradaId, l.luz]);
    const luz = (id: string | undefined) => luces.find(([p]) => p === id)?.[1];
    expect(luz(ids[0])).toBe("dia");
    expect(luz(ids[1])).toBe("crepusculo");
    expect(elige(nocturno, run)).toEqual({ type: "elegirParada", paradaId: ids[1] });
    expect(elige(cauto, run)).toEqual({ type: "elegirParada", paradaId: ids[0] });
    registro.ruta = { luces, nocturno: ids[1], cauto: ids[0] };
  });

  it("TC-752 si todas las llegadas son de día, espera (acampa hasta el ocaso o hace un alto) en vez de marchar", () => {
    const mediodia = franja("dia") + 2;
    const { run } = mapaConCombates(mediodia, [1, 2]);
    expect(arrivals(ctx, run).every((l) => l.luz === "dia")).toBe(true);
    const a = elige(nocturno, run);
    expect(a.type).toBe("descansar");
    expect(a.type === "descansar" && ["acamparOcaso", "alto"].includes(a.descanso)).toBe(true);
    expect(elige(cauto, run).type).toBe("elegirParada");
    registro.espera = { reloj: mediodia, accion: a, dia: D };
    evidence("TC-752", "nocturno.json", registro);
  });
});

/** Senda de La Guardia con cinco unidades y tres plazas, desplegando en el segundo asalto de una parada. */
function enSegundoAsalto(
  muertePermanente: boolean,
  pv: Readonly<Record<string, number>>,
): RunState {
  const base = guardiaDe(5, muertePermanente);
  const a = legalActions(ctx, base).find((x) => x.type === "elegirParada");
  if (!a) throw new Error("sin parada");
  const r = act(ctx, conPv(base, pv), a);
  const p = r.pendiente;
  if (p?.fase !== "despliegue") throw new Error("sin despliegue");
  // En el primer asalto se desplegaron u1, u2 y u3; u1 cayó.
  return {
    ...r,
    pendiente: {
      ...p,
      asalto: 2,
      asaltos: 2,
      bloqueadas: ["u1"],
      pmCompania: { u2: 0, u3: 0 },
      maximo: Math.min(p.plazas, 4),
    },
  };
}

const desplegadas = (a: RunAction): readonly string[] =>
  a.type === "desplegar" ? [...a.unidades].sort() : [];

describe("TC-753 relevo entre asaltos", () => {
  it("TC-753 releva a la caída y a la que baja del 30 % si hay reserva más sana; sigue la que está bien", () => {
    const umbral = RELEVO.umbral;
    const run = enSegundoAsalto(false, { u2: umbral / 2 });
    const registro: Record<string, unknown> = {};
    for (const [nombre, p] of Object.entries({ cauto, codicioso, ancho, alto, nocturno })) {
      const a = elige(p, run);
      // u3 sigue; u4 entra por la caída y u5 por u2 (por debajo del umbral).
      expect(desplegadas(a)).toEqual(["u3", "u4", "u5"]);
      registro[nombre] = a;
    }
    // Sin nadie bajo el umbral, siguen las del asalto anterior y la reserva solo llena la plaza de la caída.
    const sana = enSegundoAsalto(false, {});
    const a = elige(cauto, sana);
    expect(desplegadas(a)).toHaveLength(3);
    expect(desplegadas(a)).toEqual(expect.arrayContaining(["u2", "u3"]));
    // Con muerte permanente, «cauto» releva también por debajo de la mitad de los PV.
    const mitad = enSegundoAsalto(true, { u2: (umbral + 0.5) / 2 });
    expect(desplegadas(elige(cauto, mitad))).toEqual(["u3", "u4", "u5"]);
    expect(desplegadas(elige(codicioso, mitad))).toContain("u2");
    registro.sana = a;
    evidence("TC-753", "relevo.json", registro);
  });
});

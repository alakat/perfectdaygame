// Ola 1 de feedback del combate. TC-967: tramos de la barra de vida con el golpe previsto y barra verde solo con la
// vida completa (D-6). TC-968: frase del desglose con sus casos límite, textos del bocadillo y daño del arma en el
// menú (D-8). TC-969: el registro y los rótulos del tablero nombran los estados y los tres momentos del ataque
// preparado (A-08, P-11). Todo sale de `previewStrike` y de los eventos del núcleo (DEC-095, DEC-079).
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  previewStrike,
  shapeCells,
  unitAt,
  type Cell,
  type DesgloseGolpe,
  type DomainEvent,
  type MatchState,
  type PrevisionGolpe,
  type Sumando,
} from "@perfectday/rules-core";
import { describeEvent, describeEvents, estadoNombrado } from "../src/game/combatLog";
import { combatForecast } from "../src/game/forecast";
import {
  banda,
  barrasPrevistas,
  cifraPrincipal,
  cifraRecortada,
  COLOR_VIDA,
  danoDeAccion,
  detalleDesglose,
  fraseDesglose,
  MAX_CAUSAS,
  prevision,
  textoAcierto,
  textoImporte,
  textoResultado,
  tonoVida,
  tramosBarra,
} from "../src/game/prevision";
import { rotuloDe } from "../src/game/rotulos";
import { connectionOptions, loadContent, parseOptions } from "../src/game/setup";
import { LocalConnection } from "../src/net/LocalConnection";
import { armasDe } from "../src/ui/combate/acciones";
import { colocarBocadillo } from "../src/ui/combate/Bocadillo";
import { categoriaLinea, iconoLinea } from "../src/ui/CombatLog";
import { evidence, manualScheduler } from "./support";

const { catalog } = loadContent();

/** Duelo preparado: `atacante` del bando A, activa, con `defensor` del bando B al alcance de `accion`. */
function escena(atacante: string, defensor: string, accion: string, dano = 0, aliado = false) {
  const opts = parseOptions(`?modo=hotseat&semilla=7&ejercito=${atacante},${defensor}`);
  const s = new LocalConnection({
    ...connectionOptions(opts),
    scheduler: manualScheduler(),
  }).getState();
  const unidades = s.unitOrder.map((id) => s.units[id]);
  const att = unidades.find((u) => u?.side === "A" && u.unitId === `unit.${atacante}`);
  const def = aliado
    ? unidades.find((u) => u?.side === "A" && u.id !== att?.id)
    : unidades.find((u) => u?.side === "B" && u.unitId === `unit.${defensor}`);
  const reach = (catalog.weapons[accion] ?? catalog.spells[accion])?.reach;
  if (!att || !def || !reach || !s.active) throw new Error("escena imposible");
  const cell = shapeCells(reach, att.pos, s.map).find((c) => !unitAt(s, c));
  if (!cell) throw new Error("sin casilla libre");
  const state: MatchState = {
    ...s,
    stack: s.stack.filter((a) => !(a.kind === "activation" && a.unitId === att.id)),
    active: { ...s.active, unitId: att.id, turnTime: 0, moved: false },
    units: { ...s.units, [def.id]: { ...def, pos: cell, damage: dano } },
  };
  return { state, attackerId: att.id, defenderId: def.id, cell: cell as Cell };
}

/** Golpe previsto fabricado: solo lo que mira la presentación. */
function golpe(
  x: Partial<PrevisionGolpe> & { pv: number; min: number; max: number },
): PrevisionGolpe {
  const p10 = x.tipico?.p10 ?? x.min;
  const p90 = x.tipico?.p90 ?? x.max;
  const letalSeguro = !x.cura && x.min >= x.pv;
  const letalPosible = !x.cura && x.max >= x.pv;
  return {
    unitId: "B1",
    nombre: "Acechador",
    atacanteId: "A1",
    actionId: "weapon.blade",
    probabilidad: 1,
    cura: false,
    maxPv: 200,
    tipico: { p10, p90, mediana: (p10 + p90) / 2, esperado: (p10 + p90) / 2 },
    acierto: 1,
    critico: 0,
    roce: 0,
    criticoPor: [], // DEC-096
    criticoMotivos: [],
    letal: {
      probabilidad: letalSeguro ? 1 : letalPosible ? 0.25 : 0,
      seguro: letalSeguro,
      posible: letalPosible,
    },
    pvRestantes: {
      min: Math.max(0, x.pv - x.max),
      max: Math.max(0, x.pv - x.min),
      tipico: {
        p10: Math.max(0, x.pv - p90),
        p90: Math.max(0, x.pv - p10),
        mediana: Math.max(0, x.pv - (p10 + p90) / 2),
        esperado: Math.max(0, x.pv - (p10 + p90) / 2),
      },
    },
    estados: [],
    desglose: null,
    ...x,
  };
}

const sum = (x: Partial<Sumando> & Pick<Sumando, "parte" | "clave" | "valor">): Sumando => ({
  lado: null,
  attr: null,
  etiqueta: "",
  origen: null,
  ...x,
});

function desglose(sumandos: readonly Sumando[], x: Partial<DesgloseGolpe> = {}): DesgloseGolpe {
  const total = (parte: Sumando["parte"]) =>
    sumandos.reduce((t, s) => (s.parte === parte ? t + s.valor : t), 0);
  return {
    formula: "golpe",
    bruto: total("bruto"),
    impacto: total("impacto"),
    suerte: { min: 0.5, max: 1.5 },
    ventaja: null,
    critico: { probabilidad: 0.1, multiplicador: 2 },
    roce: { probabilidad: 0.1, multiplicador: 0.5 },
    escala: 100,
    central: 300,
    sumandos,
    ...x,
  };
}

const origen = (tipo: "arma" | "apoyo" | "estado" | "ajuste", nombre: string, unitId = "A1") => ({
  tipo,
  id: nombre,
  nombre,
  unitId,
  causa: tipo === "ajuste" ? "rango" : null,
  procedencia: null,
});

/** Espada 3 + Fuerza 2 − Resistencia 2, con ventaja de ataque (+30 %) y un apoyo de Elvira (+20 %). */
function desgloseDeEjemplo(extra: readonly Sumando[] = []): DesgloseGolpe {
  return desglose(
    [
      sum({
        parte: "bruto",
        clave: "arma",
        lado: "atacante",
        valor: 3,
        origen: origen("arma", "Espada"),
      }),
      sum({ parte: "bruto", clave: "atributo", lado: "atacante", attr: "FUE", valor: 2 }),
      sum({ parte: "bruto", clave: "atributo", lado: "defensor", attr: "RES", valor: -2 }),
      sum({ parte: "impacto", clave: "base", valor: 1 }),
      sum({ parte: "impacto", clave: "atributo", lado: "atacante", attr: "ATQ", valor: 0.4 }),
      sum({ parte: "impacto", clave: "atributo", lado: "defensor", attr: "DEF", valor: -0.3 }),
      sum({
        parte: "impacto",
        clave: "apoyo",
        lado: "atacante",
        attr: "ATQ",
        valor: 0.2,
        etiqueta: "Tormenta de espadas (Elvira)",
        origen: origen("apoyo", "Tormenta de espadas", "A2"),
      }),
      ...extra,
    ],
    {
      ventaja: {
        ataque: { attr: "ATQ", valor: 6 },
        defensa: { attr: "DEF", valor: 3 },
        diferencia: 3,
        efecto: 0.3,
      },
    },
  );
}

describe("TC-967 la barra de vida enseña el golpe previsto (D-6)", () => {
  it("TC-967 el tramo sólido es el daño seguro y el rayado llega a lo normal (p90), no al máximo", () => {
    const g = golpe({
      pv: 200,
      min: 40,
      max: 180,
      tipico: { p10: 60, p90: 120, mediana: 90, esperado: 90 },
    });
    const t = tramosBarra(g);
    expect(t).toMatchObject({
      seguroPv: 40,
      posiblePv: 80,
      letal: "no",
      cura: false,
      unico: false,
    });
    expect(t.seguro).toBeCloseTo(0.2, 9);
    expect(t.posible).toBeCloseTo(0.4, 9);
    expect(t.queda).toBeCloseTo(0.4, 9);
    // Lo que conserva, lo posible y lo seguro suman la vida que tiene ahora.
    expect(t.queda + t.posible + t.seguro).toBeCloseTo(g.pv / g.maxPv, 9);
  });

  it("TC-967 [límite] sin banda (min == max) solo hay tramo sólido y un único número", () => {
    const g = golpe({ pv: 30, maxPv: 40, min: 12, max: 12 });
    const t = tramosBarra(g);
    expect(t).toMatchObject({ seguroPv: 12, posiblePv: 0, unico: true, letal: "no" });
    expect(cifraPrincipal(g)).toBe("12");
    expect(textoImporte(g)).toBe("Quita 12 PV");
    expect(textoResultado(g)).toBe("Lo deja en 18 PV");
    expect(banda(7, 7)).toBe("7");
  });

  it("TC-967 letal seguro (muere hasta con el mínimo) y letal posible (solo con alguna tirada) llevan marcas distintas", () => {
    const seguro = tramosBarra(golpe({ pv: 20, min: 75, max: 900 }));
    expect(seguro).toMatchObject({ letal: "seguro", seguroPv: 20, posiblePv: 0, queda: 0 });
    const posible = tramosBarra(
      golpe({
        pv: 300,
        min: 75,
        max: 900,
        tipico: { p10: 160, p90: 290, mediana: 220, esperado: 230 },
      }),
    );
    expect(posible).toMatchObject({ letal: "posible", seguroPv: 75, posiblePv: 215 });
    expect(posible.queda).toBeGreaterThan(0);
    const no = tramosBarra(golpe({ pv: 300, min: 10, max: 60 }));
    expect(no.letal).toBe("no");
    // El daño nunca pinta más vida de la que queda.
    const tope = tramosBarra(
      golpe({
        pv: 50,
        min: 10,
        max: 900,
        tipico: { p10: 30, p90: 400, mediana: 90, esperado: 120 },
      }),
    );
    expect(tope.seguroPv + tope.posiblePv).toBe(50);
  });

  it("TC-967 [alternativo] si el golpe puede no ocurrir (fallo del hechizo, contraataque condicionado) nada es seguro", () => {
    const g = golpe({ pv: 20, min: 75, max: 900, probabilidad: 0.9 });
    const t = tramosBarra(g);
    expect(t).toMatchObject({ seguroPv: 0, posiblePv: 20, letal: "posible" });
    expect(t.letalProb).toBeCloseTo(0.9, 9);
    expect(textoResultado(g)).toBe("Puede derribarlo (90 %)");
  });

  it("TC-967 [alternativo] una cura alarga la barra y un ataque preparado lleva su UT de impacto", () => {
    const cura = tramosBarra(golpe({ pv: 60, maxPv: 200, min: 100, max: 100, cura: true }));
    expect(cura).toMatchObject({ cura: true, seguroPv: 100, posiblePv: 0, letal: "no" });
    expect(cura.queda).toBeCloseTo(0.3, 9);
    // No cura por encima del máximo.
    expect(
      tramosBarra(golpe({ pv: 180, maxPv: 200, min: 100, max: 100, cura: true })).seguroPv,
    ).toBe(20);
    expect(tramosBarra(golpe({ pv: 200, min: 50, max: 60 }), { diferidoUt: 21 }).diferidoUt).toBe(
      21,
    );
  });

  it("TC-967 la vida es verde SOLO completa y roja en cuanto falta algo (petición de Miki)", () => {
    expect(tonoVida(200, 200)).toBe("completa");
    expect(tonoVida(199, 200)).toBe("herida");
    expect(tonoVida(1, 200)).toBe("herida");
    expect(tonoVida(0, 200)).toBe("herida");
    expect(tonoVida(4, 4)).toBe("completa");
    expect(tonoVida(0, 0)).toBe("herida");
    expect(COLOR_VIDA.completa).not.toBe(COLOR_VIDA.herida);
  });

  it("TC-967 con el catálogo real: barras del objetivo y, con contraataque, de tu unidad; el preparado va diferido", () => {
    const e = escena("soldier", "lancer", "weapon.blade");
    const f = combatForecast(e.state, catalog, { kind: "arma", actionId: "weapon.blade" }, e.cell);
    if (!f) throw new Error("sin pronóstico");
    const barras = barrasPrevistas(f.prevision);
    expect(barras.map((b) => b.unitId)).toEqual([e.defenderId, e.attackerId]);
    const [objetivo, propia] = barras;
    expect(objetivo?.seguroPv).toBe(Math.min(f.prevision.objetivo?.min ?? 0, objetivo?.pv ?? 0));
    expect(objetivo?.diferidoUt).toBeNull();
    // El contraataque depende de que el Lancero sobreviva: si puede morir, no hay daño seguro sobre tu unidad.
    const c = f.prevision.contraataque;
    expect(propia?.seguroPv).toBe(
      (c?.probabilidad ?? 0) >= 1 ? Math.min(c?.min ?? 0, propia?.pv ?? 0) : 0,
    );

    const g = escena("goliath", "soldier", "weapon.axe");
    const hacha = combatForecast(
      g.state,
      catalog,
      { kind: "arma", actionId: "weapon.axe" },
      g.cell,
    );
    if (!hacha) throw new Error("sin pronóstico");
    const diferida = barrasPrevistas(hacha.prevision)[0];
    expect(diferida?.unitId).toBe(g.defenderId);
    expect(diferida?.diferidoUt).toBe(hacha.preparedUt);
    expect((diferida?.seguroPv ?? 0) + (diferida?.posiblePv ?? 0)).toBeGreaterThan(0);
    evidence("TC-967", "barras.json", { espada: barras, hacha: diferida });
  });
});

describe("TC-968 frase del desglose, textos del bocadillo y daño del arma (D-8)", () => {
  it("TC-968 la frase lleva la base y, como mucho, tres causas: las de mayor peso", () => {
    const g = golpe({ pv: 300, min: 75, max: 900, desglose: desgloseDeEjemplo() });
    const f = fraseDesglose(g, "atacante", { A2: "Elvira" });
    expect(f.frase).toBe(
      "Espada 3 + tu Fuerza 2 − su Resistencia 2; tu Ataque supera a su Defensa (+30 %); apoyo de Elvira (+20 %)",
    );
    expect(f.causas).toHaveLength(MAX_CAUSAS);
    // Una cuarta causa de menos peso (un estado que quita un 5 %) no entra en la frase.
    const cuatro = fraseDesglose(
      golpe({
        pv: 300,
        min: 75,
        max: 900,
        desglose: desgloseDeEjemplo([
          sum({
            parte: "impacto",
            clave: "estado",
            lado: "atacante",
            attr: "ATQ",
            valor: -0.05,
            origen: origen("estado", "Cegado"),
          }),
        ]),
      }),
      "atacante",
      { A2: "Elvira" },
    );
    expect(cuatro.causas).toHaveLength(MAX_CAUSAS);
    expect(cuatro.frase).not.toContain("Cegado");
    // …y una de más peso (un estado que quita un 60 %) desplaza a las demás.
    const pesada = fraseDesglose(
      golpe({
        pv: 300,
        min: 75,
        max: 900,
        desglose: desgloseDeEjemplo([
          sum({
            parte: "impacto",
            clave: "estado",
            lado: "atacante",
            attr: "ATQ",
            valor: -0.6,
            origen: origen("estado", "Cegado"),
          }),
        ]),
      }),
      "atacante",
      { A2: "Elvira" },
    );
    expect(pesada.causas.map((c) => c.clave)).toEqual(["base", "estado", "ventaja"]);
    expect(pesada.frase).toContain("tu Cegado (−60 %)");
    evidence("TC-968", "frases.txt", [f.frase, cuatro.frase, pesada.frase].join("\n"));
  });

  it("TC-968 [límite] desde el otro lado («su Fuerza − tu Resistencia»), la defensa que supera y el daño mínimo", () => {
    const d = desgloseDeEjemplo();
    const contra = fraseDesglose(golpe({ pv: 300, min: 75, max: 900, desglose: d }), "defensor");
    expect(contra.frase).toContain("Espada 3 + su Fuerza 2 − tu Resistencia 2");
    expect(contra.frase).toContain("su Ataque supera a tu Defensa (+30 %)");
    const defensa = fraseDesglose(
      golpe({
        pv: 300,
        min: 10,
        max: 90,
        desglose: {
          ...d,
          sumandos: d.sumandos.filter((s) => s.clave !== "apoyo"),
          ventaja: {
            ataque: { attr: "ATQ", valor: 1 },
            defensa: { attr: "DEF", valor: 3 },
            diferencia: -2,
            efecto: -0.2,
          },
        },
      }),
    );
    expect(defensa.frase).toBe(
      "Espada 3 + tu Fuerza 2 − su Resistencia 2; su Defensa supera a tu Ataque (−20 %)",
    );
    // Daga (fuerza 0) contra mucha resistencia: el golpe se queda en el mínimo.
    const minimo = fraseDesglose(
      golpe({
        pv: 300,
        min: 5,
        max: 30,
        desglose: desglose([
          sum({
            parte: "bruto",
            clave: "arma",
            lado: "atacante",
            valor: 0,
            origen: origen("arma", "Daga"),
          }),
          sum({ parte: "bruto", clave: "atributo", lado: "atacante", attr: "FUE", valor: 1 }),
          sum({ parte: "bruto", clave: "atributo", lado: "defensor", attr: "RES", valor: -6 }),
          sum({ parte: "bruto", clave: "suelo", valor: 6 }),
          sum({ parte: "impacto", clave: "base", valor: 1 }),
        ]),
      }),
    );
    expect(minimo.frase).toBe("Daga 0 + tu Fuerza 1 − su Resistencia 6 (se queda en el mínimo, 1)");
    expect(minimo.causas).toHaveLength(1);
  });

  it("TC-968 [límite] sin desglose, hechizos sin fórmula de golpe y ajustes de La Senda", () => {
    expect(fraseDesglose(golpe({ pv: 100, min: 1, max: 2 })).frase).toBe("");
    const plano = (formula: DesgloseGolpe["formula"], etiqueta = "", attr: "AM" | null = "AM") =>
      desglose(
        [sum({ parte: "plano", clave: "efecto", lado: "atacante", attr, valor: 100, etiqueta })],
        {
          formula,
          bruto: null,
          impacto: null,
        },
      );
    expect(
      fraseDesglose(golpe({ pv: 100, min: 100, max: 100, cura: true, desglose: plano("cura") }))
        .frase,
    ).toBe("Cura según tu Magia, como mucho lo que ha perdido");
    expect(
      fraseDesglose(
        golpe({
          pv: 100,
          min: 30,
          max: 30,
          desglose: plano("porcentajeVit", "10 % de los PV máximos", null),
        }),
      ).frase,
    ).toBe("Quita el 10 % de los PV máximos");
    expect(
      fraseDesglose(golpe({ pv: 100, min: 100, max: 100, desglose: plano("muerte") })).frase,
    ).toBe("Mata al objetivo si el hechizo sale");
    const estado = golpe({
      pv: 100,
      min: 0,
      max: 0,
      estados: [{ stateId: "state.senda_marchito", nombre: "Marchito", probabilidad: 1 }],
      desglose: desglose([], { formula: "estado", bruto: null, impacto: null }),
    });
    expect(fraseDesglose(estado).frase).toBe("No hace daño: aplica Marchito");
    expect(textoImporte(estado)).toBe("No hace daño");
    // Un ajuste de La Senda (una reliquia) sobre la Fuerza entra como causa con su nombre; el rango, no: es parte
    // de la unidad y ya va sumado en «tu Fuerza».
    const rango = fraseDesglose(
      golpe({
        pv: 300,
        min: 75,
        max: 900,
        desglose: desglose([
          sum({
            parte: "bruto",
            clave: "arma",
            lado: "atacante",
            valor: 3,
            origen: origen("arma", "Espada"),
          }),
          sum({ parte: "bruto", clave: "atributo", lado: "atacante", attr: "FUE", valor: 1 }),
          sum({
            parte: "bruto",
            clave: "ajuste",
            lado: "atacante",
            attr: "FUE",
            valor: 2,
            etiqueta: "Piedra de afilar",
            origen: { ...origen("ajuste", "Piedra de afilar"), causa: "reliquia" },
          }),
          sum({
            parte: "bruto",
            clave: "ajuste",
            lado: "atacante",
            attr: "FUE",
            valor: 1,
            etiqueta: "Rango 3",
            origen: origen("ajuste", "Rango 3"),
          }),
          sum({ parte: "bruto", clave: "atributo", lado: "defensor", attr: "RES", valor: -1 }),
          sum({ parte: "impacto", clave: "base", valor: 1 }),
        ]),
      }),
    );
    expect(rango.frase).toBe("Espada 3 + tu Fuerza 4 − su Resistencia 1; tu Piedra de afilar (+2)");
  });

  it("TC-968 textos: «Quita entre A y B (lo normal: C–D)», «Lo deja en…», «Lo derriba» y «Puede derribarlo»", () => {
    const g = golpe({
      pv: 400,
      min: 90,
      max: 960,
      tipico: { p10: 165, p90: 300, mediana: 230, esperado: 240 },
    });
    // Ola 3.1: el extremo se recorta a la vida que le queda (400); el golpe entero, entre paréntesis.
    expect(textoImporte(g)).toBe("Quita entre 90 y 400 PV (golpe de 90–960; lo normal: 165–300)");
    expect(textoResultado(g)).toBe("Puede derribarlo (25 %)");
    expect(cifraPrincipal(g)).toBe("165–300");
    const suave = golpe({
      pv: 400,
      min: 90,
      max: 200,
      tipico: { p10: 100, p90: 180, mediana: 140, esperado: 140 },
    });
    expect(textoResultado(suave)).toBe("Lo deja en 220–300 PV");
    expect(textoResultado(suave, true)).toBe("Te deja en 220–300 PV");
    const mortal = golpe({ pv: 50, min: 90, max: 960 });
    expect(textoResultado(mortal)).toBe("Lo derriba");
    expect(textoResultado(mortal, true)).toBe("Te derriba");
    // Si lo normal coincide con los extremos, no se repite.
    expect(textoImporte(golpe({ pv: 400, min: 10, max: 20 }))).toBe("Quita entre 10 y 20 PV");
    expect(textoImporte(golpe({ pv: 60, min: 100, max: 100, cura: true }))).toBe("Cura 100 PV");
  });

  it("TC-968 con el catálogo real: frase, detalle opcional y acierto solo si el hechizo puede fallar", () => {
    const e = escena("soldier", "lancer", "weapon.blade");
    const p = prevision(e.state, catalog, {
      attackerId: e.attackerId,
      actionId: "weapon.blade",
      target: e.cell,
    });
    if (!p?.objetivo) throw new Error("sin previsión");
    const f = fraseDesglose(p.objetivo, "atacante");
    expect(f.frase).toMatch(/^Espada 3 \+ tu Fuerza \d+ − su Resistencia \d+/);
    expect(f.causas.length).toBeLessThanOrEqual(MAX_CAUSAS);
    expect(f.frase.length).toBeLessThan(160);
    // Un arma acierta siempre: no hay línea de acierto.
    expect(textoAcierto(p)).toBeNull();
    const detalle = detalleDesglose(p.objetivo.desglose);
    expect(detalle[0]).toMatch(/^Fuerza del golpe: /);
    expect(detalle.some((l) => /^Crítico \(/.test(l))).toBe(true);
    // La misma petición no vuelve a resolver el motor: sale de la caché del estado.
    expect(
      prevision(e.state, catalog, {
        attackerId: e.attackerId,
        actionId: "weapon.blade",
        target: e.cell,
      }),
    ).toBe(p);
    // Coincide con el núcleo, sin retocar.
    const nucleo = previewStrike(e.state, catalog, {
      attackerId: e.attackerId,
      actionId: "weapon.blade",
      target: e.cell,
    });
    expect(nucleo.ok && nucleo.objetivo?.min).toBe(p.objetivo.min);
    expect(nucleo.ok && nucleo.objetivo?.max).toBe(p.objetivo.max);

    const m = escena("mage", "soldier", "spell.magic_missile");
    const hechizo = prevision(m.state, catalog, {
      attackerId: m.attackerId,
      actionId: "spell.magic_missile",
      target: m.cell,
    });
    if (!hechizo) throw new Error("sin previsión");
    expect(textoAcierto(hechizo)).toBe("El hechizo puede fallar (10 %)");
    evidence("TC-968", "frase-real.txt", [f.frase, "", ...detalle].join("\n"));
  });

  it("TC-968 el arma se describe por su daño (físico o mágico), contra la señalada o de referencia, sin «fuerza N»", () => {
    const e = escena("soldier", "lancer", "weapon.blade");
    const att = e.state.units[e.attackerId];
    if (!att) throw new Error("sin atacante");
    const ref = danoDeAccion(e.state, catalog, e.attackerId, "weapon.blade");
    expect(ref).toMatchObject({ tipo: "fisico", referencia: true });
    expect(ref?.texto).toMatch(/^\d+(–\d+)?$/);
    const senalada = danoDeAccion(e.state, catalog, e.attackerId, "weapon.blade", e.defenderId);
    expect(senalada).toMatchObject({
      tipo: "fisico",
      referencia: false,
      contraId: e.defenderId,
      alAlcance: true,
    });
    const p = prevision(e.state, catalog, {
      attackerId: e.attackerId,
      actionId: "weapon.blade",
      target: e.cell,
    });
    // Ola 5 (DEC-120): la cifra del menú se recorta a la vida que le queda, como el bocadillo (DEC-104).
    expect(senalada?.texto).toBe(p?.objetivo ? cifraRecortada(p.objetivo) : "");
    // Lejos del rival (posición inicial): el daño se da igual, como si lo tuviera a su alcance.
    const lejos = new LocalConnection({
      ...connectionOptions(parseOptions("?modo=hotseat&semilla=7&ejercito=soldier,mage")),
      scheduler: manualScheduler(),
    }).getState();
    const mago = lejos.unitOrder
      .map((id) => lejos.units[id])
      .find((u) => u?.unitId === "unit.mage");
    if (!mago) throw new Error("sin mago");
    const proyectil = danoDeAccion(lejos, catalog, mago.id, "spell.magic_missile");
    expect(proyectil).toMatchObject({ tipo: "magico", referencia: true, alAlcance: false });
    expect(proyectil?.frase).toMatch(
      /^Daño mágico de Proyectil mágico contra .+ \(el enemigo más cercano\)/,
    );
    // Un aliado señalado no vale para un arma: vuelve al enemigo de referencia.
    const aliado = lejos.unitOrder
      .map((id) => lejos.units[id])
      .find((u) => u?.side === mago.side && u.id !== mago.id);
    expect(
      danoDeAccion(lejos, catalog, mago.id, "spell.magic_missile", aliado?.id)?.referencia,
    ).toBe(true);
    // La barra de acciones y la ventana de la unidad ya no dicen «fuerza N».
    const vistas = armasDe(e.state, catalog, att, e.defenderId);
    expect(vistas.every((v) => !/fuerza/.test(v.detalle))).toBe(true);
    expect(vistas[0]?.dano?.contraId).toBe(e.defenderId);
    expect(vistas[0]?.detalle).toBe("inmediato");
    // Cura: se da sobre el aliado más cercano, con su tipo.
    const h = escena("healer", "soldier", "spell.heal", 60, true);
    expect(danoDeAccion(h.state, catalog, h.attackerId, "spell.heal")).toMatchObject({
      tipo: "cura",
    });
    // Una unidad caída o una acción inexistente no dan daño.
    expect(danoDeAccion(e.state, catalog, "Z9", "weapon.blade")).toBeNull();
    expect(danoDeAccion(e.state, catalog, e.attackerId, "weapon.inexistente")).toBeNull();
    evidence("TC-968", "dano-armas.json", { ref, senalada, proyectil });
  });

  it("TC-968 [límite] el bocadillo cabe siempre en el escenario (1280×720) sin tapar a la unidad ni las ventanas fijas", () => {
    const escenario = { ancho: 1085, alto: 530 };
    const tam = { w: 280, h: 190 };
    const fijas = [
      { x: 8, y: 6, w: 1070, h: 118 }, // cabecera
      { x: 8, y: 128, w: 250, h: 400 }, // menú de acciones y ventana de la unidad
    ];
    const dentro = (p: { left: number; top: number }) =>
      p.left >= 0 &&
      p.top >= 0 &&
      p.left + tam.w <= escenario.ancho &&
      p.top + tam.h <= escenario.alto;
    const sinPisar = (
      p: { left: number; top: number },
      c: { x: number; y: number; w: number; h: number },
    ) => p.left + tam.w <= c.x || c.x + c.w <= p.left || p.top + tam.h <= c.y || c.y + c.h <= p.top;
    // Unidad en el centro, con sitio encima: va encima.
    const centro = { x: 600, y: 380, w: 120, h: 110 };
    expect(colocarBocadillo(tam, centro, escenario, [])).toMatchObject({ lado: "arriba" });
    // Con la cabecera encima no cabe arriba ni debajo: se pone a un lado, sin tapar nada.
    const alta = { x: 600, y: 230, w: 120, h: 110 };
    const p1 = colocarBocadillo(tam, alta, escenario, fijas);
    expect(["derecha", "izquierda", "abajo"]).toContain(p1.lado);
    expect(dentro(p1)).toBe(true);
    expect(sinPisar(p1, alta)).toBe(true);
    for (const f of fijas) expect(sinPisar(p1, f)).toBe(true);
    // Unidad pegada al borde derecho e inferior: sigue dentro y sin taparla.
    const esquina = { x: 960, y: 410, w: 120, h: 110 };
    const p2 = colocarBocadillo(tam, esquina, escenario, fijas);
    expect(dentro(p2)).toBe(true);
    expect(sinPisar(p2, esquina)).toBe(true);
    // Aunque no haya ningún sitio limpio (bocadillo enorme), nunca se sale del escenario.
    const enorme = colocarBocadillo({ w: 280, h: 500 }, centro, escenario, fijas);
    expect(enorme.left).toBeGreaterThanOrEqual(0);
    expect(enorme.top + 500).toBeLessThanOrEqual(escenario.alto);
  });

  it("TC-968 prevision.ts no resuelve el motor ni tiene fórmulas: solo presenta previewStrike (DEC-079)", () => {
    const src = readFileSync(
      resolve(dirname(fileURLToPath(import.meta.url)), "../src/game/prevision.ts"),
      "utf8",
    );
    expect(src).toContain("previewStrike(");
    for (const prohibido of [
      "decide(",
      "applyAll(",
      "hitModifier(",
      "baseDamage(",
      "strikeOutcome(",
    ])
      expect(src).not.toContain(prohibido);
  });
});

describe("TC-969 el registro y los rótulos nombran estados y ataque preparado (A-08, P-11)", () => {
  const e = escena("soldier", "lancer", "weapon.blade");
  const s = e.state;
  const a = e.attackerId;
  const b = e.defenderId;
  const nombreA = s.units[a]?.name ?? "";
  const nombreB = s.units[b]?.name ?? "";
  const aplicar = (stateId: string): DomainEvent => {
    const def = catalog.states[stateId];
    if (!def) throw new Error(stateId);
    return {
      type: "StateApplied",
      targetId: b,
      stateId,
      instanceId: "st-1",
      ut: 10,
      endsAt: 10 + def.durationUt,
      modifiers: def.modifiers,
      firstTickUt: def.tick ? 10 + def.tick.everyUt : null,
      replacedInstanceId: null,
    };
  };

  it("TC-969 aplicar, sufrir y perder un estado se cuentan con su nombre, su efecto y su duración", () => {
    const paralizado = describeEvent(aplicar("state.paralyzed"), s, catalog);
    expect(paralizado?.text).toBe(`${nombreB} sufre Paralizado (Movimiento −3; 20 UT)`);
    const veneno = describeEvent(aplicar("state.poisoned"), s, catalog);
    expect(veneno?.text).toBe(
      `${nombreB} sufre Envenenado (pierde el 10 % de su vida cada 10 UT; 30 UT)`,
    );
    const tick = describeEvent(
      {
        type: "StateTicked",
        accidentId: "acc-9",
        instanceId: "st-1",
        targetId: b,
        stateId: "state.poisoned",
        ut: 20,
        effect: "percentVitDamage",
        damageDelta: 20,
        nextTickUt: 30,
      },
      s,
      catalog,
    );
    expect(tick?.text).toBe(`${nombreB} pierde 20 PV por Envenenado`);
    const fin: DomainEvent = {
      type: "StateCleared",
      accidentId: "acc-10",
      instanceId: "st-1",
      targetId: b,
      stateId: "state.paralyzed",
      ut: 30,
    };
    const libra = describeEvent(fin, s, catalog);
    expect(libra?.text).toBe(`${nombreB} se libra de Paralizado`);
    for (const l of [paralizado, veneno, tick, libra]) {
      if (!l) throw new Error("sin línea");
      expect(iconoLinea(l)).toBe("ui.recurso.afliccion");
      expect(categoriaLinea(l)).toBe("estado");
    }
    evidence(
      "TC-969",
      "registro-estados.txt",
      [paralizado, veneno, tick, libra].map((l) => l?.text).join("\n"),
    );
  });

  it("TC-969 [alternativo] registros antiguos sin `stateId`: se busca la instancia y, si no está, no se inventa", () => {
    const conEstado: MatchState = {
      ...s,
      units: {
        ...s.units,
        [b]: {
          ...(s.units[b] as NonNullable<(typeof s.units)[string]>),
          states: [
            {
              instanceId: "st-7",
              stateId: "state.poisoned",
              appliedAt: 0,
              endsAt: 30,
              modifiers: [],
            },
          ],
        },
      },
    };
    const viejo = {
      type: "StateTicked",
      targetId: b,
      instanceId: "st-7",
      ut: 10,
      damageDelta: 20,
    } as DomainEvent;
    expect(describeEvent(viejo, conEstado, catalog)?.text).toBe(
      `${nombreB} pierde 20 PV por Envenenado`,
    );
    expect(describeEvent(viejo, s, catalog)?.text).toBe(
      `${nombreB} pierde 20 PV por un estado alterado`,
    );
    const fin = {
      type: "StateCleared",
      targetId: b,
      instanceId: "st-x",
      accidentId: "acc-1",
      ut: 30,
    } as DomainEvent;
    expect(describeEvent(fin, s, catalog)?.text).toBe(`${nombreB} se libra de un estado alterado`);
    // Un estado que mejora se «gana» y se «queda sin» él (no se «sufre» ni se «libra»).
    const mejora = estadoNombrado(catalog, undefined, [{ attr: "DEF", add: 3 }]);
    expect(mejora.mejora).toBe(true);
    expect(estadoNombrado(catalog, "state.paralyzed").mejora).toBe(false);
  });

  it("TC-969 el ataque preparado deja sus tres momentos en el registro: carga, impacto o fallo con su motivo", () => {
    const cola: DomainEvent = {
      type: "PreparedAttackQueued",
      accidentId: "acc-20",
      attackerId: a,
      defenderId: b,
      actionId: "weapon.axe",
      ut: 30,
    };
    expect(describeEvent(cola, s, catalog)?.text).toBe(
      `${nombreA} prepara Hacha contra ${nombreB}: impactará en la UT 30`,
    );
    const lejos = describeEvent(
      {
        type: "PreparedAttackCancelled",
        accidentId: "acc-20",
        attackerId: a,
        defenderId: b,
        reason: "FUERA_DE_ALCANCE",
        actionId: "weapon.axe",
      },
      s,
      catalog,
    );
    expect(lejos?.text).toBe(
      `El ataque preparado de ${nombreA} (Hacha) no golpea: ${nombreB} ya no está a su alcance`,
    );
    expect(lejos?.tone).toBe("combate"); // sale también como aviso sobre el tablero
    const muerto = describeEvent(
      {
        type: "PreparedAttackCancelled",
        accidentId: "acc-20",
        attackerId: a,
        defenderId: b,
        reason: "OBJETIVO_MUERTO",
      },
      s,
      catalog,
    );
    // Registro antiguo sin arma: se dice igual, sin nombrarla.
    expect(muerto?.text).toBe(
      `El ataque preparado de ${nombreA} no golpea: ${nombreB} cayó antes del impacto`,
    );
    for (const l of [describeEvent(cola, s, catalog), lejos, muerto]) {
      if (!l) throw new Error("sin línea");
      expect(iconoLinea(l)).toBe("ui.tiempo.carga");
      expect(categoriaLinea(l)).toBe("preparar");
    }
    expect(
      describeEvents(
        [{ type: "PreparedAttackTriggered", accidentId: "acc-20", ut: 30 }],
        s,
        catalog,
      ),
    ).toEqual([]);
  });

  it("TC-969 rótulos del tablero: «Hechizo → Unidad», estado ganado y perdido, carga, impacto y fallo con motivo", () => {
    const cast: DomainEvent = {
      type: "SpellCast",
      casterId: a,
      spellId: "spell.paralyze",
      target: e.cell,
      pmCost: 100,
      failChance: 0.2,
      rolls: [0.9],
      affected: [b],
    };
    expect(rotuloDe(cast, s, catalog)).toMatchObject({
      tipo: "hechizo",
      unitId: a,
      texto: `Parálisis → ${nombreB}`,
    });
    expect(describeEvent(cast, s, catalog)?.text).toBe(
      `${nombreA} lanza Parálisis sobre ${nombreB} (−100 PM)`,
    );
    expect(rotuloDe(aplicar("state.paralyzed"), s, catalog)).toMatchObject({
      tipo: "estado-aplicado",
      unitId: b,
      texto: "Paralizado",
      stateId: "state.paralyzed",
      mejora: false,
    });
    expect(
      rotuloDe(
        {
          type: "StateCleared",
          accidentId: "acc-1",
          instanceId: "st-1",
          targetId: b,
          stateId: "state.paralyzed",
          ut: 30,
        },
        s,
        catalog,
      ),
    ).toMatchObject({
      tipo: "estado-perdido",
      texto: "Fin de Paralizado",
      stateId: "state.paralyzed",
    });
    expect(
      rotuloDe(
        {
          type: "PreparedAttackQueued",
          accidentId: "acc-2",
          attackerId: a,
          defenderId: b,
          actionId: "weapon.axe",
          ut: 30,
        },
        s,
        catalog,
      ),
    ).toMatchObject({
      tipo: "carga",
      unitId: a,
      texto: "Carga Hacha…",
      detalle: "impacta en la UT 30",
    });
    expect(
      rotuloDe(
        {
          type: "PreparedAttackCancelled",
          accidentId: "acc-2",
          attackerId: a,
          defenderId: b,
          reason: "OBJETIVO_MUERTO",
          actionId: "weapon.axe",
        },
        s,
        catalog,
      ),
    ).toMatchObject({
      tipo: "preparado-falla",
      unitId: a,
      texto: "Hacha no golpea",
      detalle: `${nombreB} cayó antes del impacto`,
    });
    const golpeNormal = {
      type: "AttackResolved",
      attackerId: a,
      defenderId: b,
      actionId: "weapon.axe",
      prepared: false,
    };
    expect(rotuloDe(golpeNormal as DomainEvent, s, catalog)).toBeNull();
    expect(rotuloDe({ ...golpeNormal, prepared: true } as DomainEvent, s, catalog)).toMatchObject({
      tipo: "preparado-impacta",
      unitId: b,
      texto: "¡Hacha impacta!",
    });
    expect(rotuloDe({ type: "MatchStarted" }, s, catalog)).toBeNull();
  });
});

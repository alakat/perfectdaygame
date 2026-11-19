/**
 * TC-575 (feliz): el informe desglosa por ascensión y el duelo de luz se juega con las enseñanzas de luz y la regla
 * de alcance nocturno activas. TC-577 (feliz): el informe cuenta las sendas ganadas sin ninguna batalla de día (hito
 * de «Los Noctámbulos»). REQ-075, ESP-009 §6, BRIEF-S §7 (R3).
 */
import { describe, expect, it } from "vitest";
import {
  battleSetup,
  construirInforme,
  dueloDeLuz,
  ganadaSinDia,
  informeMarkdown,
  lucesDe,
  playBattle,
  type BatallaResumida,
  type Luz,
  type ResumenSenda,
  type RunState,
} from "../src";
import { act, newRun } from "./helpers";
import { evidence, sendaCtx } from "./support";

const ctx = sendaCtx();
const plazo = ctx.config.reloj.plazo;
const inicio = ctx.config.reloj.inicio;

const batalla = (luz: Luz, o: Partial<BatallaResumida> = {}): BatallaResumida => ({
  paradaId: "a1e1p0",
  acto: 1,
  ut: 40,
  luz,
  ganada: true,
  atascada: false,
  conRecargo: false,
  ...o,
});

/** Resumen de senda fabricado: una victoria antes del plazo con una batalla de día. */
function resumen(o: Partial<ResumenSenda>): ResumenSenda {
  return {
    politica: "cauto",
    companyId: "guardia",
    seed: 1,
    ascension: 0,
    resultado: "victoria",
    error: null,
    paradaPerdida: null,
    numeroParada: null,
    relojInicio: inicio,
    relojFinal: inicio + 720,
    plazo,
    batallas: [batalla("dia")],
    altos: { raso: 0, campamento: 0 },
    acampadas: { raso: 0, campamento: 0 },
    gastoDescansos: 0,
    ingreso: 40,
    minutosVigilia: 0,
    caidas: 0,
    cicatrices: 0,
    muertes: 0,
    malosEncuentros: { marcha: 0, acampada: 0 },
    diasPerfectos: 0,
    diasCerrados: 0,
    botin: {},
    aflicciones: 0,
    maldicionesAlFinal: 0,
    sendaPerfecta: false,
    elecciones: { mercado: {}, encuentros: {}, malosEncuentros: {}, pactos: {}, campamento: {} },
    duelos: [],
    ensenanzas: {},
    ...o,
  };
}
const derrota = (o: Partial<ResumenSenda>): ResumenSenda =>
  resumen({
    resultado: "derrota",
    paradaPerdida: "a1e2p0",
    numeroParada: 2,
    batallas: [batalla("dia"), batalla("noche", { ganada: false })],
    ...o,
  });

describe("TC-575 informe por ascensión y duelo de luz de R3", () => {
  it("TC-575 el informe agrupa por ascensión; la tabla final se mide en la ascensión 0 con las compañías iniciales", () => {
    const rs = [
      resumen({ seed: 1, ensenanzas: { "luz.hoja_del_alba": 1, "weapon.bow": 1 } }),
      derrota({ seed: 2 }),
      derrota({ seed: 1, ascension: 3 }),
      derrota({ seed: 2, ascension: 3, batallas: [batalla("dia", { atascada: true })] }),
      derrota({ seed: 1, companyId: "errantes" }),
      derrota({ seed: 2, companyId: "errantes" }),
    ];
    const informe = construirInforme(rs, { ronda: 3, fecha: "2026-11-20", config: ctx.config });
    expect(informe.grupos.map((g) => [g.politica, g.companyId, g.ascension, g.pctGanadas])).toEqual(
      [
        ["cauto", "guardia", 0, 50],
        ["cauto", "guardia", 3, 0],
        ["cauto", "errantes", 0, 0],
      ],
    );
    const g0 = informe.grupos[0];
    expect(g0?.ensenanzasPorSenda).toBe(1);
    expect(g0?.ensenanzasDeLuzPorSenda).toBe(0.5);
    const fila = (texto: string) => informe.tablaFinal.find((f) => f.indicador.startsWith(texto));
    // Solo cuenta guardia en la ascensión 0: ni la ascensión 3 ni «Los Errantes» (desbloqueable).
    expect(fila("Sendas ganadas por «cauto»")?.valor).toBe(50);
    expect(fila("Diferencia de sendas ganadas")?.valor).toBe(0);
    // Las batallas atascadas se cuentan con todas las sendas (1 de 10).
    expect(fila("Batallas atascadas")?.valor).toBe(10);
    const md = informeMarkdown(informe);
    expect(md).toContain("| Política | Compañía | Ascensión | Sendas | Ganadas | % |");
    expect(md).toContain("| cauto | guardia | 3 | 2 | 0 | 0 % |");
    expect(md).toContain("## 12. Ascensiones");
    // Media de las iniciales en la ascensión 3 (0 %) frente a la ascensión 0 (50 %): −50 puntos.
    expect(md).toMatch(/\| cauto \| 3 \| 0 % \| — \| 0 % \| 0 % \| -50 \|/);
    expect(md).not.toMatch(/NaN|Infinity/);
    evidence("TC-575", "informe-por-ascension.md", md);
  });

  it("TC-575 el duelo de luz se juega con las enseñanzas de luz y con la regla de alcance nocturno", () => {
    // La Guardia con «Hoja del alba» (de día +2 de fuerza, de noche −1) en u1, lista para su primera batalla.
    let run: RunState = newRun(ctx, 2, "guardia");
    run = {
      ...run,
      compania: run.compania.map((u) =>
        u.key === "u1" ? { ...u, ensenanzas: [{ tipo: "arma", id: "luz.hoja_del_alba" }] } : u,
      ),
    };
    const parada = Object.values(run.paradas).find((p) => p.acto === 1 && p.etapa === 1);
    if (!parada) throw new Error("sin parada");
    run = act(ctx, run, { type: "elegirParada", paradaId: parada.id });
    run = act(ctx, run, { type: "desplegar", unidades: run.compania.map((u) => u.key) });
    const p = run.pendiente;
    if (p?.fase !== "batalla") throw new Error("sin batalla");
    const luces = lucesDe(ctx, run);
    // Tres diurnas (+3/−3) y la Hoja del alba (+1/−1).
    expect(luces).toEqual({ propia: "dia", contraria: "noche", diferencia: 8 });
    const setups = (["dia", "noche"] as const).map((luz) =>
      battleSetup(ctx, { ...run, pendiente: { ...p, luz } }),
    );
    const [dia, noche] = setups;
    if (!dia || !noche) throw new Error("sin setups");
    const hoja = "weapon.senda_hoja_del_alba";
    expect(dia.catalog.weapons[hoja]).toBeDefined();
    expect(dia.catalog.weapons[hoja]).not.toEqual(noche.catalog.weapons[hoja]);
    expect(dia.catalog.units["unit.senda_u1"]?.actions).toContain(hoja);
    // De noche se ve peor: las armas largas pierden alcance, para los dos bandos (el catálogo es común).
    const { desde, delta } = ctx.config.luz.alcanceNoche;
    const larga = Object.entries(ctx.catalog.weapons).find(([, w]) => w.reach.max >= desde);
    if (!larga) throw new Error("sin arma larga");
    const [larId, base] = larga;
    expect(dia.catalog.weapons[larId]?.reach.max).toBe(base.reach.max);
    expect(noche.catalog.weapons[larId]?.reach.max).toBe(
      Math.max(base.reach.min, base.reach.max + delta),
    );
    // El duelo da lo mismo que jugar esos setups: usa el catálogo derivado de cada luz.
    const duelo = dueloDeLuz(ctx, run, ["dia", "noche"]);
    const jugado = setups.map((s, i) => {
      const st = playBattle(ctx, s).state;
      return { luz: i === 0 ? "dia" : "noche", ganada: st.status === "ended" && st.winner === "A" };
    });
    expect(duelo.map((d) => ({ luz: d.luz, ganada: d.ganada }))).toEqual(jugado);
    evidence("TC-575", "duelo-con-ensenanzas.json", {
      luces,
      hoja: { dia: dia.catalog.weapons[hoja], noche: noche.catalog.weapons[hoja] },
      armaLarga: {
        id: larId,
        dia: dia.catalog.weapons[larId]?.reach,
        noche: noche.catalog.weapons[larId]?.reach,
      },
      duelo,
    });
  }, 60_000);
});

describe("TC-577 hito de «Los Noctámbulos» en el informe", () => {
  it("TC-577 cuenta las sendas ganadas sin ninguna batalla de día, por política y ascensión", () => {
    const sinDia = [batalla("noche"), batalla("crepusculo"), batalla("noche")];
    const rs = [
      resumen({ politica: "codicioso", companyId: "circulo", seed: 1, batallas: sinDia }),
      resumen({ politica: "codicioso", companyId: "circulo", seed: 2 }),
      derrota({
        politica: "codicioso",
        companyId: "circulo",
        seed: 3,
        batallas: [batalla("noche", { ganada: false })],
      }),
      resumen({ politica: "codicioso", companyId: "noctambulos", seed: 1, batallas: sinDia }),
      resumen({ politica: "cauto", companyId: "circulo", seed: 1 }),
      resumen({ politica: "cauto", companyId: "circulo", seed: 2, ascension: 1, batallas: sinDia }),
    ];
    expect(rs.map(ganadaSinDia)).toEqual([true, false, false, true, false, true]);
    const informe = construirInforme(rs, { ronda: 3, fecha: "2026-11-20", config: ctx.config });
    const g = (p: string, c: string, a = 0) =>
      informe.grupos.find((x) => x.politica === p && x.companyId === c && x.ascension === a);
    expect(g("codicioso", "circulo")).toMatchObject({ ganadasSinDia: 1, pctGanadasSinDia: 33.3 });
    expect(g("codicioso", "noctambulos")).toMatchObject({
      ganadasSinDia: 1,
      pctGanadasSinDia: 100,
    });
    expect(g("cauto", "circulo")).toMatchObject({ ganadasSinDia: 0, pctGanadasSinDia: 0 });
    expect(g("cauto", "circulo", 1)).toMatchObject({ ganadasSinDia: 1, pctGanadasSinDia: 100 });
    const md = informeMarkdown(informe);
    expect(md).toContain("### Hito de «Los Noctámbulos»");
    expect(md).toContain("| codicioso | 0 | 2 de 4 | 50 % | circulo: 1 · noctambulos: 1 |");
    expect(md).toContain("| cauto | 0 | 0 de 1 | 0 % | — |");
    expect(md).toContain("| cauto | 1 | 1 de 1 | 100 % | circulo: 1 |");
    evidence("TC-577", "hito-noctambulos.md", md);
  });
});

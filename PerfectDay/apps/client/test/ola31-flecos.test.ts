// Ola 3.1, flecos del combate: (a) el pronóstico no promete más daño del que le queda al objetivo («Quita 60 PV (de
// 135)»), ni en la frase ni en la cifra del bocadillo; (b) la ficha de La Senda no enseña «acierto 100 %» cuando no
// hay tirada (reglas v2). Solo presentación de cifras del núcleo (DEC-079).
import { describe, expect, it } from "vitest";
import type { PrevisionGolpe } from "@perfectday/rules-core";
import { cifraRecortada, textoImporte, textoResultado } from "../src/game/prevision";
import { textoAcierto, textoAguante } from "../src/game/senda/ficha";
import { evidence } from "./support";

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
    criticoPor: [],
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
  } as PrevisionGolpe;
}

describe("TC-1030 el pronóstico recorta el daño a la vida que le queda al objetivo", () => {
  it("TC-1030 con v2 (una cifra): «Quita 60 PV (de 135)» · «Lo derriba», y la cifra del bocadillo es 60", () => {
    const g = golpe({ pv: 60, min: 135, max: 135 });
    expect(textoImporte(g)).toBe("Quita 60 PV (de 135)");
    expect(textoResultado(g)).toBe("Lo derriba");
    expect(cifraRecortada(g)).toBe("60");
    evidence("TC-1030", "v2.json", { importe: textoImporte(g), cifra: cifraRecortada(g) });
  });

  it("TC-1030 con v1 (banda): los extremos se recortan a la vida y entre paréntesis va el golpe entero", () => {
    const g = golpe({
      pv: 400,
      min: 90,
      max: 960,
      tipico: { p10: 165, p90: 300, mediana: 230, esperado: 240 },
    });
    expect(textoImporte(g)).toBe("Quita entre 90 y 400 PV (golpe de 90–960; lo normal: 165–300)");
    expect(cifraRecortada(g)).toBe("165–300");
    const casi = golpe({ pv: 50, min: 60, max: 90 });
    expect(textoImporte(casi)).toBe("Quita 50 PV (de 60–90)");
    expect(cifraRecortada(casi)).toBe("50");
  });

  it("TC-1030 [alternativo] sin pasarse de la vida, o en una cura, el texto no cambia", () => {
    expect(textoImporte(golpe({ pv: 400, min: 10, max: 20 }))).toBe("Quita entre 10 y 20 PV");
    expect(textoImporte(golpe({ pv: 60, min: 60, max: 60 }))).toBe("Quita 60 PV");
    expect(textoImporte(golpe({ pv: 60, min: 100, max: 100, cura: true }))).toBe("Cura 100 PV");
    expect(cifraRecortada(golpe({ pv: 400, min: 12, max: 12 }))).toBe("12");
  });
});

describe("TC-1031 la ficha de La Senda no enseña el acierto cuando no hay tirada", () => {
  it("TC-1031 «acierto 100 %» desaparece; con menos del 100 % (reglas v1 o hechizos) se sigue diciendo", () => {
    expect(textoAcierto(1)).toBeNull();
    expect(textoAcierto(0.9995)).toBeNull();
    expect(textoAcierto(0.85)).toBe("acierto 85 %");
    const rival = { unit: { name: "Soldado" }, rank: 1 } as unknown as Parameters<
      typeof textoAguante
    >[0];
    const arma = { name: "Espada" };
    const seguro = textoAguante(
      rival,
      { arma, danio: { expected: 30, hitsToKill: 3 }, acierto: 1 },
      90,
      false,
    );
    expect(seguro).not.toContain("acertaría");
    expect(seguro).toBe(
      "Un Soldado de rango 1 con Espada le quitaría de media 30 de sus 90 PV por golpe (unos 3 golpes para derribarla).",
    );
    const v1 = textoAguante(
      rival,
      { arma, danio: { expected: 30, hitsToKill: 3 }, acierto: 0.8 },
      90,
      false,
    );
    expect(v1).toContain("acertaría a esta unidad el 80 % de las veces");
    evidence("TC-1031", "textos.json", { seguro, v1 });
  });
});

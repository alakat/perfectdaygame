// Ola 3.1, P-14 (DEC-102, propuesta): la línea de tiempo como cola de turnos. Modelo puro (`modeloCola`,
// `filasCola`) y textos de la fila (`textoCuando`, `textoIntencionFila`), más el marcado del componente: una fila por
// suceso de la pila del núcleo, en orden, con nombre, «en N UT», PV, intención y la sombra de la acción señalada.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { MatchState } from "@perfectday/rules-core";
import { connectionOptions, loadContent, parseOptions } from "../src/game/setup";
import {
  filasCola,
  modeloCola,
  textoCuando,
  textoIntencionFila,
  type FantasmaEntrada,
} from "../src/game/timeline";
import { LocalConnection } from "../src/net/LocalConnection";
import { Timeline } from "../src/ui/combate/Timeline";
import { evidence, manualScheduler } from "./support";

vi.mock("../src/board/Board", () => ({ Board: function Board() {} }));

const { catalog } = loadContent();

function partida(query: string): MatchState {
  return new LocalConnection({
    ...connectionOptions(parseOptions(query)),
    scheduler: manualScheduler(),
  }).getState();
}

const cola = (state: MatchState, extra: Record<string, unknown> = {}) =>
  renderToStaticMarkup(
    createElement(Timeline, {
      state,
      catalog,
      ladoArriba: "A",
      onHover: () => undefined,
      ...extra,
    }),
  );

describe("TC-1024 cola de turnos: modelo y textos de cada fila", () => {
  const s = partida("?modo=hotseat&semilla=7");

  it("TC-1024 una fila por suceso de la pila, en orden de actuación; la activa primero y «más tarde» solo lo de más de +30 UT", () => {
    const m = modeloCola(s, catalog, null);
    const filas = filasCola(m);
    expect(filas.map((f) => (f.tipo === "ficha" ? f.f.orden : -1))).toEqual(
      filas.map((_, k) => k + 1),
    );
    expect(filas[0]?.tipo === "ficha" && filas[0].f.tipo).toBe("activa");
    for (const f of filas) if (f.tipo === "ficha") expect(f.tarde).toBe(f.f.rel > m.escala);
    evidence("TC-1024", "filas.json", filas);
  });

  it("TC-1024 la sombra de la acción va antes del primer suceso que quedaría detrás de ella, nunca antes de la activa", () => {
    const id = s.active?.unitId ?? "";
    const base = { unitId: id, place: 2, of: 5 };
    const conSombra = (index: number, nextUt: number) =>
      filasCola(modeloCola(s, catalog, { ...base, index, nextUt } as FantasmaEntrada));
    const pos = (f: ReturnType<typeof conSombra>) => f.findIndex((x) => x.tipo === "fantasma");
    // Índice 0: justo tras la activa (no delante).
    expect(pos(conSombra(0, s.time + 5))).toBe(1);
    // Índice 2: tras la activa y los dos primeros sucesos de la pila.
    expect(pos(conSombra(2, s.time + 5))).toBe(3);
    // Más allá de la pila: al final; más allá de +30, marcada «más tarde».
    const fin = conSombra(999, s.time + 40);
    expect(pos(fin)).toBe(fin.length - 1);
    expect(fin.at(-1)?.tarde).toBe(true);
  });

  it("TC-1024 «AHORA» para la activa, «ahora» en la misma UT y «en N UT» después", () => {
    expect(textoCuando({ tipo: "activa", rel: 0 })).toBe("AHORA");
    expect(textoCuando({ tipo: "activacion", rel: 0 })).toBe("ahora");
    expect(textoCuando({ tipo: "activacion", rel: 9 })).toBe("en 9 UT");
    expect(textoCuando({ tipo: "ataque-preparado", rel: 3 })).toBe("en 3 UT");
  });

  it("TC-1024 la intención en la fila: el texto de la pastilla del tablero si golpea; si no, en dos palabras", () => {
    const i = { tipo: "golpe" as const, objetivoNombre: "Asesino", cifra: "9", accion: "Espada" };
    expect(textoIntencionFila(i, { texto: "→ Asesino −6" })).toBe("→ Asesino −6");
    expect(textoIntencionFila(i)).toBe("→ Asesino −9");
    expect(textoIntencionFila({ ...i, tipo: "cura", cifra: "5" })).toBe("→ Asesino +5 (cura)");
    expect(textoIntencionFila({ ...i, tipo: "hechizo", accion: "Marchitar" })).toBe(
      "→ Asesino: Marchitar",
    );
    expect(textoIntencionFila({ ...i, tipo: "acercarse" })).toBe("se acerca");
    expect(textoIntencionFila({ ...i, tipo: "esperar" })).toBe("espera");
  });

  it("TC-1024 el marcado: nombre, «en N UT», PV en barra, la activa destacada y la sombra «Tu acción te pondrá aquí»", () => {
    const html = cola(s);
    expect(html).toContain('data-testid="pila-activa"');
    expect(html).toContain("AHORA");
    expect(html).toMatch(/class="tl-pv-cifra">\d+\/\d+</);
    expect(html).toMatch(/en \d+ UT|>ahora</);
    expect(html).not.toContain("pila-fantasma");
    const id = s.active?.unitId ?? "";
    const conSombra = cola(s, {
      ghost: { unitId: id, index: 1, place: 2, of: 5, nextUt: s.time + 5 },
      ghostLabel: "Esperar",
    });
    expect(conSombra).toContain('data-testid="pila-fantasma"');
    expect(conSombra).toContain("Tu acción te pondrá aquí");
    expect(conSombra).toContain("puesto 2 de 5");
    evidence("TC-1024", "cola.html", `${html}\n${conSombra}\n`);
  });
});

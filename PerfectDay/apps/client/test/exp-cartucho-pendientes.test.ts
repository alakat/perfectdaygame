// Pendientes de la prueba del Cartucho isométrico (okf/plan/PENDIENTES-exp-cartucho.md), lógica pura:
// TC-928 (P-01) colocación del menú contextual del despliegue: abajo a la derecha de la casilla y recolocado sin
// salirse del área visible. TC-929 (P-08, P-09) nombres sin el código de la partida, estados visibles con nombre,
// efecto con su valor y duración restante (datos del núcleo, DEC-079), resumen «+N» y cobertura de iconos de
// `hoja-estados` para todos los estados del núcleo. El E2E es tests/e2e/exp-cartucho-pendientes-tablero.spec.ts.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { battleSetup } from "@perfectday/senda";
import type { MatchState } from "@perfectday/rules-core";
import { iconoImagen } from "../src/art/assets";
import { describeEvent, unitLabel } from "../src/game/combatLog";
import {
  estadosDeUnidad,
  ICONO_ESTADO_GENERICO,
  iconoEstado,
  MAX_ICONOS_TABLERO,
  resumenEstados,
  textoEstado,
  unidadesConEstados,
} from "../src/game/estados";
import { unitSheet } from "../src/game/unitSheet";
import { EstadosUnidad } from "../src/ui/combate/EstadosUnidad";
import { PanelUnidad } from "../src/ui/combate/PanelUnidad";
import { colocarMenuDespliegue, MARGEN_MENU } from "../src/ui/senda/menuDespliegue";
import { batallaConEstados, sendaEnBatalla } from "../../../tests/e2e/estados-fixtures";
import { sendaCtx } from "../../../tests/e2e/senda-fixtures";
import { evidence } from "./support";

describe("P-01 menú contextual del despliegue", () => {
  const area = { x0: 0, y0: 0, x1: 1200, y1: 700 };
  const menu = { w: 180, h: 170 };

  it("TC-928 sale de lo más bajo y a la derecha de la casilla y se despliega hacia abajo", () => {
    const casilla = { izquierda: 400, derecha: 480, abajo: 300 };
    const p = colocarMenuDespliegue(casilla, menu, area);
    expect(p).toEqual({
      x: 480 + MARGEN_MENU,
      y: 300 + MARGEN_MENU,
      lado: "derecha",
      subido: false,
    });
    // No pisa la casilla ni nada por encima de su vértice inferior.
    expect(p.x).toBeGreaterThan(casilla.derecha);
    expect(p.y).toBeGreaterThan(casilla.abajo);
  });

  it("TC-928 sin sitio a la derecha va a la izquierda de la casilla; sin sitio abajo sube lo justo", () => {
    const derecha = colocarMenuDespliegue(
      { izquierda: 1000, derecha: 1080, abajo: 300 },
      menu,
      area,
    );
    expect(derecha.lado).toBe("izquierda");
    expect(derecha.x + menu.w).toBeLessThanOrEqual(1000);
    const abajo = colocarMenuDespliegue({ izquierda: 400, derecha: 480, abajo: 640 }, menu, area);
    expect(abajo.subido).toBe(true);
    expect(abajo.y + menu.h).toBe(area.y1 - MARGEN_MENU);
    expect(abajo.x).toBe(480 + MARGEN_MENU);
  });

  it("TC-928 nunca se sale del área visible, aunque la casilla esté fuera o el área sea pequeña", () => {
    const casos = [
      { izquierda: -300, derecha: -220, abajo: -50 },
      { izquierda: 1400, derecha: 1480, abajo: 900 },
      { izquierda: 600, derecha: 680, abajo: 699 },
    ];
    const visible = { x0: 100, y0: 50, x1: 900, y1: 600 };
    const salidas = casos.map((c) => colocarMenuDespliegue(c, menu, visible));
    for (const p of salidas) {
      expect(p.x).toBeGreaterThanOrEqual(visible.x0 + MARGEN_MENU);
      expect(p.x + menu.w).toBeLessThanOrEqual(visible.x1 - MARGEN_MENU);
      expect(p.y).toBeGreaterThanOrEqual(visible.y0 + MARGEN_MENU);
      expect(p.y + menu.h).toBeLessThanOrEqual(visible.y1 - MARGEN_MENU);
    }
    // Área menor que el menú: se pega a la esquina superior izquierda (no se va a coordenadas negativas).
    expect(
      colocarMenuDespliegue({ izquierda: -300, derecha: -220, abajo: -50 }, menu, {
        x0: 0,
        y0: 0,
        x1: 100,
        y1: 100,
      }),
    ).toMatchObject({ x: MARGEN_MENU, y: MARGEN_MENU });
    evidence("TC-928", "colocaciones.json", { casos, visible, salidas });
  });
});

/** Unidad de la partida (falla el test si no existe). */
function unidad(state: MatchState, id: string) {
  const u = state.units[id];
  if (!u) throw new Error(`sin ${id}`);
  return u;
}

describe("P-08 y P-09 estados visibles y unidades sin código", () => {
  const run = sendaEnBatalla();
  const setup = battleSetup(sendaCtx(), run);
  const catalog = setup.catalog;
  const { state } = batallaConEstados(run, {
    A1: ["state.senda_marchito"],
    B1: [
      "state.senda_en_llamas",
      "state.senda_aturdido",
      "state.senda_cegado",
      "state.senda_coraza_arcana",
      "state.senda_sangrado",
    ],
  });

  it("TC-929 «marchito» da nombre, efecto con su valor (del catálogo) y duración restante del estado de la partida", () => {
    const [m] = estadosDeUnidad(state, catalog, "A1");
    const def = catalog.states["state.senda_marchito"];
    expect(m).toMatchObject({
      stateId: "state.senda_marchito",
      nombre: def?.name,
      icono: "state.senda_marchito",
      efectos: ["Fuerza (FUE) −2", "Ataque (ATQ) −1"],
      tono: "empeora",
      proximoTickUt: null,
    });
    const inst = state.units.A1?.states[0];
    expect(m?.restanteUt).toBe((inst?.endsAt ?? 0) - state.time);
    expect(m?.finUt).toBe(inst?.endsAt);
    if (!m) throw new Error("sin Marchito");
    expect(textoEstado(m)).toMatch(
      /^Marchito: Fuerza \(FUE\) −2; Ataque \(ATQ\) −1\. Quedan \d+ UT \(hasta la UT \d+\)\.$/,
    );
  });

  it("TC-929 un estado periódico explica el porcentaje y cuándo toca el siguiente efecto (de la pila); un buen estado es «mejora»", () => {
    const b1 = estadosDeUnidad(state, catalog, "B1");
    const llamas = b1.find((e) => e.stateId === "state.senda_en_llamas");
    expect(llamas?.efectos).toEqual(["Pierde el 8 % de su vida máxima cada 5 UT"]);
    const tick = state.stack.find(
      (a) => a.kind === "stateTick" && a.instanceId === llamas?.instanceId,
    );
    expect(llamas?.proximoTickUt).toBe((tick?.ut ?? -1) - state.time);
    expect(b1.find((e) => e.stateId === "state.senda_coraza_arcana")?.tono).toBe("mejora");
  });

  it("TC-929 en el tablero, 3 iconos como máximo y «+N» con el resto; en la ventana, todos", () => {
    const b1 = estadosDeUnidad(state, catalog, "B1");
    const r = resumenEstados(b1);
    expect(MAX_ICONOS_TABLERO).toBe(3);
    expect(r.visibles).toHaveLength(3);
    expect(r.resto).toBe(2);
    expect(resumenEstados(b1.slice(0, 2))).toMatchObject({ resto: 0 });
    const tablero = renderToStaticMarkup(
      createElement(EstadosUnidad, { unitId: "B1", estados: b1, max: 3 }),
    );
    expect(tablero.match(/data-testid="estado-icono"/g)).toHaveLength(3);
    expect(tablero).toMatch(/data-testid="estados-mas"[^>]*data-resto="2"[^>]*>\+2</);
    const panel = renderToStaticMarkup(
      createElement(PanelUnidad, {
        state,
        catalog,
        unitId: "B1",
        esActiva: false,
        ladoArriba: "A",
        onFicha: () => {},
      }),
    );
    expect(panel).toMatch(/data-testid="pu-estados"/);
    expect(panel.match(/data-testid="estado-icono"/g)).toHaveLength(5);
    expect(panel).not.toMatch(/estados-mas/);
    expect(unidadesConEstados(state, catalog).map((u) => u.unitId)).toEqual(["A1", "B1"]);
    evidence("TC-929", "estados-B1.json", b1);
  });

  it("TC-929 todos los estados del núcleo tienen icono aprobado en `hoja-estados`; uno sin icono usa el genérico", () => {
    const ids = Object.keys(catalog.states);
    const sinIcono = ids.filter((id) => !iconoImagen(id));
    expect(sinIcono).toEqual([]);
    expect(iconoEstado("state.inventado")).toBe(ICONO_ESTADO_GENERICO);
    const raro: MatchState = {
      ...state,
      units: {
        ...state.units,
        A2: {
          ...unidad(state, "A2"),
          states: [
            {
              instanceId: "st-x",
              stateId: "state.inventado",
              appliedAt: 0,
              endsAt: 10,
              modifiers: [],
            },
          ],
        },
      },
    };
    expect(estadosDeUnidad(raro, catalog, "A2")[0]).toMatchObject({
      nombre: "state.inventado",
      icono: ICONO_ESTADO_GENERICO,
      efectos: ["Sin efecto sobre los atributos"],
    });
    // Una unidad caída no enseña estados.
    const caida: MatchState = {
      ...state,
      units: { ...state.units, A1: { ...unidad(state, "A1"), alive: false } },
    };
    expect(estadosDeUnidad(caida, catalog, "A1")).toEqual([]);
    evidence("TC-929", "cobertura-iconos.json", { estados: ids, sinIcono });
  });

  it("TC-929 P-08: el registro, la ficha y el panel nombran a la unidad sin el código de la partida", () => {
    expect(unitLabel(state, "A1")).toBe(state.units.A1?.name);
    const linea = describeEvent(
      { type: "UnitDied", unitId: "B1", cause: "prueba", purged: [] } as never,
      state,
      catalog,
    );
    expect(linea?.text).toBe(`${state.units.B1?.name} muere`); // A-14 (ola 6): sin la causa en código
    expect(linea?.actor).toMatchObject({ id: "B1", side: "B" });
    const panel = renderToStaticMarkup(
      createElement(PanelUnidad, {
        state,
        catalog,
        unitId: "A1",
        esActiva: true,
        ladoArriba: "A",
        onFicha: () => {},
      }),
    );
    const texto = panel.replace(/<[^>]+>/g, " ");
    expect(texto).not.toMatch(/\b[AB]\d\b/);
    expect(panel).toMatch(/data-unidad="A1"/);
    const ficha = unitSheet(state, catalog, "A1");
    expect(ficha.kind === "viva" && ficha.states[0]?.stateId).toBe("state.senda_marchito");
  });
});

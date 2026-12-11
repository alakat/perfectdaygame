// EXP-ARTE, carril P (DEC-089, DEC-090): las piezas React que pintan los assets aprobados en las pantallas. El
// sprite de una unidad sale en su color de bando y con el aro de su rango; sin asset, el arte procedural de
// respaldo. Los iconos usan la PNG si existe y el SVG si no. TC-885 (unitario).
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { iconoImagen } from "../src/art/assets";
import { UI_ENTRIES } from "../src/art/ui";
import { Icono } from "../src/ui/base/Icono";
import { Retrato } from "../src/ui/base/Retrato";
import { escalaPixel, Objeto } from "../src/ui/cartucho/Arte";
import { Lapida } from "../src/ui/cartucho/EscenaIso";
import { SpriteUnidad } from "../src/ui/cartucho/SpriteUnidad";
import { evidence } from "./support";

const html = (el: Parameters<typeof renderToStaticMarkup>[0]) => renderToStaticMarkup(el);
const soldado = { classId: "class.soldier" };

describe("TC-885 pantallas con los assets aprobados (DEC-089)", () => {
  it("escala a factores enteros (o ½) cuando está cerca y nunca crece con soloAbajo", () => {
    expect(escalaPixel(1)).toBe(1);
    expect(escalaPixel(2.9)).toBe(3);
    expect(escalaPixel(1.5)).toBe(1.5);
    expect(escalaPixel(0.52)).toBe(0.5);
    expect(escalaPixel(2.57, true)).toBe(2);
    expect(escalaPixel(1.9, true)).toBe(1.9);
    expect(escalaPixel(0)).toBe(1);
  });

  it("el sprite pinta la PNG en su bando: compañía azul, rival rojo, sin bando azul", () => {
    const comp = html(
      createElement(SpriteUnidad, { unit: soldado, unitId: "unit.soldier", bando: "compania" }),
    );
    expect(comp).toContain("sprite-soldado-azul.png");
    expect(comp).toContain('data-tela="azul"');
    expect(comp).toContain("c-sprite--png");
    const rival = html(
      createElement(SpriteUnidad, { unit: soldado, unitId: "unit.soldier", bando: "rival" }),
    );
    expect(rival).toContain("sprite-soldado-rojo.png");
    const sinBando = html(createElement(SpriteUnidad, { unit: soldado, unitId: "unit.soldier" }));
    expect(sinBando).toContain("sprite-soldado-azul.png");
    // Los rivales solo tienen variante roja: aunque se pida azul, sale la roja.
    const bruto = html(
      createElement(SpriteUnidad, {
        unit: { classId: "class.x" },
        unitId: "unit.rival_bruto",
        color: "azul",
      }),
    );
    expect(bruto).toContain("sprite-rival-bruto-rojo.png");
  });

  it("el aro de veteranía del rango va bajo los pies y sustituye a la peana (DEC-090)", () => {
    const con = html(
      createElement(SpriteUnidad, {
        unit: soldado,
        unitId: "unit.soldier",
        bando: "compania",
        rango: 4,
      }),
    );
    expect(con).toContain("aro-rango-4.png");
    expect(con).toContain('data-rango="4"');
    expect(con).not.toContain("c-sprite-peana");
    const fuera = html(
      createElement(SpriteUnidad, { unit: soldado, unitId: "unit.soldier", rango: 9 }),
    );
    expect(fuera).not.toContain("aro-rango");
    const retrato = html(
      createElement(Retrato, { unit: soldado, unitId: "unit.soldier", bando: "rival", rango: 2 }),
    );
    expect(retrato).toContain("sprite-soldado-rojo.png");
    expect(retrato).toContain("aro-rango-2.png");
  });

  it("proporcional: el Goliat es más alto que el Soldado a la misma caja; sentado, más bajo", () => {
    const px = (unitId: string, classId: string, pose: "idle" | "sentado" = "idle") => {
      const s = html(
        createElement(SpriteUnidad, {
          unit: { classId },
          unitId,
          size: 96,
          proporcional: true,
          pose,
        }),
      );
      const m = /<img[^>]*class="c-sprite-img"[^>]*>/.exec(s)?.[0] ?? "";
      return Number(/height="(\d+)"/.exec(m)?.[1]);
    };
    expect(px("unit.soldier", "class.soldier")).toBe(96);
    expect(px("unit.goliath", "class.goliath")).toBe(132);
    expect(px("unit.soldier", "class.soldier", "sentado")).toBe(70);
  });

  it("sin asset para la unidad queda el sprite procedural (respaldo, nunca un hueco)", () => {
    const s = html(
      createElement(SpriteUnidad, {
        unit: { classId: "class.inventada" },
        unitId: "unit.inventada",
      }),
    );
    expect(s).toContain("c-sprite--procedural");
    expect(s).toContain("<canvas");
    expect(s).not.toContain("<img");
  });

  it("los iconos con PNG la usan y los demás conservan el SVG procedural", () => {
    const png = html(createElement(Icono, { id: "ui.recurso.pv", size: 24 }));
    expect(png).toContain("ui.recurso.pv.png");
    expect(png).toContain('data-png="true"');
    const desconocido = html(createElement(Icono, { id: "ui.recurso.inexistente", size: 24 }));
    expect(desconocido).toContain("<svg");
    expect(desconocido).toContain('data-generico="true"');
  });

  it("lápida y objetos salen de sus PNG; un objeto inexistente pinta su respaldo", () => {
    expect(html(createElement(Lapida, { size: 72 }))).toContain("objeto-lapida.png");
    expect(
      html(
        createElement(Objeto, {
          id: "objeto-inexistente",
          respaldo: createElement("b", null, "R"),
        }),
      ),
    ).toBe("<b>R</b>");
  });

  it("inventario: qué iconos de interfaz `ui.*` tienen PNG y cuáles se quedan con el SVG", () => {
    const ids = UI_ENTRIES.map((e) => e.id).filter((id) => id.startsWith("ui."));
    const sinPng = ids.filter((id) => iconoImagen(id) === undefined);
    evidence("EXP-ARTE/TC-885", "iconos-ui.json", {
      total: ids.length,
      conPng: ids.length - sinPng.length,
      sinPng,
    });
    // «Mover» del combate (`ui.combate.mov`) no tiene hoja propia: comparte la bota de `ui.attr.mov`.
    expect(iconoImagen("ui.combate.mov")?.src).toMatch(/ui\.attr\.mov\.png$/);
    expect(sinPng).toEqual([]);
  });
});

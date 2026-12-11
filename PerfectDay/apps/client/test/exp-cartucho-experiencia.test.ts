// EXP-CARTUCHO (DEC-087, DEC-090): geometría del sprite para lo que flota encima (Experiencia ganada, MVP,
// «¡Ascenso!»). Fallo de Miki 2026-12-03: el aro sube la PNG `pie` px sobre su caja y tapaba el «+N». TC-904 (unitario).
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { sobresaleSprite, SpriteUnidad } from "../src/ui/cartucho/SpriteUnidad";

/** Alto pintado y `bottom` (pie) de la PNG, leídos del HTML real del sprite. */
function pintado(unitId: string, classId: string, size: number, rango?: number) {
  const s = renderToStaticMarkup(
    createElement(SpriteUnidad, {
      unit: { classId },
      unitId,
      size,
      bando: "compania",
      proporcional: true,
      rango,
    }),
  );
  const img = /<img[^>]*class="c-sprite-img"[^>]*>/.exec(s)?.[0] ?? "";
  return {
    alto: Number(/height="(\d+)"/.exec(img)?.[1]),
    pie: Number(/bottom:\s*(\d+)px/.exec(img)?.[1] ?? 0),
  };
}

describe("TC-904 lo que flota sobre una unidad sube lo que su sprite sobresale de la caja", () => {
  it.each([
    ["unit.soldier", "class.soldier", 72, 1],
    ["unit.lancer", "class.lancer", 72, 1],
    ["unit.soldier", "class.soldier", 96, 3],
    ["unit.goliath", "class.goliath", 48, 2],
  ])("%s a %ipx con aro de rango %i: alto + pie − caja", (unitId, classId, size, rango) => {
    const p = pintado(unitId, classId, size, rango);
    const s = sobresaleSprite({
      unit: { classId },
      unitId,
      size,
      bando: "compania",
      proporcional: true,
      rango,
    });
    expect(p.pie).toBeGreaterThan(0);
    expect(s).toBe(Math.max(0, p.alto + p.pie - size));
    // El Soldado (alto de referencia) llena la caja: solo sobresale el pie del aro.
    if (unitId === "unit.soldier") expect(s).toBe(p.pie);
  });

  it("sin asset (respaldo procedural) no sobresale", () => {
    expect(
      sobresaleSprite({ unit: { classId: "class.inexistente" }, unitId: "unit.x", size: 72 }),
    ).toBe(0);
  });
});

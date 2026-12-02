// DEC-089: el manifiesto de assets aprobados resuelve sprites por unidad, clase, bando y pose, aros e iconos.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  aroImagen,
  arteImagen,
  claveTexturaSprite,
  iconoImagen,
  spriteAssetId,
  spriteImagen,
  todasLasImagenes,
} from "../src/art/assets";

const PUBLIC = join(__dirname, "..", "public");

describe("assets de pixel art (DEC-089)", () => {
  it("resuelve unidad, rival con estandarte y respaldo por clase", () => {
    expect(spriteAssetId("unit.lancer", undefined)).toBe("sprite-lancero");
    expect(spriteAssetId("unit.rival_portaestandarte_halcon", undefined)).toBe(
      "sprite-rival-portaestandarte",
    );
    expect(spriteAssetId("unit.rival_tirador_sombras", undefined)).toBe(
      "sprite-rival-tirador-sombras",
    );
    expect(spriteAssetId("unit.inventada", "class.archer")).toBe("sprite-arquero");
    expect(spriteAssetId("unit.inventada", "class.x")).toBeUndefined();
  });

  it("elige la variante de bando y cae a la otra si falta (rivales solo en rojo)", () => {
    expect(spriteImagen("unit.soldier", undefined, "azul")?.src).toMatch(
      /sprite-soldado-azul\.png$/,
    );
    expect(spriteImagen("unit.soldier", undefined, "rojo")?.src).toMatch(
      /sprite-soldado-rojo\.png$/,
    );
    expect(spriteImagen("unit.rival_bruto", undefined, "azul")?.src).toMatch(
      /sprite-rival-bruto-rojo\.png$/,
    );
    expect(claveTexturaSprite("unit.rival_bruto", undefined, "azul")).toBe(
      "sprite-rival-bruto:rojo",
    );
  });

  it("usa la pose sentada si existe y si no la de pie", () => {
    expect(spriteImagen("unit.mage", undefined, "azul", "sentado")?.src).toMatch(
      /sprite-mago-sentado-azul\.png$/,
    );
    expect(spriteImagen("unit.rival_bruto", undefined, "rojo", "sentado")?.src).toMatch(
      /sprite-rival-bruto-rojo\.png$/,
    );
  });

  it("tiene los seis aros de veteranía y ninguno fuera de rango", () => {
    for (let r = 1; r <= 6; r++) expect(aroImagen(r)).toBeDefined();
    expect(aroImagen(0)).toBeUndefined();
    expect(aroImagen(7)).toBeUndefined();
  });

  it("encuentra iconos de interfaz, escenas y texturas", () => {
    expect(iconoImagen("ui.attr.atq")).toBeDefined();
    expect(arteImagen("escena-portada")).toBeDefined();
    expect(arteImagen("loseta-marca-suelo-a", "rombo")).toBeDefined();
  });

  it("cada imagen del manifiesto existe en public/", () => {
    const todas = todasLasImagenes();
    expect(todas.length).toBeGreaterThan(300);
    for (const { imagen } of todas)
      expect(existsSync(join(PUBLIC, imagen.src.replace(/^\//, "")))).toBe(true);
  });
});

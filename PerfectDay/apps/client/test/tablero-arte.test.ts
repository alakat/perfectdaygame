// EXP-ARTE, carril T (DEC-089, DEC-090): qué asset pinta cada pieza del tablero isométrico (losetas a/b
// deterministas, obstáculos y cortado por región, aros por rango) y que existen en `public/` (TC-850..TC-859).
import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  anclaObstaculo,
  aroDe,
  claveRombo,
  cortadoDe,
  escalaAro,
  escalaObstaculo,
  imagenAro,
  imagenesTablero,
  imagenObjeto,
  imagenRombo,
  losetaDe,
  obstaculoDe,
  REGIONES,
  regionDeActo,
} from "../src/board/arteTablero";
import { makeProjection, TESELA_ISO } from "../src/board/projection";

const PUBLIC = join(__dirname, "..", "public");
const enDisco = (src: string) => existsSync(join(PUBLIC, src.replace(/^\/+/, "")));

describe("EXP-ARTE tablero: assets de cada pieza", () => {
  it("región del combate: id de acto o, fuera de La Senda, La Marca", () => {
    expect(regionDeActo("paso")).toBe("paso");
    expect(regionDeActo("ciudadela")).toBe("ciudadela");
    expect(regionDeActo(undefined)).toBe("marca");
    expect(regionDeActo("inventada")).toBe("marca");
    expect(regionDeActo(null)).toBe("marca");
  });

  it("losetas: deterministas por casilla, mezcla a/b sin patrón de ajedrez y con espejos", () => {
    const n = { a: 0, b: 0, espejo: 0 };
    let ajedrez = true;
    for (let y = 0; y < 14; y++)
      for (let x = 0; x < 14; x++) {
        const l = losetaDe("marca", x, y);
        expect(losetaDe("marca", x, y)).toEqual(l); // determinista
        if (l.assetId.endsWith("-b")) n.b++;
        else n.a++;
        if (l.espejo) n.espejo++;
        if (l.assetId.endsWith("-b") !== ((x + y) % 2 === 0)) ajedrez = false;
      }
    expect(n.a).toBeGreaterThan(n.b); // la «a» domina y la «b» salpica
    expect(n.b).toBeGreaterThan(14);
    expect(n.espejo).toBeGreaterThan(40);
    expect(ajedrez).toBe(false);
  });

  it("obstáculos: árbol → alto, roca → bajo (a 0,75), hierba → ninguno; base por delante del centro", () => {
    expect(obstaculoDe("paso", "terrain.tree")).toBe("obstaculo-paso-alto");
    expect(obstaculoDe("ciudadela", "terrain.rock")).toBe("obstaculo-ciudadela-roca");
    expect(obstaculoDe("marca", "terrain.grass")).toBeUndefined();
    expect(obstaculoDe("marca", undefined)).toBeUndefined();
    expect(escalaObstaculo("obstaculo-marca-roca")).toBe(0.75);
    expect(escalaObstaculo("obstaculo-marca-alto")).toBe(0.6);
    expect(anclaObstaculo("obstaculo-marca-alto", 32)).toBeGreaterThan(0);
    expect(anclaObstaculo("obstaculo-marca-roca", 32)).toBeGreaterThan(0);
  });

  it("aros de veteranía: solo rangos enteros 1–6 (camino de error: fuera de rango, sin aro)", () => {
    for (let r = 1; r <= 6; r++) {
      expect(aroDe(r)).toBe(`aro-rango-${r}`);
      expect(enDisco(imagenAro(r)?.src ?? "")).toBe(true);
    }
    for (const r of [0, 7, -1, 2.5, undefined]) {
      expect(aroDe(r)).toBeUndefined();
      expect(imagenAro(r)).toBeUndefined();
    }
    expect(escalaAro(58)).toBe(1);
    expect(escalaAro(120)).toBe(2); // el Goliath
  });

  it("cada región tiene sus dos losetas en rombo, su cortado y sus dos obstáculos, y están en disco", () => {
    for (const r of REGIONES) {
      for (const id of [`loseta-${r}-suelo-a`, `loseta-${r}-suelo-b`]) {
        const im = imagenRombo(id);
        expect(im?.w).toBe(256);
        expect(im?.h).toBe(128);
        expect(enDisco(im?.src ?? "")).toBe(true);
      }
      for (const id of [cortadoDe(r), `obstaculo-${r}-alto`, `obstaculo-${r}-roca`])
        expect(enDisco(imagenObjeto(id)?.src ?? "")).toBe(true);
    }
  });

  it("precarga del tablero: sprites, aros, losetas en rombo, cortados y obstáculos; sin escenas ni iconos", () => {
    const claves = imagenesTablero().map((i) => i.clave);
    expect(claves).toContain("sprite-soldado:azul");
    expect(claves).toContain("sprite-rival-bruto:rojo");
    expect(claves).toContain("aro-rango-6");
    expect(claves).toContain(claveRombo("loseta-paso-suelo-b"));
    expect(claves).toContain("cortado-ciudadela");
    expect(claves).toContain("obstaculo-marca-alto");
    expect(claves.some((c) => c.startsWith("escena-") || c.startsWith("ui."))).toBe(false);
  });

  it("proyección isométrica de los assets: rombo de 128 px y canto alto para el cortado", () => {
    const p = makeProjection("isometrica", { cols: 10, rows: 10 }, 72);
    const [n, e, s] = p.cellPolygon([0, 0]);
    expect((e?.x ?? 0) - (n?.x ?? 0)).toBe(TESELA_ISO / 2);
    expect((s?.y ?? 0) - (n?.y ?? 0)).toBe(TESELA_ISO / 2);
    expect(p.relief).toBeGreaterThan(TESELA_ISO * 1.5);
  });
});

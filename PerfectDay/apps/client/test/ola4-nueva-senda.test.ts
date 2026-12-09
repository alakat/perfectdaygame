// Ola 4, P-13 (DEC-110 propuesta): plano del diorama de «Elige tu compañía». TC-1104.
import { describe, expect, it } from "vitest";
import { DIORAMA, MAX_DOBLE, puestosDiorama, TERRENO_DIORAMA } from "../src/ui/senda/dioramaPlan";

describe("TC-1104 diorama de la compañía", () => {
  it("el terreno tiene el tamaño del bloque, un árbol y dos rocas", () => {
    expect(TERRENO_DIORAMA).toHaveLength(DIORAMA.filas);
    for (const fila of TERRENO_DIORAMA) expect(fila).toHaveLength(DIORAMA.cols);
    const todo = TERRENO_DIORAMA.flat();
    expect(todo.filter((t) => t === "terrain.tree")).toHaveLength(1);
    expect(todo.filter((t) => t === "terrain.rock")).toHaveLength(2);
  });

  it("hasta cuatro minis van a doble escala y en orden de izquierda a derecha", () => {
    for (let n = 1; n <= MAX_DOBLE; n++) {
      const { escala, puestos } = puestosDiorama(n);
      expect(escala).toBe(2);
      expect(puestos).toHaveLength(n);
      const dx = puestos.map((p) => p.dx);
      expect(dx).toEqual([...dx].sort((a, b) => a - b));
      expect(new Set(dx).size).toBe(n);
    }
  });

  it("la fila va centrada y dentro del bloque; una sola mini, en el centro", () => {
    expect(puestosDiorama(1).puestos).toEqual([{ dx: 0, dy: 0 }]);
    for (let n = 2; n <= 8; n++) {
      const { puestos } = puestosDiorama(n);
      const suma = puestos.reduce((s, p) => s + p.dx, 0);
      expect(Math.abs(suma)).toBeLessThan(1e-9);
      for (const p of puestos) expect(Math.abs(p.dx)).toBeLessThanOrEqual(0.34);
    }
  });

  it("con cuatro o más, zigzag; con más de cuatro, escala real", () => {
    expect(puestosDiorama(3).puestos.every((p) => p.dy === 0)).toBe(true);
    const cuatro = puestosDiorama(4).puestos.map((p) => p.dy);
    expect(new Set(cuatro).size).toBe(2);
    expect(puestosDiorama(5).escala).toBe(1);
  });

  it("[error] cantidades no válidas no rompen: 0, negativas o con decimales", () => {
    expect(puestosDiorama(0).puestos).toEqual([]);
    expect(puestosDiorama(-3).puestos).toEqual([]);
    expect(puestosDiorama(2.7).puestos).toHaveLength(2);
  });
});

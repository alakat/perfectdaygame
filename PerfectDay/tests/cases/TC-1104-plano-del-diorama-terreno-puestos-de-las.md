---
id: TC-1104
type: test
title: "Plano del diorama: terreno, puestos de las minis y escala"
status: vigente
tags: [test, happy-path, nivel-unitario, ola4, senda, nueva-senda, p-13]
relations:
  traces_to: [PEND-EXP-CARTUCHO]
  implemented_by: [apps/client/test/ola4-nueva-senda.test.ts, apps/client/src/ui/senda/dioramaPlan.ts]
  related: [DEC-110, DEC-089]
---

# TC-1104 — Plano del diorama: terreno, puestos de las minis y escala

- **Tipo:** camino feliz y alternativos (cantidades no válidas)
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** P-13.
- **Datos de prueba:** Cantidades de minis de 0 a 8, negativas y con decimales.
- **Pasos:** Llamar a `puestosDiorama(n)` y revisar `TERRENO_DIORAMA`.
- **Resultado esperado:** Bloque 6×5 con un árbol y dos rocas; hasta 4 minis a doble escala (factor entero), en fila centrada de izquierda a derecha y en zigzag desde 4; con más, escala real; 0, negativas o decimales no rompen.
- **Evidencia:** Salida de Vitest en `tests/results/unit.json`.

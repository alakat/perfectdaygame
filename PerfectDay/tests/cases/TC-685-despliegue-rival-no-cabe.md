---
id: TC-685
type: test
title: "Despliegue rival que no cabe: se completa con la zona"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-052, ESP-012]
  implemented_by: [packages/senda/test/v2-despliegue-rival.test.ts]
  related: [DEC-068]
---

# TC-685 — Despliegue rival que no cabe: se completa con la zona

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-052]]
- **Datos de prueba:** los tres mapas con todas las casillas fuera de las zonas cambiadas por un terreno intransitable de prueba; el primer mapa con tantas unidades como casillas tiene la zona rival.
- **Pasos:** rivalDeployment con los cuatro modos.
- **Resultado esperado:** sin casillas fuera de las zonas, todas las unidades quedan en la zona propia; con más unidades de las que caben en las filas extremas, «flancos» completa con la zona; siempre casillas válidas y distintas.
- **Evidencia:** `tests/evidence/<fecha>/TC-685/` (completado-con-zona.json)

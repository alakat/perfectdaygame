---
id: TC-756
type: test
title: "Duelo de luz en élites y jefes y ventaja de las compañías crepusculares"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [REQ-082, ESP-012]
  implemented_by: [packages/senda/test/bots-v2-duelo.test.ts]
  related: [DEC-071]
---

# TC-756 — Duelo de luz en élites y jefes y ventaja de las compañías crepusculares

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[REQ-082]] (carril S, ESP-010 §8.1 (indicador 32), BRIEF-S §5 (S2-03))
- **Datos de prueba:** La Guardia (semilla 4) en la batalla de la primera etapa convertida en élite, jefe o batalla normal; duelos fabricados: cuatro de compañías de luz propia día o noche (3 de 4 ganados con la propia, 1 de 4 con la contraria) y dos de compañías crepusculares (crepúsculo 2 de 2, día 1 de 2, noche 0 de 2).
- **Pasos:** preguntar `hayDuelo` en cada batalla, en el segundo asalto y fuera de la fase de batalla; pedir `lucesDelDuelo` para cada luz propia; calcular `metricasDuelo` y construir el informe de R2 con esos duelos.
- **Resultado esperado:** hay duelo en el primer asalto de élites y jefes y no en una batalla normal, en el segundo asalto ni fuera de la batalla; se juega de día y de noche, y también en el crepúsculo si es la luz propia; ventaja de 50 puntos con cociente de derrotas 3 y ventaja crepuscular de 75 puntos frente a la media de día y noche (25 %), sin cociente al no haber derrotas en el crepúsculo; sin duelos, todo sin datos; la tabla del duelo del informe lo muestra.
- **Evidencia:** `tests/evidence/<fecha>/TC-756/cuando.json` y `ventaja.json`.

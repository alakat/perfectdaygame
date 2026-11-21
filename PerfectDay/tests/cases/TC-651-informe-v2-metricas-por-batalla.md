---
id: TC-651
type: test
title: "Informe v2: métricas por batalla y participación"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [REQ-082, HU-050, ESP-012]
  implemented_by: [packages/senda/test/bots-v2-informe.test.ts]
  related: [DEC-066, DEC-074]
---

# TC-651 — Informe v2: métricas por batalla y participación

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[REQ-082]], [[HU-050]] (carril S, ESP-010 §8.3, BRIEF-S §4, S1-03)
- **Datos de prueba:** las tres sendas de TC-650 (acto lineal con números de prueba y resultados fabricados).
- **Pasos:** resumir las sendas y construir los informes de muerte permanente (A y B) y del modo clásico (C).
- **Resultado esperado:** por batalla, el tipo (tres batallas y el jefe final), las UT, los tramos (floor de UT entre 10, mínimo 1; 0 en la derrota), la luz del tramo en que empezó, las participantes, las desplegadas y las bajas propias (la muerte de u3; la caída del modo clásico); indicadores 13 (27,5; 60), 14 (2; 6), 18 (0,2 con muerte permanente, 0,25 con el objetivo del modo clásico), 25 (1 desplegada ociosa de 17: 5,9 %) y 6 con «sin datos» en élites y jefes de acto.
- **Evidencia:** `tests/evidence/<fecha>/TC-651/` (metricas-por-batalla.json, indicadores-por-batalla.json).

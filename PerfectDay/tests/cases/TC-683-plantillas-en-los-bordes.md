---
id: TC-683
type: test
title: "Plantillas en los bordes: sin plantilla válida y núcleo más caro que el presupuesto"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-052, ESP-012]
  implemented_by: [packages/senda/test/v2-plantillas.test.ts]
  related: [DEC-068]
---

# TC-683 — Plantillas en los bordes: sin plantilla válida y núcleo más caro que el presupuesto

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-052]]
- **Datos de prueba:** una copia de senda.json sin plantillas de batalla de noche; una configuración de prueba con presupuestoBase 1 y presupuestoPorParada 0 (semillas 1 a 50).
- **Pasos:** parseSendaConfig con la copia; generateRival con la configuración de prueba.
- **Resultado esperado:** parseSendaConfig rechaza la copia (menos de 4 plantillas batalla para la luz noche); con el presupuesto mínimo, el núcleo entra entero, no hay relleno y el mínimo del primer asalto se completa con la unidad del recargo a rango 1.
- **Evidencia:** `tests/evidence/<fecha>/TC-683/` (sin-plantilla.json, nucleo-caro.json)

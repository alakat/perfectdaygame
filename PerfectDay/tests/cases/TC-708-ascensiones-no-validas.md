---
id: TC-708
type: test
title: "Configuraciones de ascensión no válidas y asalto extra de más"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-052, ESP-012]
  implemented_by: [packages/senda/test/v2-ascensiones.test.ts]
  related: [DEC-072]
---

# TC-708 — Configuraciones de ascensión no válidas y asalto extra de más

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-052]]
- **Datos de prueba:** copias de senda.json con asaltosExtra 2, un asalto extra o una guardia en «Patrulla» y rutas de ascensión a un texto o a un índice inexistente; una configuración cuya ascensión 5 fija asaltosExtra a 3.
- **Pasos:** parseSendaConfig con cada copia; generateRival del jefe final con la ascensión 5 de prueba.
- **Resultado esperado:** parseSendaConfig rechaza las cinco copias con la ruta del error; con asaltosExtra por encima de los asaltos extra de la plantilla, generateRival juega solo los que hay.
- **Evidencia:** `tests/evidence/<fecha>/TC-708/` (rechazos.json, asaltos-de-mas.json)

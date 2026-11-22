---
id: TC-846
type: test
title: "[alternativo] Ajustes de balance no válidos y suelo en 0"
status: vigente
tags: [test, error-path, nivel-unitario, senda, senda-v2, ajustes-miki]
relations:
  traces_to: [REQ-082, ESP-012]
  implemented_by: [packages/senda/test/senda2-ajustes-balance.test.ts]
  related: [DEC-085]
---

# TC-846 — [alternativo] Ajustes de balance no válidos y suelo en 0

- **Tipo:** camino de error o alternativo
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[REQ-082]] ([[DEC-085]])
- **Datos de prueba:** copias de `senda.json` con un atributo inexistente, un valor fuera de −5..5, un valor no entero y una unidad que no existe en el catálogo.
- **Pasos:** validar cada copia con `parseSendaConfig`; crear una senda con la unidad inexistente; aplicar un ajuste que dejaría un atributo por debajo de 0.
- **Resultado esperado:** las tres primeras copias se rechazan; la de la unidad inexistente se lee pero `createRun` responde `CONFIG_INVALIDA`; el atributo no baja de 0; sin ajustes, el catálogo es el mismo objeto.
- **Evidencia:** `tests/evidence/<fecha>/TC-846/rechazos.json`.

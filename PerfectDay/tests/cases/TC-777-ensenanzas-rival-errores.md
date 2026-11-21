---
id: TC-777
type: test
title: "Enseñanzas de rival sin candidatas, piezas excluidas y sin hueco"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-068, REQ-078, ESP-012]
  implemented_by: [packages/senda/test/v2-r3-ensenanzas-rival.test.ts]
  related: [DEC-057]
---

# TC-777 — Enseñanzas de rival sin candidatas, piezas excluidas y sin hueco

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-068]]
- **Datos de prueba:** rival sin enseñables (morralla y acechador); copias de senda.json con Sentencia, un tipo equivocado, una pieza inexistente, una del catálogo base y una repetida en `ensenables`; una unidad con todas sus acciones ocupadas.
- **Pasos:** `lootOffer` y `marketPending` sin candidatas ni vistas; `parseSendaConfig` de cada copia; elegir un trofeo de arma con la unidad llena.
- **Resultado esperado:** sin candidatas no hay trofeo y el botín no cambia; el mercado no ofrece ninguna de rival; todas las copias se rechazan y Sentencia nunca es candidata; elegir el trofeo con la unidad sin hueco da `ACCIONES_MAXIMAS`.
- **Evidencia:** `tests/evidence/<fecha>/TC-777/` (excluidas.json, sin-hueco.json)

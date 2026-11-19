---
id: TC-536
type: test
title: "Duelo de luz"
status: vigente
tags: [test, happy-path, nivel-integracion, ola-3, senda]
relations:
  traces_to: [REQ-075, ESP-009]
  implemented_by: [packages/senda/test/bots-duelo.test.ts]
  related: [DEC-059]
---

# TC-536 — Duelo de luz

- **Tipo:** camino feliz
- **Nivel:** integración (vitest)
- **Requisito:** [[REQ-075]] (carril S, ESP-009 §6)
- **Datos de prueba:** configuración de prueba con afinidades de ±5 en ATQ, DEF y AM y rival más caro; primera batalla de La Guardia contra un rival sin unidades diurnas; sendas reales de El Círculo con semillas 1 a 3.
- **Pasos:** rejugar la batalla con la luz propia y la contraria con dueloDeLuz; jugar sendas con y sin onBatalla.
- **Resultado esperado:** con la luz propia gana y con la contraria pierde; la semilla y el rival son los mismos; el run de entrada no cambia; onBatalla se llama una vez por batalla y el resultado de runSenda es el mismo con o sin duelo.
- **Evidencia:** `tests/evidence/<fecha>/TC-536/duelo.json`, `tests/evidence/<fecha>/TC-536/onBatalla.json`.

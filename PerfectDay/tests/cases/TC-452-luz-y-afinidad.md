---
id: TC-452
type: test
title: "Luz de la batalla y afinidad de luz de los dos bandos"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-047, ESP-009]
  implemented_by: [packages/senda/test/light.test.ts]
---

# TC-452 — Luz de la batalla y afinidad de luz de los dos bandos

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-047]]
- **Datos de prueba:** copia de senda.json con una tabla de luz de prueba y una compañía de prueba (soldado diurno, druida crepuscular, goliath neutro) con atributos a 4.
- **Pasos:** calcular unitAttrs con cada luz; entrar en paradas a distintas horas; preparar una batalla de noche.
- **Resultado esperado:** diurna +1 de día y −1 de noche; crepuscular +2 y +1 de INI con luz de crepúsculo; neutra sin cambios; pendiente.ajustes y ajustesRival siguen la tabla; los attrs de battleSetup de los dos bandos llevan la afinidad de setup.luz.
- **Evidencia:** `tests/evidence/<fecha>/TC-452/afinidades.json`, `tests/evidence/<fecha>/TC-452/pendiente.json`, `tests/evidence/<fecha>/TC-452/battle-setup.json`.

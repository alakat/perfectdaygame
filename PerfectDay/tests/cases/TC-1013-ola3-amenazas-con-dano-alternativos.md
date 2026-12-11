---
id: TC-1013
type: test
title: "Zona de peligro con daño: sin defensor, casilla de otra unidad, defensor caído o partida terminada"
status: vigente
tags: [test, camino-alternativo, error, nivel-unitario, exp-ola3, zona-de-peligro, a-09]
relations:
  traces_to: [ESP-011]
  implemented_by: [packages/rules-core/test/amenazas-dano.test.ts, packages/rules-core/src/threats.ts]
  related: [DEC-095]
---

# TC-1013 — Zona de peligro con daño: sin defensor, casilla de otra unidad, defensor caído o partida terminada

- **Tipo:** alternativo y error
- **Nivel:** unitario (Vitest, proyecto rules-core)
- **Historia de usuario o requisito:** [[ESP-011]] (interfaz de combate); ola 3 del análisis de feedback (`okf/plan/ANALISIS-feedback-y-dano.md`: D-5, A-01, A-02, A-09).
- **Datos de prueba:** la escena de TC-1012.
- **Pasos:** casilla vacía sin defensor; casilla de A2 con A1 como defensor; A1 caído; partida terminada; casilla fuera del mapa.
- **Resultado esperado:** sin defensor o sin poder colocarlo, las amenazas siguen (quién y cuándo) con `golpe: null`; terminada o fuera del mapa, lista vacía.
- **Evidencia:** `tests/evidence/<fecha>/TC-1013/sin-defensor.json`.

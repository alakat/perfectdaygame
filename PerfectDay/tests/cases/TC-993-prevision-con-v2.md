---
id: TC-993
type: test
title: "La previsión con v2: una cifra, contraataque aparte y causa del crítico"
status: vigente
tags: [test, happy-path, camino-alternativo, nivel-unitario, exp-ola2, reglas-v2]
relations:
  traces_to: [ESP-013]
  implemented_by: [packages/rules-core/test/reglas-v2.test.ts, packages/rules-core/src/preview.ts]
  related: [DEC-096]
---

# TC-993 — La previsión con v2: una cifra, contraataque aparte y causa del crítico

- **Tipo:** camino feliz, alternativo
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[ESP-013]] (núcleo del daño v2 y conjunto de reglas conmutable).
- **Datos de prueba:** soldado contra soldado paralizado; soldado contra soldado con 25 PV.
- **Pasos:** pedir `previewStrike`.
- **Resultado esperado:** daño 45 exacto con `criticoPor: ["estado"]`, quedan 15 PV; el contraataque es una previsión aparte de 30 PV sin crítico; el desglose da bruto 3, impacto 1 y crítico × 1,5; un golpe letal se anuncia seguro y sin contraataque.
- **Evidencia:** salida de Vitest en `tests/results/unit.json` y ficheros en `tests/evidence/<fecha>/TC-993/`.

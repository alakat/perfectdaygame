---
id: TC-806
type: test
title: "Humo de la recalibración de cierre con participaApoyo y las enseñanzas de rival finales"
status: vigente
tags: [test, happy-path, nivel-integracion, ola-3, senda, senda-v2]
relations:
  traces_to: [REQ-082, ESP-012]
  implemented_by: [packages/senda/test/bots-v2-r3-humo.test.ts]
  related: [DEC-074, DEC-066]
---

# TC-806 — Humo de la recalibración de cierre con participaApoyo y las enseñanzas de rival finales

- **Tipo:** camino feliz
- **Nivel:** integración (vitest)
- **Historia de usuario o requisito:** [[REQ-082]] (carril S, ESP-012 §9 paso 9, BRIEF-S §6 (S3-05))
- **Datos de prueba:** `senda.json` real con `experiencia.participaApoyo` en su valor final y la lista final de `rivales.ensenables`; semillas 1 a 10 por política y modo, repartidas entre las compañías iniciales.
- **Pasos:** jugar cada senda con runSenda.
- **Resultado esperado:** `participaApoyo` es un booleano y la lista de enseñables no está vacía; ninguna senda termina con error ni abandona. No se comprueba ningún indicador.
- **Evidencia:** `tests/evidence/<fecha>/TC-806/humo.json` (valor de participaApoyo, valores calibrados y resumen).

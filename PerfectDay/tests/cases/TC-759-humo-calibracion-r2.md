---
id: TC-759
type: test
title: "Humo de la configuración de la calibración de R2"
status: vigente
tags: [test, happy-path, nivel-integracion, ola-3, senda, senda-v2]
relations:
  traces_to: [REQ-082, ESP-012]
  implemented_by: [packages/senda/test/bots-v2-humo-r2.test.ts]
  related: [DEC-074, DEC-082]
---

# TC-759 — Humo de la configuración de la calibración de R2

- **Tipo:** camino feliz
- **Nivel:** integración (vitest)
- **Historia de usuario o requisito:** [[REQ-082]] (carril S, ESP-012 §9, BRIEF-S §5 (S2-05))
- **Datos de prueba:** `packages/content/data/senda.json` real con la configuración final de la calibración de R2; semillas 1 a 20, repartidas entre las compañías iniciales, por cada una de las seis políticas y cada modo.
- **Pasos:** jugar cada senda con runSenda.
- **Resultado esperado:** ninguna senda termina con error ni abandona; todas acaban en victoria o derrota en el modo pedido; cada parada de combate trae una métrica por asalto. No se comprueba ningún indicador (ESP-012 §8.1).
- **Evidencia:** `tests/evidence/<fecha>/TC-759/humo.json` (valores calibrados y resumen por política y modo).

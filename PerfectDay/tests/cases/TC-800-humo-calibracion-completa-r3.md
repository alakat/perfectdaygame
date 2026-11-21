---
id: TC-800
type: test
title: "Humo de la configuración final de la calibración completa de R3"
status: vigente
tags: [test, happy-path, nivel-integracion, ola-3, senda, senda-v2]
relations:
  traces_to: [REQ-082, ESP-012]
  implemented_by: [packages/senda/test/bots-v2-r3-humo.test.ts]
  related: [DEC-074, DEC-082, DEC-083]
---

# TC-800 — Humo de la configuración final de la calibración completa de R3

- **Tipo:** camino feliz
- **Nivel:** integración (vitest)
- **Historia de usuario o requisito:** [[REQ-082]] (carril S, ESP-012 §9 pasos 6 y 7 y vueltas atrás, BRIEF-S §6 (S3-01))
- **Datos de prueba:** `packages/content/data/senda.json` real con la configuración final de S3-01; semillas 1 a 20, repartidas entre las compañías iniciales, por cada una de las seis políticas y cada modo, con todos los desbloqueos.
- **Pasos:** jugar cada senda con runSenda.
- **Resultado esperado:** ninguna senda termina con error ni abandona; todas acaban en victoria o derrota en el modo y con la compañía pedidos; cada parada de combate trae una métrica por asalto. No se comprueba ningún indicador (ESP-012 §8.1).
- **Evidencia:** `tests/evidence/<fecha>/TC-800/humo.json` (valores calibrados y resumen por política y modo).

---
id: TC-803
type: test
title: "Determinismo del informe final de R3 con 1 y 2 hilos"
status: vigente
tags: [test, happy-path, nivel-integracion, ola-3, senda, senda-v2]
relations:
  traces_to: [REQ-082, ESP-012]
  implemented_by: [packages/senda/test/bots-v2-r3-humo.test.ts]
  related: [DEC-074]
---

# TC-803 — Determinismo del informe final de R3 con 1 y 2 hilos

- **Tipo:** camino feliz
- **Nivel:** integración (vitest, lanza el simulador)
- **Historia de usuario o requisito:** [[REQ-082]] (carril S, BRIEF-S §2 regla 7 y §6 (S3-03))
- **Datos de prueba:** el simulador de R3 con 1 senda por grupo (seis políticas, seis compañías con todos los desbloqueos y «cauto» en las ascensiones 1 a 7), modo permanente, fecha ficticia 1999-01-02.
- **Pasos:** lanzar el simulador con `--hilos=1` y con `--hilos=2` y comparar los dos informes (JSON y Markdown).
- **Resultado esperado:** los dos informes son idénticos byte a byte; el JSON lista las ascensiones 0 a 7 y la tabla final tiene 35 filas. Los ficheros de prueba se borran al terminar.
- **Evidencia:** `tests/evidence/<fecha>/TC-803/determinismo.json` y la copia de los dos ficheros del informe.

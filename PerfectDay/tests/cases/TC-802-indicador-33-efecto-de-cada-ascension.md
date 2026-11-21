---
id: TC-802
type: test
title: "Indicador 33: efecto de cada ascensión (1 a 7) frente a la anterior"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [REQ-082, ESP-012]
  implemented_by: [packages/senda/test/bots-v2-r3-informe.test.ts]
  related: [DEC-072, DEC-074]
---

# TC-802 — Indicador 33: efecto de cada ascensión (1 a 7) frente a la anterior

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[REQ-082]] (carril S, ESP-010 §8.1 y §4.6, BRIEF-S §6 (S3-02))
- **Datos de prueba:** resúmenes de «cauto» construidos a mano: 20 sendas por compañía inicial en cada ascensión de la 0 a la 7, con 10, 9, 8, 7, 6, 5, 4 y 2 ganadas; una senda ganada de «Los Errantes» en la ascensión 1 (no cuenta). Segundo caso: solo las ascensiones 0, 1 y 2.
- **Pasos:** construir el informe de R3 y su Markdown.
- **Resultado esperado:** la fila 33 da −5 puntos de la ascensión 1 a la 6 y −10 en la 7 (frente a la anterior), con el objetivo «De −2 a −8 puntos cada una», y no cumple; el apartado 14 tiene la columna «Frente a la anterior». Con ascensiones sin sendas, su efecto es nulo («—») y la fila no cumple.
- **Evidencia:** `tests/evidence/<fecha>/TC-802/fila-33.json` e `informe-r3.md`.

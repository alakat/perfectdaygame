---
id: TC-1003
type: test
title: "El número flotante del golpe distingue el crítico y su causa"
status: vigente
tags: [test, happy-path, camino-alternativo, nivel-unitario, exp-ola2, reglas-v2, combate, d-2]
relations:
  traces_to: [ESP-013, ESP-011]
  implemented_by: [apps/client/test-v2/ola2-interfaz-combate.test.ts, apps/client/src/game/feedback.ts, apps/client/src/board/Board.ts]
  related: [DEC-095, DEC-096, DEC-079]
---

# TC-1003 — El número flotante del golpe distingue el crítico y su causa

- **Tipo:** camino feliz, alternativo
- **Nivel:** unitario (Vitest, proyecto client-v2)
- **Historia de usuario o requisito:** [[ESP-013]] (núcleo del daño v2) y [[ESP-011]] (interfaz); adaptación a v2 de la interfaz de combate de la ola 1 (D-2, D-6, D-8).
- **Datos de prueba:** cliente con PD_REGLAS=v2: lancero contra goliath, sin estado y con el goliath envenenado.
- **Pasos:** resolver el ataque con el motor y pedir `feedbackFor` del suceso.
- **Resultado esperado:** el golpe normal es «-N» sin segunda línea; el crítico es «¡N!» con la segunda línea «crítico · estado alterado» y las causas del suceso. En pantalla lo comprueban TC-976, TC-978 y TC-1004.
- **Evidencia:** salida de Vitest en `tests/results/unit.json` y ficheros en `tests/evidence/<fecha>/TC-1003/`.

---
id: TC-463
type: test
title: "Derrota segura: fin de la senda con puntuación desglosada"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-043, ESP-009, ESP-012]
  implemented_by: [tests/e2e/ola3-senda-batalla.spec.ts]
  related: [DEC-054, DEC-137]
---

# TC-463 — Derrota segura: fin de la senda con puntuación desglosada

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-043]]
- **Datos de prueba:** guardado de «derrota segura» (compañía a 1 PV y 5 rivales de rango 2); puntuación esperada de runScore sobre el guardado final. Los guardados se construyen en `tests/e2e/senda-fixtures.ts` con createRun, applyAction y serializeRun.
- **Pasos:** desplegar y jugar con «IA juega por mí»; «Continuar»; tras la batalla; fin; «Otra senda».
- **Resultado esperado:** la partida no la gana el bando A; la senda termina con resultado «derrota»; cada línea de la puntuación y el total (ya multiplicado por el modo) coinciden con runScore, con el multiplicador de muerte permanente a la vista; el fin dice «Terminó el día N» y los tramos de margen que puntúan; no se ofrece abandonar; «Otra senda» vuelve al inicio de La Senda sin «Continuar».
- **Evidencia:** `tests/evidence/<fecha>/TC-463/`: `01-antes-de-la-derrota.png`, `02-fin-de-la-partida.png`, `03-fin-con-puntuacion.png`, `04-otra-senda.png`.
- **Cambio (DEC-137):** el fin de senda ya no dice los tramos antes o después del plazo ni los tramos de margen.

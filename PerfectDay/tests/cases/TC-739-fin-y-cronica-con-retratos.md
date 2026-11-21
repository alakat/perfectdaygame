---
id: TC-739
type: test
title: "El fin enseña las muertas con retrato y epitafio y la puntuación con el multiplicador; la crónica, el epitafio con retrato y sello"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-053, ESP-012]
  implemented_by: [tests/e2e/v2-senda-inicio-fin.spec.ts]
  related: [DEC-080]
---

# TC-739 — El fin enseña las muertas con retrato y epitafio y la puntuación con el multiplicador; la crónica, el epitafio con retrato y sello

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-053]]
- **Datos de prueba:** `conMuerta(nueva(), "u1")` con muerte permanente, abandonada desde la interfaz; la puntuación esperada sale de `runScore`.
- **Pasos:** abandonar la senda; leer el fin; pulsar «Otra senda» y leer la crónica.
- **Resultado esperado:** el fin enseña a la muerta con su retrato en gris y su epitafio (nombre y rango), el sello del modo y cada línea de puntuación, el multiplicador del modo y el total de `runScore`; la crónica enseña el epitafio con su retrato y el sello «permanente», también en la mejor puntuación.
- **Evidencia:** `tests/evidence/<fecha>/TC-739/`: `NN-fin-con-muerta.png`, `NN-cronica-con-epitafio.png`.

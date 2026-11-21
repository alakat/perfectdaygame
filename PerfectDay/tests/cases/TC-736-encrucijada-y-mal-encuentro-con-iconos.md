---
id: TC-736
type: test
title: "Cada opción de encrucijada y mal encuentro lleva el icono de lo que cuesta o da y el tiempo en tramos"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-044, ESP-012]
  implemented_by: [tests/e2e/v2-senda-encrucijada.spec.ts]
  related: [DEC-061, DEC-065]
---

# TC-736 — Cada opción de encrucijada y mal encuentro lleva el icono de lo que cuesta o da y el tiempo en tramos

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-044]]
- **Datos de prueba:** `enEncuentro("puente_roto")` (una opción con efecto de reloj); `enMalEncuentro("marcha")`; el estado esperado se calcula con `applyAction`.
- **Pasos:** abrir la encrucijada; leer los iconos de opciones y efectos; elegir la opción con tiempo; abrir el mal encuentro.
- **Resultado esperado:** el título y cada opción llevan su icono de la biblioteca (`ui.*`); cada efecto lleva el suyo y el de reloj es `ui.tiempo.tramo` con «+N tramos»; elegir el rodeo deja el reloj de `applyAction`; el mal encuentro tiene la misma piel y la marcha en curso en tramos.
- **Evidencia:** `tests/evidence/<fecha>/TC-736/`: `NN-encrucijada-con-iconos.png`, `NN-rodeo-elegido.png`, `NN-mal-encuentro-con-iconos.png`.

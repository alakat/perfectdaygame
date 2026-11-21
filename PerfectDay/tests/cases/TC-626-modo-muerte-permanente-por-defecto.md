---
id: TC-626
type: test
title: "Por defecto se empieza con muerte permanente y el sello se ve en los cuatro sitios"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-053, ESP-012]
  implemented_by: [tests/e2e/v2-senda-modo.spec.ts]
  related: [DEC-080]
---

# TC-626 — Por defecto se empieza con muerte permanente y el sello se ve en los cuatro sitios

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-053]]
- **Datos de prueba:** semilla 101, crónica completa y `modos.porDefecto` de la configuración.
- **Pasos:** abrir la elección de compañía; empezar con «guardia»; recargar; continuar; abandonar; volver al inicio.
- **Resultado esperado:** el selector está activado y su frase dice «Quien cae en combate no vuelve. La puntuación vale × 1,5» (multiplicador leído de la configuración); el guardado tiene `muertePermanente: true`; el sello «Muerte permanente» se ve en la cabecera, en «Continuar», en el fin y en la crónica; el texto de compartir es el de `shareText` y su primera línea nombra el modo.
- **Evidencia:** `tests/evidence/<fecha>/TC-626/`: `NN-selector-activado.png`, `NN-cabecera-con-sello.png`, `NN-continuar-con-sello.png`, `NN-cronica-con-sello.png`.

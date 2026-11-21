---
id: TC-670
type: test
title: "El pronóstico enseña su estado vacío y el registro lleva un icono por línea"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [REQ-090, ESP-012]
  implemented_by: [tests/e2e/v2-combate.spec.ts]
  related: [DEC-077]
---

# TC-670 — El pronóstico enseña su estado vacío y el registro lleva un icono por línea

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[REQ-090]] (carril U, ESP-012 §7.1, tarea U1-07)
- **Datos de prueba:** hot-seat, semilla 7, `anim=0&ia=0`, 1440 × 900.
- **Pasos:** mirar el pronóstico sin acción elegida; pulsar «Esperar» y mirar el registro.
- **Resultado esperado:** el pronóstico dice «Elige un arma y un objetivo para ver el pronóstico»; cada línea del registro lleva un icono de la biblioteca (`data-icono` `ui.*` y su SVG) y la del fin de activación, el de «Terminar».
- **Evidencia:** `tests/evidence/<fecha>/TC-670/`: capturas numeradas por paso (`NN-<paso>.png`).

---
id: TC-026
type: test
title: "Esperar, Terminar y «¡A por ellos!» envían su intención y se reflejan en el registro"
status: vigente
tags: [test, f2, e2e, happy-path]
relations:
  traces_to: [HU-001, HU-012, HU-033, HU-037, REQ-001, REQ-012, REQ-064]
---

# TC-026 — Esperar, Terminar y «¡A por ellos!» envían su intención y se reflejan en el registro

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, Chromium)
- **Data set:** Partida de práctica con `semilla=7`, `anim=0` e `ia=50` por query string.
- **Pasos:** En tres activaciones propias seguidas pulsar «¡A por ellos!», «Terminar» y «Esperar».
- **Resultado esperado:** El registro muestra el intento de «¡A por ellos!» con su probabilidad y resultado, y el cierre de la activación de cada unidad con su próxima UT; capturas tras cada paso.
- **Ejecución:** `pnpm e2e` (evidencias en `tests/evidence/<fecha>/TC-026/`).

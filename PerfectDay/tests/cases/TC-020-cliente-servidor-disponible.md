---
id: TC-020
type: test
title: "El cliente web muestra el servidor disponible"
status: vigente
tags: [test, f0, happy-path]
relations:
  traces_to: [REQ-070, REQ-072, REQ-035]
---

# TC-020 — El cliente web muestra el servidor disponible

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, Chromium)
- **Data set:** Sin datos: servidor real arrancado por Playwright (puerto 2567) y cliente Vite (5173).
- **Pasos:** Abrir la portada; esperar el estado del servidor.
- **Resultado esperado:** Texto «Servidor disponible · protocolo v1»; capturas inicio y servidor disponible.
- **Ejecución:** `pnpm e2e` (evidencias en `tests/evidence/<fecha>/TC-020/`).

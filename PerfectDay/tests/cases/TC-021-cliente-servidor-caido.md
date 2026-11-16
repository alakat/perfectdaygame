---
id: TC-021
type: test
title: "El cliente avisa si el servidor falla o responde fuera de protocolo"
status: vigente
tags: [test, f0, error-path]
relations:
  traces_to: [REQ-070, REQ-072, REQ-035, REQ-071]
---

# TC-021 — El cliente avisa si el servidor falla o responde fuera de protocolo

- **Tipo:** error
- **Nivel:** E2E (Playwright, Chromium)
- **Data set:** Respuestas simuladas con page.route: conexión rechazada y JSON con un campo no permitido (`@class`).
- **Pasos:** Interceptar /api/health con cada fallo y abrir la portada.
- **Resultado esperado:** Alerta «Servidor no disponible» con el motivo (conexión o «respuesta fuera de protocolo»); la UI no se rompe; una captura por fallo.
- **Ejecución:** `pnpm e2e` (evidencias en `tests/evidence/<fecha>/TC-021/`).

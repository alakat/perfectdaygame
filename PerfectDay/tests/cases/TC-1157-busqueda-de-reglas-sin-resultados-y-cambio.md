---
id: TC-1157
type: test
title: "Búsqueda de reglas sin resultados y cambio de pestaña en la enciclopedia"
status: vigente
tags: [test, camino-alternativo, nivel-e2e, ola4, senda, enciclopedia, a-22]
relations:
  traces_to: [ANALISIS-FEEDBACK-DANO]
  implemented_by: [tests/e2e/ola4-enciclopedia.spec.ts, apps/client/src/ui/Enciclopedia.tsx]
  related: [DEC-117]
---

# TC-1157 — Búsqueda de reglas sin resultados y cambio de pestaña en la enciclopedia

- **Tipo:** camino alternativo
- **Nivel:** E2E (Playwright, 960×640)
- **Historia de usuario o requisito:** A-22.
- **Datos de prueba:** Búsquedas «zzzz», «arquero» y «cicatriz».
- **Pasos:** En el popup buscar «zzzz»; en la enciclopedia, con «La Senda» abierta, buscar «arquero» y luego «cicatriz».
- **Resultado esperado:** El popup avisa de que ninguna regla habla de eso; con «arquero» la enciclopedia pasa a una pestaña del catálogo con resultados; con «cicatriz» la pestaña «La Senda» cuenta resultados.
- **Evidencia:** `tests/evidence/<fecha>/OLA4/TC-1157/`; `okf/arte/exp-arte/o4-TC-1157-01-popup-sin-resultados-960.png`.

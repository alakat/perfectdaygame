---
id: TC-911
type: test
title: "Sin senda guardada: CONTINUAR deshabilitada y foco inicial en NUEVA SENDA"
status: vigente
tags: [test, camino-alternativo, nivel-e2e, exp-cartucho, portada, titulo]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-cartucho-titulo.spec.ts, apps/client/src/ui/Portada.tsx, apps/client/src/ui/portadaMenu.ts]
  related: [DEC-094, DEC-091, DEC-086]
---

# TC-911 — Sin senda guardada: CONTINUAR deshabilitada y foco inicial en NUEVA SENDA

- **Tipo:** camino alternativo
- **Nivel:** E2E (Playwright, 1600×900)
- **Historia de usuario o requisito:** [[ESP-011]]; pantalla de título «mesa de guerra» de [[DEC-094]].
- **Datos de prueba:** Almacenamiento vacío (sin senda guardada).
- **Pasos:** Abrir `/` → comprobar CONTINUAR → pasar el ratón y pulsarla → pulsar NUEVA SENDA.
- **Resultado esperado:** CONTINUAR se ve atenuada con `aria-disabled`; ni el ratón la selecciona ni el clic hace nada; NUEVA SENDA lleva la selección y el foco y entra en La Senda.
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-911/01-sin-senda.png`. Copia para revisión: `okf/arte/exp-arte/t-TC-911-01-sin-senda.png`.

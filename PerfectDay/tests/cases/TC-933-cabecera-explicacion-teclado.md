---
id: TC-933
type: test
title: "Cabecera: el foco de teclado abre la explicación, aria-describedby la enlaza y Escape la cierra"
status: vigente
tags: [test, happy-path, nivel-e2e, exp-cartucho, senda, p-07]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-cartucho-pendientes-senda.spec.ts, apps/client/src/ui/senda/Cabecera.tsx, apps/client/src/ui/senda/ExplicacionRecurso.tsx]
  related: [DEC-084, DEC-086]
---

# TC-933 — Cabecera: el foco de teclado abre la explicación, aria-describedby la enlaza y Escape la cierra

- **Tipo:** camino feliz (accesibilidad)
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** [[ESP-011]]; pendiente P-07 de la prueba del Cartucho isométrico (`okf/plan/PENDIENTES-exp-cartucho.md`).
- **Datos de prueba:** Senda nueva por defecto.
- **Pasos:** Enfocar las provisiones; comprobar `aria-describedby`; Tab; Escape.
- **Resultado esperado:** El foco abre el popup de provisiones; `aria-describedby` apunta a un texto oculto que siempre está en el DOM con la explicación y la cifra; Tab pasa a las plazas y su popup; Escape lo cierra sin perder el foco.
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-933/01-foco-en-provisiones.png`; `tests/evidence/<fecha>/EXP-ARTE/TC-933/02-escape-cierra.png`. Copia para revisión: `okf/arte/exp-arte/ps-TC-933-01-foco-en-provisiones.png`; `okf/arte/exp-arte/ps-TC-933-02-escape-cierra.png`.

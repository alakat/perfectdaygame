---
id: TC-934
type: test
title: "Cabecera: en pantalla táctil, tocar un recurso abre su explicación y tocarlo otra vez o fuera la cierra"
status: vigente
tags: [test, camino-alternativo, nivel-e2e, exp-cartucho, senda, p-07]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-cartucho-pendientes-senda.spec.ts, apps/client/src/ui/senda/Cabecera.tsx, apps/client/src/ui/senda/ExplicacionRecurso.tsx]
  related: [DEC-084, DEC-086]
---

# TC-934 — Cabecera: en pantalla táctil, tocar un recurso abre su explicación y tocarlo otra vez o fuera la cierra

- **Tipo:** camino alternativo (táctil)
- **Nivel:** E2E (Playwright, 1280×720, contexto con `hasTouch`)
- **Historia de usuario o requisito:** [[ESP-011]]; pendiente P-07 de la prueba del Cartucho isométrico (`okf/plan/PENDIENTES-exp-cartucho.md`).
- **Datos de prueba:** Senda nueva por defecto.
- **Pasos:** Tocar provisiones; tocarlas otra vez; tocar plazas; tocar el mapa; tocar el botón de ficha de la primera unidad.
- **Resultado esperado:** El toque abre y cierra el popup; tocar fuera lo cierra; el botón de la ficha sigue abriendo la ficha.
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-934/01-toque-abre.png`; `tests/evidence/<fecha>/EXP-ARTE/TC-934/02-ficha-desde-el-toque.png`. Copia para revisión: `okf/arte/exp-arte/ps-TC-934-01-toque-abre.png`; `okf/arte/exp-arte/ps-TC-934-02-ficha-desde-el-toque.png`.

---
id: TC-932
type: test
title: "Cabecera: al pasar el ratón por cada recurso sale su explicación dentro de la ventana"
status: vigente
tags: [test, happy-path, nivel-e2e, exp-cartucho, senda, p-07]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-cartucho-pendientes-senda.spec.ts, apps/client/src/ui/senda/Cabecera.tsx, apps/client/src/ui/senda/ExplicacionRecurso.tsx, apps/client/src/game/senda/recursos.ts, apps/client/src/ui/senda/flotante.ts]
  related: [DEC-084, DEC-060, DEC-065, DEC-069, DEC-080, DEC-086, DEC-137]
---

# TC-932 — Cabecera: al pasar el ratón por cada recurso sale su explicación dentro de la ventana

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** [[ESP-011]]; pendiente P-07 de la prueba del Cartucho isométrico (`okf/plan/PENDIENTES-exp-cartucho.md`).
- **Datos de prueba:** Senda nueva por defecto (ascensión 0, sin senda del día ni vigilia).
- **Pasos:** Pasar el ratón por reloj, luz, plazo, sin acampar, provisiones, plazas, modo, semilla y la primera unidad de la compañía; sacar el ratón.
- **Resultado esperado:** Un solo popup cada vez, con `data-recurso` del dato, el título, la cifra actual y los tres apartados (qué es, para qué sirve, cómo cambia) de `explicacionesCabecera`; entero dentro de la ventana. Los datos ya no llevan `title` nativo. Al salir, se cierra.
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-932/01-explicacion-reloj.png`; `tests/evidence/<fecha>/EXP-ARTE/TC-932/02-explicacion-provisiones.png`; `tests/evidence/<fecha>/EXP-ARTE/TC-932/03-explicacion-compania.png`. Copia para revisión: `okf/arte/exp-arte/ps-TC-932-01-explicacion-reloj.png`; `okf/arte/exp-arte/ps-TC-932-02-explicacion-provisiones.png`; `okf/arte/exp-arte/ps-TC-932-03-explicacion-compania.png`.
- **Cambio (DEC-137):** los recursos de la cabecera ya no incluyen plazo ni «sin acampar».

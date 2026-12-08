---
id: TC-927
type: test
title: "El popup de un estado se abre al tocar y al enfocar, y Escape lo cierra"
status: vigente
tags: [test, camino-alternativo, nivel-e2e, exp-cartucho, pendientes, p-09]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO]
  implemented_by: [tests/e2e/exp-cartucho-pendientes-tablero.spec.ts, apps/client/src/ui/base/Ayuda.tsx, apps/client/src/ui/combate/EstadosUnidad.tsx]
  related: [DEC-078, DEC-079]
---

# TC-927 — El popup de un estado se abre al tocar y al enfocar, y Escape lo cierra

- **Tipo:** camino alternativo (táctil y teclado)
- **Nivel:** E2E (Playwright, 1600×900, `hasTouch`)
- **Historia de usuario o requisito:** [[ESP-011]]; pendiente P-09 de [[PEND-EXP-CARTUCHO]].
- **Datos de prueba:** La batalla de TC-925.
- **Pasos:** Tocar el icono de la activa en el tablero → Escape → enfocar el icono de la ventana de la unidad → Escape.
- **Resultado esperado:** Al tocar se abre el popup con «Marchito» y la duración y no se cierra solo (el `mouseleave` emulado no cuenta); Escape lo cierra; con el foco del teclado se abre el de la ventana y Escape lo cierra.
- **Evidencia:** `tests/evidence/<fecha>/EXP-CARTUCHO/TC-927/01-marchito-tocado.png`; `tests/evidence/<fecha>/EXP-CARTUCHO/TC-927/02-marchito-teclado.png`. Copia para revisión: `okf/arte/exp-arte/pt-TC-927-01-marchito-tocado.png`; `okf/arte/exp-arte/pt-TC-927-02-marchito-teclado.png`.

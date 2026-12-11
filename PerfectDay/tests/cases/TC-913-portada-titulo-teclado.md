---
id: TC-913
type: test
title: "Teclado como en una consola: flechas, Enter y Esc"
status: vigente
tags: [test, happy-path, nivel-e2e, exp-cartucho, portada, titulo]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-cartucho-titulo.spec.ts, apps/client/src/ui/Portada.tsx, apps/client/src/ui/portadaMenu.ts]
  related: [DEC-094, DEC-091, DEC-086]
---

# TC-913 — Teclado como en una consola: flechas, Enter y Esc

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1600×900)
- **Historia de usuario o requisito:** [[ESP-011]]; pantalla de título «mesa de guerra» de [[DEC-094]].
- **Datos de prueba:** Almacenamiento vacío; servidor de test con proveedor falso.
- **Pasos:** ↑ desde NUEVA SENDA → ↓ → RETO DIARIO + Enter → Esc → EN LÍNEA + Enter → Esc → ESCARAMUZA + Enter → ↓ → Esc → NUEVA SENDA + Enter.
- **Resultado esperado:** ↑/↓ dan la vuelta y saltan CONTINUAR deshabilitada; RETO DIARIO abre la ventana del reto (estado, racha, «Jugar»); EN LÍNEA abre la ventana con la cuenta o el aviso; Esc cierra ventanas y submenús devolviendo el foco; Enter sobre NUEVA SENDA navega.
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-913/01-ventana-reto.png`; `tests/evidence/<fecha>/EXP-ARTE/TC-913/02-ventana-en-linea.png`. Copia para revisión: `okf/arte/exp-arte/t-TC-913-01-ventana-reto.png`; `okf/arte/exp-arte/t-TC-913-02-ventana-en-linea.png`.

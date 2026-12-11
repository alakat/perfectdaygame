---
id: TC-1102
type: test
title: "Compañías bloqueadas: candado, requisito a la vista y no se pueden elegir"
status: vigente
tags: [test, camino-alternativo, nivel-e2e, ola4, senda, nueva-senda, p-13, desbloqueos]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO]
  implemented_by: [tests/e2e/ola4-nueva-senda.spec.ts, apps/client/src/ui/senda/ElegirCompania.tsx]
  related: [DEC-110]
---

# TC-1102 — Compañías bloqueadas: candado, requisito a la vista y no se pueden elegir

- **Tipo:** camino alternativo
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** P-13 (lista que escala con más compañías y huecos con candado).
- **Datos de prueba:** Sin crónica: las compañías con `desbloqueo` están cerradas.
- **Pasos:** Senda nueva → revisar cada fila bloqueada → bajar la lista hasta la última → ↑ desde la primera.
- **Resultado esperado:** Cada fila bloqueada lleva `data-bloqueada=true`, candado, sprites apagados, botón deshabilitado y el nombre del requisito; la lista hace scroll sin que lo haga la página; ↑ da la vuelta solo entre las disponibles.
- **Evidencia:** `tests/evidence/<fecha>/OLA4/TC-1102/`; `okf/arte/exp-arte/o4-TC-1102-01-bloqueadas-con-candado.png`.

---
id: TC-935
type: test
title: "Cabecera: con el plazo vencido y la vigilia, sus explicaciones cuentan los refuerzos y el Agotamiento"
status: vigente
tags: [test, camino-alternativo, nivel-e2e, exp-cartucho, senda, p-07]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-cartucho-pendientes-senda.spec.ts, apps/client/src/ui/senda/Cabecera.tsx, apps/client/src/ui/senda/ExplicacionRecurso.tsx, apps/client/src/game/senda/recursos.ts]
  related: [DEC-065, DEC-086]
---

# TC-935 — Cabecera: con el plazo vencido y la vigilia, sus explicaciones cuentan los refuerzos y el Agotamiento

- **Tipo:** camino alternativo
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** [[ESP-011]]; pendiente P-07 de la prueba del Cartucho isométrico (`okf/plan/PENDIENTES-exp-cartucho.md`).
- **Datos de prueba:** Senda con el plazo vencido (un tramo después) y en vigilia (`plazoVencido`, `enVigilia`).
- **Pasos:** Pasar el ratón por el plazo y por la vigilia.
- **Resultado esperado:** El popup del plazo dice «Plazo vencido: los rivales traen N refuerzos» y la regla del recargo; el de la vigilia, el Agotamiento y que termina al acampar; los dos dentro de la ventana.
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-935/01-plazo-vencido.png`; `tests/evidence/<fecha>/EXP-ARTE/TC-935/02-vigilia.png`. Copia para revisión: `okf/arte/exp-arte/ps-TC-935-01-plazo-vencido.png`; `okf/arte/exp-arte/ps-TC-935-02-vigilia.png`.

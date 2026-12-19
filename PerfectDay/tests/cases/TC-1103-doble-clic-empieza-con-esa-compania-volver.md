---
id: TC-1103
type: test
title: "Doble clic empieza con esa compañía; Volver no empieza nada; modo clásico"
status: vigente
tags: [test, camino-alternativo, nivel-e2e, ola4, senda, nueva-senda, p-13, modo]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO]
  implemented_by: [tests/e2e/ola4-nueva-senda.spec.ts, apps/client/src/ui/senda/ElegirCompania.tsx]
  related: [DEC-110, DEC-080, DEC-137]
---

# TC-1103 — Doble clic empieza con esa compañía; Volver no empieza nada; modo clásico

- **Tipo:** camino alternativo
- **Nivel:** E2E (Playwright, 960×640)
- **Historia de usuario o requisito:** P-13; modo elegido al empezar ([[DEC-080]]).
- **Datos de prueba:** Semilla 9.
- **Pasos:** Senda nueva → Volver → Senda nueva → desactivar muerte permanente → doble clic en El Círculo.
- **Resultado esperado:** Volver regresa al inicio sin guardar nada; la frase del modo pasa a clásico; el doble clic crea la senda con El Círculo y sin muerte permanente.
- **Evidencia:** `tests/evidence/<fecha>/OLA4/TC-1103/`; `okf/arte/exp-arte/o4-TC-1103-01-sin-muerte-permanente-960.png`.
- **Cambio (DEC-137):** la clave que se comprueba vacía es `perfectday.senda.run.v3`.

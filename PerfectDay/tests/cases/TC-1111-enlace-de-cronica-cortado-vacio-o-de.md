---
id: TC-1111
type: test
title: "Enlace de crónica cortado, vacío o de otra versión: aviso amable"
status: vigente
tags: [test, camino-alternativo, nivel-e2e, ola4, senda, cronica, p-12]
relations:
  traces_to: [PEND-EXP-CARTUCHO]
  implemented_by: [tests/e2e/ola4-cronica-web.spec.ts, apps/client/src/ui/senda/CronicaWeb.tsx]
  related: [DEC-111]
---

# TC-1111 — Enlace de crónica cortado, vacío o de otra versión: aviso amable

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** P-12.
- **Datos de prueba:** Fragmento cortado por la mitad, sin fragmento y `v7.AAAA`.
- **Pasos:** Abrir `/cronica#…` con cada uno.
- **Resultado esperado:** Ventana de error con el motivo (`formato`, `vacia`, `version`) y «Juega tu senda»; sin errores de página.
- **Evidencia:** `tests/evidence/<fecha>/OLA4/TC-1111/`; `okf/arte/exp-arte/o4-TC-1111-*.png`.

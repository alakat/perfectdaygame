---
id: TC-1109
type: test
title: "Del fin de senda a la web: Compartir lleva el enlace y «Ver la crónica» la abre"
status: vigente
tags: [test, happy-path, nivel-e2e, ola4, senda, cronica, p-12, compartir]
relations:
  traces_to: [PEND-EXP-CARTUCHO]
  implemented_by: [tests/e2e/ola4-cronica-web.spec.ts, apps/client/src/ui/senda/Fases.tsx, apps/client/src/ui/senda/CronicaWeb.tsx, apps/client/src/main.tsx]
  related: [DEC-111]
---

# TC-1109 — Del fin de senda a la web: Compartir lleva el enlace y «Ver la crónica» la abre

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** P-12.
- **Datos de prueba:** Senda nueva inyectada y abandonada.
- **Pasos:** Continuar → Abandonar → revisar «Compartir» → ir al enlace.
- **Resultado esperado:** `data-enlace` con `/cronica#v1.…` (< 4 KB) y «Ver la crónica» apuntando a él; la web dice «La Guardia abandonó La Senda» y ofrece «Juega tu senda» y «Juega esta misma semilla».
- **Evidencia:** `tests/evidence/<fecha>/OLA4/TC-1109/`; `okf/arte/exp-arte/o4-TC-1109-*.png`.

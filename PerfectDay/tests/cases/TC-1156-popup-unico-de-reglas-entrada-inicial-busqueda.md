---
id: TC-1156
type: test
title: "Popup único de reglas: entrada inicial, búsqueda y cierre con Esc"
status: vigente
tags: [test, happy-path, nivel-e2e, ola4, senda, enciclopedia, a-22, popup]
relations:
  traces_to: [ANALISIS-FEEDBACK-DANO]
  implemented_by: [tests/e2e/ola4-enciclopedia.spec.ts, apps/client/src/ui/senda/EnciclopediaSenda.tsx, apps/client/src/ui/base/PruebasUi.tsx]
  related: [DEC-117, DEC-078, DEC-137]
---

# TC-1156 — Popup único de reglas: entrada inicial, búsqueda y cierre con Esc

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** A-22 (popup de explicación único, [[DEC-078]]).
- **Datos de prueba:** `?modo=pruebas-ui`, popup abierto en «vigilia».
- **Pasos:** Abrir → buscar «relevo» → Esc.
- **Resultado esperado:** Abre con «Vigilia» destacada y a la vista; la búsqueda deja «Asaltos y relevo» y quita «Vigilia»; Esc lo cierra.
- **Evidencia:** `tests/evidence/<fecha>/OLA4/TC-1156/`; `okf/arte/exp-arte/o4-TC-1156-*.png`.
- **Cambio (DEC-137):** el popup de pruebas se abre en «descansos» (antes, en «vigilia»).

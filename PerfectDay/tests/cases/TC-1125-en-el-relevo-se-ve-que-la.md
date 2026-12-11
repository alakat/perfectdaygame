---
id: TC-1125
type: test
title: "En el relevo se ve que la parada sigue y qué se arrastra"
status: vigente
tags: [test, happy-path, nivel-e2e, ola4, senda, asaltos, a-19]
relations:
  traces_to: [ANALISIS-FEEDBACK-DANO]
  implemented_by: [tests/e2e/ola4-senda-avisos.spec.ts, apps/client/src/ui/senda/AvisoRelevo.tsx, apps/client/src/ui/senda/Batalla.tsx]
  related: [DEC-113]
---

# TC-1125 — En el relevo se ve que la parada sigue y qué se arrastra

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** A-19.
- **Datos de prueba:** `enRelevo()`: primer asalto ganado con una caída.
- **Pasos:** Continuar → despliegue del asalto 2.
- **Resultado esperado:** Panel «Asalto 2 de 2: la parada sigue» con PV, caídas (con nombre), participantes y cuándo se cobra el premio.
- **Evidencia:** `tests/evidence/<fecha>/OLA4/TC-1125/`; `okf/arte/exp-arte/o4-TC-1125-01-relevo.png`.

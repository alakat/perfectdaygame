---
id: TC-1127
type: test
title: "Las reglas de La Senda se abren desde el mapa"
status: vigente
tags: [test, happy-path, nivel-e2e, ola4, senda, enciclopedia, a-22]
relations:
  traces_to: [ANALISIS-FEEDBACK-DANO]
  implemented_by: [tests/e2e/ola4-senda-avisos.spec.ts, apps/client/src/ui/senda/Mapa.tsx, apps/client/src/ui/senda/EnciclopediaSenda.tsx]
  related: [DEC-117, DEC-078, DEC-137]
---

# TC-1127 — Las reglas de La Senda se abren desde el mapa

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 960×640)
- **Historia de usuario o requisito:** A-22 (abrir la enciclopedia desde la senda).
- **Datos de prueba:** Senda nueva inyectada.
- **Pasos:** Continuar → «Reglas» en la botonera del mapa → buscar «vigilia» → Esc.
- **Resultado esperado:** Se abre el popup «Reglas de La Senda»; la entrada de la vigilia cita sus tramos de la configuración; Esc lo cierra y se vuelve al mapa.
- **Evidencia:** `tests/evidence/<fecha>/OLA4/TC-1127/`; `okf/arte/exp-arte/o4-TC-1127-01-reglas-desde-el-mapa-960.png`.
- **Cambio (DEC-137):** la búsqueda de prueba es «campamento» y la entrada, la de descansos (ya no hay entrada de vigilia).

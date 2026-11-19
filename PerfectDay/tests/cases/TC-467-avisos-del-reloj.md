---
id: TC-467
type: test
title: "Avisos del reloj: sin provisiones, plazo vencido y vigilia"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda]
relations:
  traces_to: [HU-045, ESP-009]
  implemented_by: [tests/e2e/ola3-senda-mapa.spec.ts]
  related: [DEC-054]
---

# TC-467 — Avisos del reloj: sin provisiones, plazo vencido y vigilia

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-045]]
- **Datos de prueba:** tres guardados: compañía herida con 0 provisiones; reloj una hora pasado deadline(); última acampada más de vigilia.horas por detrás. Los guardados se construyen en `tests/e2e/senda-fixtures.ts` con createRun, applyAction y serializeRun.
- **Pasos:** abrir «Descansar» sin provisiones y hacer un alto; continuar con el plazo vencido y marchar; continuar en vigilia.
- **Resultado esperado:** sin provisiones cada descanso dice «sin provisiones: no cura», se puede elegir y no cura ni cobra; con el plazo vencido la cabecera lo dice con el recargo del plazo y la pantalla previa avisa del recargo con su porcentaje; en vigilia la cabecera la muestra y cada unidad lleva la aflicción de la vigilia.
- **Evidencia:** `tests/evidence/<fecha>/TC-467/`: `01-descansos-sin-provisiones.png`, `02-alto-sin-curar.png`, `03-plazo-vencido-en-la-cabecera.png`, `04-aviso-de-recargo-antes-de-la-batalla.png`, `05-vigilia-con-agotamiento.png`.

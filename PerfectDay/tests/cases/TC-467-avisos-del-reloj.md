---
id: TC-467
type: test
title: "Avisos del reloj: descanso sin provisiones"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-045, ESP-009, ESP-012]
  implemented_by: [tests/e2e/ola3-senda-mapa.spec.ts]
  related: [DEC-054, DEC-137]
---

# TC-467 — Avisos del reloj: descanso sin provisiones

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-045]]
- **Datos de prueba:** tres guardados: compañía herida con 0 provisiones; reloj un tramo pasado deadline(); última acampada más de `vigilia.tramos` por detrás. Los guardados se construyen en `tests/e2e/senda-fixtures.ts` con createRun, applyAction y serializeRun.
- **Pasos:** abrir «Descansar» sin provisiones y hacer un alto; continuar con el plazo vencido y marchar; continuar en vigilia.
- **Resultado esperado:** sin provisiones cada descanso dice «sin provisiones: no cura», se puede elegir y no cura ni cobra; con el plazo vencido la cabecera dice «Plazo vencido: los rivales traen N refuerzos» con N de deadlineReinforcements y la pantalla previa avisa de los refuerzos del rival (`refuerzosPlazo`, en unidades); en vigilia la cabecera la muestra y cada unidad lleva la aflicción de la vigilia.
- **Evidencia:** `tests/evidence/<fecha>/TC-467/`: `01-descansos-sin-provisiones.png`, `02-alto-sin-curar.png`, `03-plazo-vencido-en-la-cabecera.png`, `04-aviso-de-recargo-antes-de-la-batalla.png`, `05-vigilia-con-agotamiento.png`.
- **Cambio (DEC-137):** se retiraron los avisos de plazo vencido (cabecera y pantalla previa) y de vigilia con Agotamiento.

---
id: TC-510
type: test
title: "Varios días: en tres franjas del día 2 la cabecera da el día y la franja del núcleo"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-045, ESP-009, ESP-012]
  implemented_by: [tests/e2e/ola3-senda-paradas.spec.ts]
  related: [DEC-054, DEC-137]
---

# TC-510 — Varios días: en tres franjas del día 2 la cabecera da el día y la franja del núcleo

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-045]]
- **Datos de prueba:** tres guardados en el mapa el día 2, en el segundo tramo de las franjas alba, día y noche (`relojDe`, con `reloj.tramosPorFranja`). Los guardados se construyen en `tests/e2e/senda-fixtures.ts` con createRun, applyAction y serializeRun; lo esperado se lee del núcleo y de la configuración, sin números de balance.
- **Pasos:** continuar con cada guardado.
- **Resultado esperado:** la cabecera da el día 2, la franja y el tramo de clockParts, la franja de slotAt marcada como actual en el reloj de tramos (con el tramo 2 actual) y los tramos hasta el plazo de deadline(); el fondo del mapa sigue la franja. La parte del arco de 24 horas (sol o luna) de v1 queda sin objeto en v2.
- **Evidencia:** `tests/evidence/<fecha>/TC-510/`: `01-dia-2-alba.png`, `02-dia-2-dia.png`, `03-dia-2-noche.png`.
- **Cambio (DEC-137):** la cabecera ya no enseña el plazo: se comprueba que no está.

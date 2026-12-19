---
id: TC-621
type: test
title: "Una senda se guarda con la clave v3 y se continúa tras recargar"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-046, ESP-012]
  implemented_by: [tests/e2e/v2-senda-guardado.spec.ts]
  related: [DEC-080, DEC-137]
---

# TC-621 — Una senda se guarda con la clave v3 y se continúa tras recargar

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-046]]
- **Datos de prueba:** guardado inyectado con `nueva()` (semilla 20261119, «guardia», muerte permanente) y la crónica completa.
- **Pasos:** abrir La Senda; comprobar la tarjeta «Continuar» con el sello del modo; continuar; marchar a la parada elegible; recargar y continuar.
- **Resultado esperado:** la tarjeta enseña el sello «Muerte permanente» y no sale el aviso de senda descartada; el guardado es `version: 2` en `perfectday.senda.run.v2`, el reloj avanza al marchar y tras recargar se continúa con el mismo reloj y la misma fase; la clave v1 no existe.
- **Evidencia:** `tests/evidence/<fecha>/TC-621/`: `NN-inicio-con-senda-guardada.png`, `NN-tras-marchar.png`, `NN-continuada-tras-recargar.png`.
- **Cambio (DEC-137):** la senda se guarda en `perfectday.senda.run.v3` con `version` 3.

---
id: TC-623
type: test
title: "El reloj enseña las cuatro franjas y los tramos de la franja actual en cada franja"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-065, ESP-012]
  implemented_by: [tests/e2e/v2-senda-cabecera.spec.ts]
  related: [DEC-065]
---

# TC-623 — El reloj enseña las cuatro franjas y los tramos de la franja actual en cada franja

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-065]]
- **Datos de prueba:** guardados `enTramo(franja, 3, 2)` para alba, día, ocaso y noche (tramo 3 del día 2; el número de tramos por franja se lee de la configuración).
- **Pasos:** inyectar cada guardado y continuar; leer `reloj-tramos`, sus franjas y sus tramos.
- **Resultado esperado:** la franja actual lleva `data-estado=actual` (clase `senda-reloj-franja--actual`), las anteriores `pasada` y las siguientes `futura`; hay exactamente `tramosPorFranja` tramos; los anteriores son `gastado`, el 3 `actual` y los siguientes `queda`, por clase y por `aria-label`; la cabecera dice «Día 2 · Franja · tramo 3».
- **Evidencia:** `tests/evidence/<fecha>/TC-623/`: `NN-reloj-alba.png`, `NN-reloj-dia.png`, `NN-reloj-ocaso.png`, `NN-reloj-noche.png`.

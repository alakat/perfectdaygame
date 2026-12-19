---
id: TC-1423
type: test
title: "La cabecera de la senda no enseña plazo ni vela"
status: vigente
tags: [test, happy-path, nivel-e2e, senda, plan-015a]
relations:
  traces_to: [DEC-137, ESP-015]
  implemented_by: [tests/e2e/v2-senda-cabecera.spec.ts, apps/client/src/ui/senda/Cabecera.tsx]
  depends_on: [DS-OLA7]
---

# TC-1423 — La cabecera de la senda no enseña plazo ni vela

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Requisito:** [[DEC-137]] y [[ESP-015]] §3 (La Senda sin plazo ni vigilia).
- **Datos de prueba:** senda nueva con la semilla 1 y la compañía «guardia», empezada desde la interfaz (`?modo=senda&semilla=1&anim=0&ia=0`). Dataset: [[DS-OLA7]] (`tests/data/ola7-calibracion.md`, senda.json real).
- **Pasos:** «Nueva senda»; elegir «guardia» y «Empezar»; leer la cabecera.
- **Resultado esperado:** la cabecera se ve con el dial de franja (`reloj-tramos`, franja «alba») y el día 1 (`senda-reloj`, `data-dia=1`); no existen `[data-testid=senda-plazo]`, `senda-despierto`, `senda-vigilia` ni `senda-vigilia-cerca`; la cabecera no contiene «plazo», «vigilia» ni «sin acampar».
- **Evidencia:** `tests/evidence/<fecha>/TC-1423/` (`NN-cabecera-sin-plazo-ni-vela.png`).

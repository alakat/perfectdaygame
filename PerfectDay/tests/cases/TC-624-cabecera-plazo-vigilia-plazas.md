---
id: TC-624
type: test
title: "Plazas, sello del modo y reliquias llevadas con su detalle"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-065, HU-066, ESP-012]
  implemented_by: [tests/e2e/v2-senda-cabecera.spec.ts]
  related: [DEC-065, DEC-069, DEC-080, DEC-137]
---

# TC-624 — Plazas, sello del modo y reliquias llevadas con su detalle

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-065]], [[HU-066]]
- **Datos de prueba:** `nueva()` con una reliquia de la configuración en `run.reliquias`.
- **Pasos:** continuar; leer la cabecera; abrir y cerrar la leyenda.
- **Resultado esperado:** «Plazas: 3/6» según la configuración; sello «Muerte permanente»; la reliquia con su nombre y su descripción; la leyenda se abre con su botón y se cierra con Escape.
- **Evidencia:** `tests/evidence/<fecha>/TC-624/`: `NN-cabecera-completa.png`, `NN-leyenda-desde-la-cabecera.png`, `NN-leyenda-cerrada.png`.
- **Cambio (DEC-137):** se retiraron el plazo y la vela de la vigilia; los datos son `nueva()` con una reliquia.

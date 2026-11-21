---
id: TC-782
type: test
title: "Los latidos de las paradas elegibles se apagan con movimiento reducido y con anim=0"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [REQ-099, ESP-012]
  implemented_by: [tests/e2e/v2-senda-accesibilidad.spec.ts]
  related: [DEC-078, DEC-079]
---

# TC-782 — Los latidos de las paradas elegibles se apagan con movimiento reducido y con anim=0

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Requisito:** [[REQ-099]]
- **Datos de prueba:** `nueva()` en el mapa.
- **Pasos:** Abrir el mapa con animaciones y sin preferencia de movimiento; emular `prefers-reduced-motion: reduce`; volver a abrirlo con `anim=0`.
- **Resultado esperado:** El anillo de una parada elegible late (`animation-name: senda-latido`) solo sin preferencia y con animaciones; con movimiento reducido y con `anim=0`, `animation-name` es `none`.
- **Evidencia:** `tests/evidence/<fecha>/TC-782/`: `NN-con-latido.png`, `NN-movimiento-reducido.png`, `NN-anim-0.png`.

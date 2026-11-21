---
id: TC-717
type: test
title: "Sin ninguna descubierta el detalle explica cómo se consiguen; un id desconocido se ve con su id"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-066, ESP-012]
  implemented_by: [tests/e2e/v2-senda-reliquias.spec.ts]
  related: [DEC-061, DEC-079]
---

# TC-717 — Sin ninguna descubierta el detalle explica cómo se consiguen; un id desconocido se ve con su id

- **Tipo:** camino alternativo (error)
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-066]]
- **Datos de prueba:** `nueva()` con la crónica sin reliquias vistas; después, un guardado con `reliquias: ["reliquia_que_no_existe"]`.
- **Pasos:** abrir el inventario; cerrarlo con Escape; sustituir el guardado y volver a abrirlo.
- **Resultado esperado:** todas las fichas están sin descubrir y el detalle dice «Aún no has descubierto ninguna…» con cómo se consiguen; la reliquia desconocida aparece con el glifo genérico, estado «desconocida» y su id en el detalle.
- **Evidencia:** `tests/evidence/<fecha>/TC-717/`: `NN-ninguna-descubierta.png`, `NN-id-desconocido.png`.

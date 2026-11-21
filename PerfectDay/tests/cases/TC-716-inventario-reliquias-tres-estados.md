---
id: TC-716
type: test
title: "Tres estantes con las tres clases y los tres estados: llevada, descubierta y sin descubrir"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-066, ESP-012]
  implemented_by: [tests/e2e/v2-senda-reliquias.spec.ts]
  related: [DEC-061, DEC-079, DEC-080]
---

# TC-716 — Tres estantes con las tres clases y los tres estados: llevada, descubierta y sin descubrir

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-066]]
- **Datos de prueba:** `nueva()` (muerte permanente) llevando la primera reliquia de `senda.json` válida en el modo; crónica `cronicaConVistas([segunda])`; la tercera, sin ver.
- **Pasos:** abrir «Inventario de reliquias» desde la cabecera; seleccionar la llevada, la descubierta y la sin descubrir.
- **Resultado esperado:** un estante por clase con todas las de esa clase válidas en el modo (ninguna `soloModo: clasico`); la primera, «llevada»; la segunda, «descubierta»; la tercera, «oculta» con la etiqueta «Reliquia sin descubrir»; el detalle de la llevada enseña nombre, efecto, a quién afecta ahora y cómo llega; el de la descubierta, nombre y un efecto por línea; el de la oculta no enseña ni nombre ni descripción.
- **Evidencia:** `tests/evidence/<fecha>/TC-716/`: `NN-inventario-abierto.png`, `NN-detalle-de-la-llevada.png`, `NN-detalle-de-la-descubierta.png`, `NN-detalle-sin-descubrir.png`.

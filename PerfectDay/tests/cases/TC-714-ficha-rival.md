---
id: TC-714
type: test
title: "Ficha de una unidad rival: atributos de su arquetipo y acciones, sin Experiencia ni historial"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-062, ESP-012]
  implemented_by: [tests/e2e/v2-senda-ficha.spec.ts]
  related: [DEC-079]
---

# TC-714 — Ficha de una unidad rival: atributos de su arquetipo y acciones, sin Experiencia ni historial

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-062]]
- **Datos de prueba:** `conRivalQue(...)` con al menos una unidad en el primer asalto; arquetipo de `rivalCatalog`.
- **Pasos:** seleccionar la parada de combate en el mapa; pulsar el primer retrato rival; cerrar con Escape.
- **Resultado esperado:** la ficha es de bando rival, con el arquetipo y el rango de `Llegada.rival`; los atributos son los base del arquetipo con la nota de que los puntos de rango se reparten al empezar; una tarjeta por acción; sin Experiencia, historial ni flechas.
- **Evidencia:** `tests/evidence/<fecha>/TC-714/`: `NN-ficha-rival.png`, `NN-ficha-rival-cerrada.png`.

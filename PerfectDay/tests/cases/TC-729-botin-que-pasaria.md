---
id: TC-729
type: test
title: "«Qué pasaría» enseña el efecto exacto de cada carta sobre la compañía sin aplicarlo"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-068, ESP-012]
  implemented_by: [tests/e2e/v2-senda-botin.spec.ts]
  related: [DEC-079]
---

# TC-729 — «Qué pasaría» enseña el efecto exacto de cada carta sobre la compañía sin aplicarlo

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-068]]
- **Datos de prueba:** `enBotin()` con la opción de Experiencia a una unidad elegida en primer lugar y toda la compañía como participante; el efecto esperado de cada carta se calcula en el test con `applyAction`.
- **Pasos:** pasar por cada carta disponible; elegir la carta de Experiencia y una segunda unidad; leer el guardado.
- **Resultado esperado:** «qué pasaría» da provisiones antes → después, PV y Experiencia antes → después de cada unidad que cambia y las reliquias ganadas, iguales a los de `applyAction`; con la unidad elegida, habla de esa unidad; el guardado no cambia (nada se aplica).
- **Evidencia:** `tests/evidence/<fecha>/TC-729/`: `NN-botin-sin-elegir.png`, `NN-que-pasaria-<opcion>.png`, `NN-que-pasaria-con-unidad-elegida.png`.

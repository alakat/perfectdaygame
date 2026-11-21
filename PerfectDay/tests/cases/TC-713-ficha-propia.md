---
id: TC-713
type: test
title: "Ficha propia: desglose de atributos, acciones contra el rival tipo y flechas"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-062, ESP-012]
  implemented_by: [tests/e2e/v2-senda-ficha.spec.ts]
  related: [DEC-079]
---

# TC-713 — Ficha propia: desglose de atributos, acciones contra el rival tipo y flechas

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-062]]
- **Datos de prueba:** `nueva()` con la primera reliquia de atributo de `senda.json` cuyo filtro es «todas» y la primera unidad a rango 4; `unitAttrs`, `attrBreakdown`, `typicalRival` y `expectedStrike` calculados en el test.
- **Pasos:** abrir la ficha desde la tira; leer las tres columnas; pasar a la siguiente; cerrar.
- **Resultado esperado:** cada atributo enseña la base de `attrBreakdown`, una ficha por ajuste (la de la reliquia, con su nombre) y el efectivo de `unitAttrs`; la ficha dice «contra un Soldado de rango 1» con el id de `typicalRival` aunque la unidad sea de rango 4; el daño de su primera arma es el de `expectedStrike` contra el rival tipo, con su mini rejilla de alcance y «ser acertada»; cuatro franjas con la de ahora marcada; huecos libres con su texto; «Siguiente» pasa a la segunda unidad; «Cerrar» cierra.
- **Evidencia:** `tests/evidence/<fecha>/TC-713/`: `NN-ficha-propia.png`, `NN-ficha-siguiente.png`, `NN-ficha-cerrada.png`.

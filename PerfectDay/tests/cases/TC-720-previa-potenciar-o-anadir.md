---
id: TC-720
type: test
title: "«¿Potenciar o añadir?» compara la siguiente plaza con lo que se compraría con las mismas provisiones"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-051, HU-067, ESP-012]
  implemented_by: [tests/e2e/v2-senda-previa.spec.ts]
  related: [DEC-069, DEC-079]
---

# TC-720 — «¿Potenciar o añadir?» compara la siguiente plaza con lo que se compraría con las mismas provisiones

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-051]], [[HU-067]]
- **Datos de prueba:** `marchar(nueva())`; precios de `slotOffer()` y de la configuración efectiva (`mercado.curar`, `mercado.reliquias`, `descansos.campamento.entrenar.coste`) leídos en el test.
- **Pasos:** leer el bloque «¿Potenciar o añadir?»; pulsar el estandarte con candado.
- **Resultado esperado:** provisiones y precio de la siguiente plaza; curar, entrenar y reliquia con sus precios de la configuración; el cuadro del candado dice cuánto quedaría y no tiene botón de compra.
- **Evidencia:** `tests/evidence/<fecha>/TC-720/`: `NN-potenciar-o-anadir.png`, `NN-cuadro-del-candado.png`.

---
id: TC-627
type: test
title: "Con el selector desactivado se crea una senda en modo clásico"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-053, ESP-012]
  implemented_by: [tests/e2e/v2-senda-modo.spec.ts]
  related: [DEC-080]
---

# TC-627 — Con el selector desactivado se crea una senda en modo clásico

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-053]]
- **Datos de prueba:** semilla 102 y crónica completa.
- **Pasos:** desactivar el selector; empezar con «guardia»; abandonar; volver al inicio.
- **Resultado esperado:** la frase cambia a «Las unidades caen y vuelven heridas; pueden quedar con cicatrices»; el guardado tiene `muertePermanente: false`; el sello dice «Sin muerte permanente» en la cabecera, el fin y la crónica, y el texto de compartir dice «sin muerte permanente».
- **Evidencia:** `tests/evidence/<fecha>/TC-627/`: `NN-selector-desactivado.png`, `NN-cabecera-modo-clasico.png`, `NN-cronica-modo-clasico.png`.

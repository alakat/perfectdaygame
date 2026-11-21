---
id: TC-636
type: test
title: "En modo clásico, la unidad caída vuelve con sus PV y sigue en la compañía"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-068, ESP-012]
  implemented_by: [tests/e2e/v2-senda-tras.spec.ts]
  related: [DEC-080]
---

# TC-636 — En modo clásico, la unidad caída vuelve con sus PV y sigue en la compañía

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-068]]
- **Datos de prueba:** la misma búsqueda que TC-635 sobre sendas en modo clásico (`enModo(true)`).
- **Pasos:** continuar; «Continuar»; leer «Tras la batalla».
- **Resultado esperado:** no hay muertas; la caída sale con «cayó y vuelve con N PV» y la compañía conserva sus unidades; el sello dice «Sin muerte permanente».
- **Evidencia:** `tests/evidence/<fecha>/TC-636/`: `NN-batalla-terminada.png`, `NN-tras-con-caida.png`.

---
id: TC-738
type: test
title: "Cada compañía enseña los retratos de sus unidades con su afinidad de luz"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-053, HU-041, ESP-012]
  implemented_by: [tests/e2e/v2-senda-inicio-fin.spec.ts]
  related: [DEC-080]
---

# TC-738 — Cada compañía enseña los retratos de sus unidades con su afinidad de luz

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-053]], [[HU-041]]
- **Datos de prueba:** crónica con todos los desbloqueos (`cronicaCompleta()`), semilla 101; la afinidad esperada sale de `unitAffinity`.
- **Pasos:** abrir La Senda, pulsar «Nueva senda» y leer cada compañía; elegir la primera.
- **Resultado esperado:** cada compañía tiene un retrato por unidad de su definición (`units`), con el id de la unidad y la afinidad de `unitAffinity`, y su botón activo; elegirla lleva al mapa.
- **Evidencia:** `tests/evidence/<fecha>/TC-738/`: `NN-companias-con-retratos.png`, `NN-senda-empezada.png`.

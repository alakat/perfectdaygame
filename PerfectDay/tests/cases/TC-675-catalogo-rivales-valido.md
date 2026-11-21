---
id: TC-675
type: test
title: "Catálogo de rivales válido"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-052, REQ-078, ESP-012]
  implemented_by: [packages/senda/test/v2-rivales-catalogo.test.ts]
  related: [DEC-067]
---

# TC-675 — Catálogo de rivales válido

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-052]] y [[REQ-078]]
- **Datos de prueba:** senda.json real (rivales.catalogo y luz.porUnidad) y el catálogo base.
- **Pasos:** rivalCatalog y validateRunCatalog; createRun; checkUnitBalance y minUnitCost de cada arquetipo; clase, sprite y afinidad de cada entrada; un portaestandarte por apoyo.
- **Resultado esperado:** el catálogo derivado valida y createRun lo acepta; cada arquetipo cumple los límites de balance (6 por atributo, 20 en total) y su baseCost es el mínimo de point-buy; clase según la regla cerrada 18, sprite de variante 2 de su clase y afinidad declarada; los portaestandartes solo cambian el apoyo.
- **Evidencia:** `tests/evidence/<fecha>/TC-675/` (validacion.json, arquetipos.json)

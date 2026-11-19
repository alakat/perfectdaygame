---
id: TC-540
type: test
title: "Catálogo derivado: prueba de concepto"
status: vigente
tags: [test, happy-path, nivel-integracion, ola-3, senda]
relations:
  traces_to: [HU-044, ESP-009]
  implemented_by: [packages/senda/test/catalog.test.ts]
  related: [DEC-057]
---

# TC-540 — Catálogo derivado: prueba de concepto

- **Tipo:** camino feliz
- **Nivel:** integración (vitest)
- **Historia de usuario:** [[HU-044]]
- **Datos de prueba:** catálogo y senda.json reales; La Guardia, semillas 1 a 20, en la primera batalla; u1 con el arma de mayor alcance sin preparación que no lleva de serie (el arco); un derivado roto con un arma inexistente.
- **Pasos:** construir el catálogo derivado con `runCatalog`; validarlo con `validateRunCatalog` (documento de autoría equivalente cargado con `loadCatalog` y comparado por `stableHash`); preparar la batalla con `battleSetup` y jugarla con `playBattle` en las 20 semillas.
- **Resultado esperado:** la variante `unit.senda_u1` tiene las acciones de su unidad más el arma nueva; el derivado valida y el roto no, y `battleSetup` se niega a preparar una batalla con él; el catálogo base y `RunUnit.unitId` no cambian; `BattleSetup` usa la variante y el derivado; la unidad usa el arma nueva al menos una vez en las 20 batallas.
- **Evidencia:** `tests/evidence/<fecha>/TC-540/variante.json` y `usos-del-arma.json`.

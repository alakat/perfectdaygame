---
id: TC-322
type: test
title: "Crear, duplicar y armas propias en los borradores del editor"
status: vigente
tags: [test, happy-path, error-path, nivel-unitario, hito-H4, f4]
relations:
  traces_to: [HU-016, REQ-022, ESP-006]
  depends_on: [DS-006]
  implemented_by: [apps/client/test/f4-editor.test.ts]
  related: [DEC-039, DEC-040]
---

# TC-322 — Crear, duplicar y armas propias en los borradores del editor

- **Tipo:** camino feliz + error
- **Nivel:** unitario (Vitest)
- **Historia de usuario:** [[HU-016]]
- **Hito:** H4 — Creación de unidades (F4, carril C)
- **Datos de prueba:** Catálogo embebido, servidor falso + [[DS-006]].
- **Pasos:** `newBundle`, `bundleFromUnit` (original y propia), `playerOwnedIds`/`baseItems`, `newWeaponDraft` con nombre repetido y `editorCost` con paquete válido e inválido.
- **Resultado esperado:** Los paquetes nuevos y duplicados son válidos; las armas de otros jugadores no se ofrecen; las de la unidad propia vuelven como borradores `draft.*`; ids locales únicos; el coste mínimo sale de `validateUnitBundle`/`costBreakdown` (sin duplicar la fórmula) y el inválido no tiene coste.
- **Evidencia:** `tests/evidence/<fecha>/TC-322/` (JSON/TXT generados por el test, cuando aplica).

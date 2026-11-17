---
id: TC-133
type: test
title: "Publicar y editar una unidad crea versiones inmutables con autor"
status: vigente
tags: [test, hu, happy-path, nivel-integracion, hito-H4]
relations:
  traces_to: [HU-017, REQ-023]
  depends_on: [DS-006, DS-007]
---

# TC-133 — Publicar y editar una unidad crea versiones inmutables con autor

- **Tipo:** camino feliz
- **Nivel:** integración (Vitest: apps/server/test/units.test.ts, servidor real en memoria con proveedor OAuth falso)
- **Historia de usuario:** [[HU-017]] — Publicar una unidad validada en el catálogo compartido
- **Requisitos:** [[REQ-023]]
- **Hito:** H4 — Creación de unidades (se implementa en la fase F4)
- **Datos de prueba:** Usuaria `ana133` del proveedor falso; paquete válido DS-006 (`unit-bundle-valido.json`); versión 2 con fuerza de ballesta 4 y coste base 40.
- **Pasos:** POST /units; PUT /units/:unitId con la versión 2; GET /units/:unitId/versions y GET /units/mine; intentar UPDATE de la fila de la versión 1 en SQLite.
- **Resultado esperado:** 201 versión 1 con id `unit.p<autor>_ballestero_ana` y arma `weapon.p<autor>_ballestero_ana_ballesta`; 201 versión 2 con el mismo id; el catálogo vigente trae el arma de la versión 2; versiones 1 y 2 con autor `ana133`; la fila de la versión 1 no cambia y el UPDATE falla (versiones inmutables, DEC-037).
- **Evidencia:** `tests/evidence/<fecha>/TC-133/` (`http.log` con peticiones y respuestas, `versiones.json`).
- **Estado:** implementado en F4 (carril S, 2026-11-17); la parte E2E del editor la cubre el carril C.

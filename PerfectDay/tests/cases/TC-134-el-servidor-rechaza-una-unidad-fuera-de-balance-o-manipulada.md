---
id: TC-134
type: test
title: "El servidor rechaza una unidad fuera de balance o manipulada"
status: vigente
tags: [test, hu, error-path, nivel-integracion, hito-H4]
relations:
  traces_to: [HU-017, REQ-023]
  depends_on: [DS-006, DS-007]
---

# TC-134 — El servidor rechaza una unidad fuera de balance o manipulada

- **Tipo:** camino de error
- **Nivel:** integración (Vitest: apps/server/test/units.test.ts)
- **Historia de usuario:** [[HU-017]] — Publicar una unidad validada en el catálogo compartido
- **Requisitos:** [[REQ-023]]
- **Hito:** H4 — Creación de unidades (se implementa en la fase F4)
- **Datos de prueba:** Paquetes manipulados enviados directamente a la API: coste base 10 < mínimo (`unit-bundle-coste-insuficiente.json`), ATQ 8 y suma 24 (`unit-bundle-fuera-de-balance.json`), ATQ 15 y fuerza 12 (`unit-bundle-invalido.json`).
- **Pasos:** POST /units con cada paquete y contar las unidades de la autora.
- **Resultado esperado:** 422 UNIDAD_INVALIDA con errores por campo (`unit.baseCost` COSTE_INSUFICIENTE, `unit.baseAttrs.ATQ` LIMITE_BALANCE, `unit.baseAttrs.ATQ` ESQUEMA); no se guarda nada. La unidad manipulada en la base de datos la cubre TC-310.
- **Evidencia:** `tests/evidence/<fecha>/TC-134/` (`http.log`, `rechazos.json`).
- **Estado:** implementado en F4 (carril S, 2026-11-17).

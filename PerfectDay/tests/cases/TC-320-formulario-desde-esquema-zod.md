---
id: TC-320
type: test
title: "El formulario del editor se genera desde el esquema Zod con mensajes por campo"
status: vigente
tags: [test, happy-path, error-path, nivel-unitario, hito-H4, f4]
relations:
  traces_to: [HU-016, REQ-022, ESP-006]
  depends_on: [DS-006]
  implemented_by: [apps/client/test/f4-editor.test.ts]
  related: [DEC-039, DEC-040]
---

# TC-320 — El formulario del editor se genera desde el esquema Zod con mensajes por campo

- **Tipo:** camino feliz + error
- **Nivel:** unitario (Vitest, apps/client/test/f4-editor.test.ts)
- **Historia de usuario:** [[HU-016]]
- **Hito:** H4 — Creación de unidades (F4, carril C)
- **Datos de prueba:** [[DS-006]] (paquete válido e inválido).
- **Pasos:** `describeSchema` sobre `UnitDraftSchema`, `WeaponDraftSchema` y `SpellDraftSchema`; `clientFieldErrors` sobre los dos paquetes y sobre uno con nombre vacío.
- **Resultado esperado:** Tipos, rangos (ATQ entero 0–10, coste base 1–1000), longitudes (nombre 1–40, descripción 500), listas (acciones 1–4), enumerados, opcionales/nulables y uniones discriminadas (efecto de hechizo) salen del esquema; los errores llegan por ruta (`unit.baseAttrs.ATQ`, `weapons[0].strength`, `unit.name`) en español; el válido no da errores.
- **Evidencia:** `tests/evidence/<fecha>/TC-320/` (JSON/TXT generados por el test, cuando aplica).

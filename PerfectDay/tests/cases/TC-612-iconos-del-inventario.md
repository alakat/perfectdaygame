---
id: TC-612
type: test
title: "Iconos del inventario de ESP-011 §4"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-063, REQ-090, ESP-012]
  implemented_by: [apps/client/test/arte.test.ts]
  related: [DEC-075, DEC-076, DEC-137]
---

# TC-612 — Iconos del inventario de ESP-011 §4

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest), con captura de la leyenda en el E2E de TC-617
- **Historia de usuario o requisito:** [[HU-063]], [[REQ-090]] (carril A, ESP-012 §7.1, tarea A1-03)
- **Datos de prueba:** lista escrita en el test con los 59 ids de ESP-011 §4 y los seis controles `ui.accion.*`.
- **Pasos:** buscar cada id en la biblioteca; comparar con las entradas `ui` existentes; comparar sus recetas.
- **Resultado esperado:** cada id existe con `kind: "ui"`, `classKey: ""`, `variant: 0` y al menos una primitiva; no hay ids repetidos ni entradas `ui` fuera de la lista (salvo los glifos `ui.reliquia.*` de reliquias, pactos y maldiciones, que comprueba [[TC-819]] contra `senda.json`); ningún icono repite la receta de otro.
- **Evidencia:** `tests/evidence/<fecha>/TC-612/`: `iconos.html` (hoja con todos los iconos), `ids.json`, y `01-leyenda.png` y `02-leyenda-sprites.png` (capturas de la leyenda tomadas por el E2E de TC-617).
- **Cambio (DEC-137):** «ui.tiempo.plazo» y «ui.tiempo.vigilia» salen de la biblioteca de interfaz (sus PNG siguen en el atlas): 57 iconos de ESP-011 §4.

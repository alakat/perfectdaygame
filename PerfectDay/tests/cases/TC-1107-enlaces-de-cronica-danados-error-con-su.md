---
id: TC-1107
type: test
title: "Enlaces de crónica dañados: error con su causa, nunca una excepción"
status: vigente
tags: [test, camino-alternativo, nivel-unitario, ola4, senda, cronica, p-12]
relations:
  traces_to: [PEND-EXP-CARTUCHO]
  implemented_by: [apps/client/test/ola4-cronica-web.test.ts, apps/client/src/game/senda/cronicaWeb.ts]
  related: [DEC-111]
---

# TC-1107 — Enlaces de crónica dañados: error con su causa, nunca una excepción

- **Tipo:** camino de error
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** P-12.
- **Datos de prueba:** Vacío, sin versión, versión 9, base64 roto, datos que no descomprimen, enlace cortado por la mitad y JSON válido que no es una crónica.
- **Pasos:** `decodificarCronica` con cada uno.
- **Resultado esperado:** `vacia`, `formato` o `version` según el caso; ninguno lanza.
- **Evidencia:** Salida de Vitest en `tests/results/unit.json`.

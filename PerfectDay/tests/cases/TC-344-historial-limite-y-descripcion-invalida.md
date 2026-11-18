---
id: TC-344
type: test
title: "El historial acota el límite y una descripción de arma no válida se rechaza sin publicar"
status: vigente
tags: [test, error-path, nivel-integracion, hito-H4, f4, lobby]
relations:
  traces_to: [HU-017, REQ-024, ESP-006]
  depends_on: [DS-006]
  implemented_by: [apps/server/test/units.test.ts]
  related: [DEC-041, DEC-038]
---

# TC-344 — Historial: límites y descripción de arma inválida

- **Tipo:** camino de error
- **Nivel:** integración (servidor real en memoria + HTTP)
- **Historia de usuario:** [[HU-017]]
- **Datos de prueba:** [[DS-006]] con la descripción del arma de 501 caracteres; `limit=9999` y `limit=abc`.
- **Pasos:** Pedir el historial con límites fuera de rango; Leo publica la unidad con la descripción del arma demasiado larga.
- **Resultado esperado:** `limit=9999` devuelve como mucho 50 entradas y `limit=abc` como mucho 20 (por defecto). La publicación da 422 `UNIDAD_INVALIDA` con un error en `weapons[0].description` y el historial no cambia.
- **Evidencia:** `tests/evidence/<fecha>/TC-344/` (`http.log`, `rechazo.json`).

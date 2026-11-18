---
id: TC-374
type: test
title: "GET /ranking acota el límite y GET /ranking/me exige sesión"
status: vigente
tags: [test, error, nivel-integracion, ola-1, lobby]
relations:
  traces_to: [ESP-007]
  implemented_by: [apps/server/test/ranking.test.ts]
  related: [DEC-046]
---

# TC-374 — GET /ranking acota el límite y GET /ranking/me exige sesión

- **Tipo:** camino de error
- **Nivel:** integración (servidor real en memoria + HTTP)
- **Historia de usuario:** pendiente (hoja de ruta [[ESP-007]])
- **Datos de prueba:** 60 cuentas del proveedor de identidad falso puntuadas en 30 partidas directamente en el servicio.
- **Pasos:** `GET /ranking` sin límite, con `limit=5`, `1000`, `0`, `-4` y `abc`; `GET /ranking/me` sin cookie.
- **Resultado esperado:** 20 filas por defecto, 5 con `limit=5`, 50 como máximo con `limit=1000`, y 20 con límites no válidos (0, negativo o texto); siempre 200 y ordenadas de mayor a menor puntuación. `GET /ranking/me` sin sesión da 401.
- **Evidencia:** `tests/evidence/<fecha>/TC-374/` (`http.log`, `server.log`, `limites.json`).

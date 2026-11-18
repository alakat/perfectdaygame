---
id: TC-343
type: test
title: "GET /units/history lista las publicaciones con autor y descripciones, sin sesión"
status: vigente
tags: [test, happy-path, nivel-integracion, hito-H4, f4, lobby]
relations:
  traces_to: [HU-018, REQ-022, ESP-006]
  depends_on: [DS-006]
  implemented_by: [apps/server/test/units.test.ts]
  related: [DEC-041, DEC-016]
---

# TC-343 — Historial de publicaciones en el servidor

- **Tipo:** camino feliz
- **Nivel:** integración (servidor real en memoria + HTTP)
- **Historia de usuario:** [[HU-018]]
- **Datos de prueba:** [[DS-006]] (`tests/data/f4/unit-bundle-valido.json`, Ballestero con arma nueva Ballesta) con descripción del arma añadida.
- **Pasos:** Eva publica la unidad (v1) y una versión nueva (v2); se pide `GET /units/history?limit=5` sin cookie.
- **Resultado esperado:** 200; como mucho 5 entradas; la primera es la v2 de Eva y la segunda la v1; `items[0]` es la unidad con su descripción e `items[1]` el arma con la suya. La descripción del arma no aparece en el catálogo vigente (el hash de los originales no cambia, [[DEC-041]]).
- **Evidencia:** `tests/evidence/<fecha>/TC-343/` (`http.log`, `historial.json`).

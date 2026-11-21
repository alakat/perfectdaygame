---
id: TC-678
type: test
title: "Catálogo derivado con rivales: validación, estabilidad, sprites y afinidades"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-052, REQ-078, ESP-012]
  implemented_by: [packages/senda/test/v2-rivales-catalogo.test.ts]
  related: [DEC-057, DEC-067]
---

# TC-678 — Catálogo derivado con rivales: validación, estabilidad, sprites y afinidades

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-052]] y [[REQ-078]]
- **Datos de prueba:** senda.json real; sendas al azar de semillas 1 en adelante con las tres compañías iniciales hasta reunir 200 batallas; senda de Los Cazadores de semilla 3 con el druida enseñado.
- **Pasos:** battleSetup de cada batalla, validateRunCatalog y stableHash (dos veces); rivalCatalog y runCatalog con el druida enseñado; unitAffinity de cada arquetipo y con una afinidad de clase.
- **Resultado esperado:** los 200 catálogos validan y sus hashes coinciden entre las dos ejecuciones; el druida y su variante unit.senda_<clave> llevan el spriteId de config.sprites; unitAffinity devuelve la afinidad de cada arquetipo y, sin entrada propia, la de su clase.
- **Evidencia:** `tests/evidence/<fecha>/TC-678/` (catalogos.json, sprites.json)

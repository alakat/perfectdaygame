---
id: TC-613
type: test
title: "Sprite por unidad: druida, figura genérica y spriteFor"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [REQ-090, ESP-012]
  implemented_by: [apps/client/test/arte.test.ts]
  related: [DEC-039, DEC-076]
---

# TC-613 — Sprite por unidad: druida, figura genérica y spriteFor

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[REQ-090]] (carril A, ESP-012 §7.1 y §4.5, tarea A1-04)
- **Datos de prueba:** catálogo base real; lista de las siete clases de v1 escrita en el test; unidades con `spriteId` conocido, desconocido y de una clase sin figura.
- **Pasos:** pedir `spriteFor` para todas las unidades del catálogo y para los casos construidos; comprobar `artFor`, `ART_CLASSES`, `spritesForClass`, `iconsForClass` y `defaultArtId`.
- **Resultado esperado:** `spriteFor` nunca devuelve vacío: `unit.druid` da `sprite.druid.1`, `unit.healer` da `sprite.healer.1`, un `spriteId` conocido se conserva, uno desconocido cae en la clase y una clase sin figura da `sprite.generica`; `artFor` sigue devolviendo vacío sin `spriteId`; la biblioteca por clase devuelve lo mismo que en v1; las tres figuras y los tres iconos del druida llevan `classKey: "druid"`. `apps/client/test/f4-editor.test.ts` (TC-325) sigue en verde sin tocarlo.
- **Evidencia:** `tests/evidence/<fecha>/TC-613/`: `sprite-por-unidad.json`, `biblioteca-por-clase.json`.

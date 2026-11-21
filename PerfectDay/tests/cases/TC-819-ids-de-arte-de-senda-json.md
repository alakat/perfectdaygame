---
id: TC-819
type: test
title: "Todo id de arte de senda.json existe en la biblioteca"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-066, ESP-012]
  implemented_by: [apps/client/test/arte.test.ts]
  related: [DEC-076]
---

# TC-819 — Todo id de arte de senda.json existe en la biblioteca

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-066]] (carril A, ESP-012 §7.3, tarea A3-01)
- **Datos de prueba:** `packages/content/data/senda.json` leído tal cual: `reliquias.lista` (reliquias, pactos y maldiciones con su `iconId`), `sprites` y `rivales.catalogo.units` (con el `spriteId` de cada arquetipo de rival).
- **Pasos:** comprobar que la lista no está vacía y que toda entrada tiene `iconId`; buscar cada `iconId` en la biblioteca; comparar los glifos `ui.reliquia.*` existentes con los de `senda.json`; comparar sus recetas y su ficha; buscar cada valor de `sprites` y cada `spriteId`.
- **Resultado esperado:** el test falla si la lista de `iconId` está vacía, si alguna reliquia, pacto o maldición no tiene `iconId` o si algún `iconId`, valor de `sprites` o `spriteId` de arquetipo no existe en la biblioteca. Cada `iconId` tiene su entrada `ui` propia (`classKey: ""`, `variant: 0`), no hay glifos sin reliquia, ninguna receta repite otra, y la capa de volumen de cada glifo es la ficha de su clase (cuadrada, redonda o en rombo, la del icono genérico).
- **Evidencia:** `tests/evidence/<fecha>/TC-819/`: `glifos.html` (hoja visual de los glifos con el color de su clase), `icon-ids.json` y `sprites.json`.

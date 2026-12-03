---
id: TC-904
type: test
title: "Lo que flota sobre una unidad sube lo que su sprite sobresale de la caja"
status: vigente
tags: [test, happy-path, nivel-unitario, exp-cartucho, sprite, experiencia]
relations:
  traces_to: [ESP-011]
  implemented_by: [apps/client/test/exp-cartucho-experiencia.test.ts, apps/client/src/ui/cartucho/SpriteUnidad.tsx]
  related: [DEC-087, DEC-090]
---

# TC-904 — Lo que flota sobre una unidad sube lo que su sprite sobresale de la caja

- **Tipo:** camino feliz (y respaldo sin asset)
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[ESP-011]]; causa raíz del fallo del 2026-12-03 (el aro de [[DEC-090]] sube la PNG `pie` px y tapaba el `+N`).
- **Datos de prueba:** Soldado y Lancero a 72 px con aro de rango 1, Soldado a 96 px con rango 3, Goliat a 48 px con rango 2; una clase sin asset.
- **Pasos:** Pintar `SpriteUnidad` (proporcional, compañía) y leer alto y `bottom` de la PNG; llamar a `sobresaleSprite` con los mismos datos.
- **Resultado esperado:** `sobresaleSprite = max(0, alto + pie − caja)`; para el Soldado, exactamente el `pie`; sin asset, 0.
- **Evidencia:** salida de Vitest en `tests/results/unit.json`.

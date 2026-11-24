---
id: TC-844
type: test
title: "Registro de combate: categoría, bando y segmentos de cada línea"
status: vigente
tags: [test, happy-path, nivel-unitario, senda, senda-v2, ajustes-miki]
relations:
  traces_to: [HU-061, REQ-064, ESP-011]
  implemented_by: [apps/client/test/senda2-ajustes.test.ts]
  related: [DEC-084]
---

# TC-844 — Registro de combate: categoría, bando y segmentos de cada línea

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-061]], [[REQ-064]] (ajustes de Miki tras jugar La Senda v2, comentario 9 (cambio 9); [[DEC-084]])
- **Datos de prueba:** catálogo base y `senda.json` reales; partida de hot-seat semilla 7 cuando hace falta un estado.
- **Pasos:** Describir un golpe, una muerte, un movimiento y el fin de la partida con `describeEvent(s)` y segmentarlos.
- **Resultado esperado:** El golpe lleva actor del bando A y objetivo del B, categoría «golpe», sus segmentos reconstruyen el texto exacto y resaltan los PV; muerte, movimiento y fin dan sus categorías; el fin no tiene nombres de unidad.
- **Evidencia:** `tests/evidence/<fecha>/TC-844/` (JSON con los valores comprobados).

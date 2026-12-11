---
id: TC-859
type: test
title: "[alternativo] Un árbol delante de una unidad solo le tapa la parte baja"
status: borrador
tags: [test, error-path, nivel-e2e, exp-arte, tablero]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-arte-tablero.spec.ts, apps/client/src/board/Board.ts, apps/client/src/board/arteTablero.ts, apps/client/src/board/sueloArte.ts, apps/client/src/ui/senda/TableroDespliegue.tsx, apps/client/src/ui/senda/sueloArteSvg.tsx]
  related: [DEC-086, DEC-087, DEC-091]
---

# TC-859 — [alternativo] Un árbol delante de una unidad solo le tapa la parte baja

- **Tipo:** camino de error o alternativo
- **Nivel:** E2E (Playwright) en la rama experimental `perfectday/exp-arte-tablero` (EXP-ARTE, carril T); la parte pura, en `apps/client/test/tablero-arte.test.ts`.
- **Historia de usuario o requisito:** [[ESP-011]] ([[DEC-086]], [[DEC-087]], DEC-089 y DEC-090 (aún fuera de esta rama))
- **Datos de prueba:** senda en despliegue (tres plazas); se busca una casilla de la zona propia con un árbol justo delante (casilla x+1, y+1).
- **Pasos:** colocar la primera unidad en esa casilla; comprobar el despliegue; empezar la batalla y comprobar el combate.
- **Resultado esperado:** el árbol se pinta a 0,6 (86 px) y solo tapa la parte baja de la unidad de la casilla de detrás (petición de Miki del 2026-12-03: a 144 px la tapaba entera y a 0,75 aún molestaba). Por eso no llega al umbral de «tapada»: en el despliegue el árbol no lleva `cdp-obstaculo--tapa` y no hay silueta (`cdp-silueta`); en el combate, `__pdArte().tapadas` está vacío. El mecanismo de aclarado y silueta sigue disponible para obstáculos que tapen más de medio cuerpo.
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-859/` (01-despliegue-tapada.png, 02-despliegue-tapada-zoom.png, 03-combate-tapada.png, 04-combate-tapada-zoom.png).

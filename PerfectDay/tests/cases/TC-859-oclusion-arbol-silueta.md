---
id: TC-859
type: test
title: "[alternativo] Un árbol delante de una unidad se aclara y la unidad se remarca con su silueta"
status: borrador
tags: [test, error-path, nivel-e2e, exp-arte, tablero]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-arte-tablero.spec.ts, apps/client/src/board/Board.ts, apps/client/src/board/arteTablero.ts, apps/client/src/board/sueloArte.ts, apps/client/src/ui/senda/TableroDespliegue.tsx, apps/client/src/ui/senda/sueloArteSvg.tsx]
  related: [DEC-086, DEC-087]
---

# TC-859 — [alternativo] Un árbol delante de una unidad se aclara y la unidad se remarca con su silueta

- **Tipo:** camino de error o alternativo
- **Nivel:** E2E (Playwright) en la rama experimental `perfectday/exp-arte-tablero` (EXP-ARTE, carril T); la parte pura, en `apps/client/test/tablero-arte.test.ts`.
- **Historia de usuario o requisito:** [[ESP-011]] ([[DEC-086]], [[DEC-087]], DEC-089 y DEC-090 (aún fuera de esta rama))
- **Datos de prueba:** senda en despliegue (tres plazas); se busca una casilla de la zona propia con un árbol justo delante (casilla x+1, y+1).
- **Pasos:** colocar la primera unidad en esa casilla; comprobar el despliegue; empezar la batalla y comprobar el combate.
- **Resultado esperado:** en el despliegue, el árbol que tapa lleva `cdp-obstaculo--tapa` (se aclara) y hay una silueta de bando de la unidad por encima; en el combate, `__pdArte().tapadas` incluye la unidad y hay obstáculos translúcidos; los árboles que no tapan a nadie siguen opacos (sin «árboles fantasma»).
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-859/` (01-despliegue-tapada.png, 02-despliegue-tapada-zoom.png, 03-combate-tapada.png, 04-combate-tapada-zoom.png).

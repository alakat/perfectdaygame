---
id: TC-854
type: test
title: "[feliz] Combate de La Senda en el acto 2: el tablero se viste de El Paso"
status: borrador
tags: [test, happy-path, nivel-e2e, exp-arte, tablero]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-arte-tablero.spec.ts, apps/client/src/board/Board.ts, apps/client/src/board/arteTablero.ts, apps/client/src/board/sueloArte.ts, apps/client/src/ui/senda/TableroDespliegue.tsx, apps/client/src/ui/senda/sueloArteSvg.tsx]
  related: [DEC-086, DEC-087]
---

# TC-854 — [feliz] Combate de La Senda en el acto 2: el tablero se viste de El Paso

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright) en la rama experimental `perfectday/exp-arte-tablero` (EXP-ARTE, carril T); la parte pura, en `apps/client/test/tablero-arte.test.ts`.
- **Historia de usuario o requisito:** [[ESP-011]] ([[DEC-086]], [[DEC-087]], DEC-089 y DEC-090 (aún fuera de esta rama))
- **Datos de prueba:** la senda de TC-853 con el acto de la parada forzado a 2 (`enActo`; solo cambia la región).
- **Pasos:** igual que TC-853.
- **Resultado esperado:** región `paso` y obstáculos `obstaculo-paso-*` (abetos nevados y rocas); ninguna textura fallida.
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-854/` (01-senda-paso-encuadre.png, 02-senda-paso-zoom.png).

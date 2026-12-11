---
id: TC-855
type: test
title: "[feliz] Combate de La Senda en el acto 3: el tablero se viste de La Ciudadela"
status: borrador
tags: [test, happy-path, nivel-e2e, exp-arte, tablero]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-arte-tablero.spec.ts, apps/client/src/board/Board.ts, apps/client/src/board/arteTablero.ts, apps/client/src/board/sueloArte.ts, apps/client/src/ui/senda/TableroDespliegue.tsx, apps/client/src/ui/senda/sueloArteSvg.tsx]
  related: [DEC-086, DEC-087]
---

# TC-855 — [feliz] Combate de La Senda en el acto 3: el tablero se viste de La Ciudadela

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright) en la rama experimental `perfectday/exp-arte-tablero` (EXP-ARTE, carril T); la parte pura, en `apps/client/test/tablero-arte.test.ts`.
- **Historia de usuario o requisito:** [[ESP-011]] ([[DEC-086]], [[DEC-087]], DEC-089 y DEC-090 (aún fuera de esta rama))
- **Datos de prueba:** la senda de TC-853 con el acto de la parada forzado a 3.
- **Pasos:** igual que TC-853.
- **Resultado esperado:** región `ciudadela` y obstáculos `obstaculo-ciudadela-*` (columnas rotas y cascotes); ninguna textura fallida.
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-855/` (01-senda-ciudadela-encuadre.png, 02-senda-ciudadela-zoom.png).

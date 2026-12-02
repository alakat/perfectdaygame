---
id: TC-851
type: test
title: "[feliz] Tablero de partida normal con los assets de El Paso"
status: borrador
tags: [test, happy-path, nivel-e2e, exp-arte, tablero]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-arte-tablero.spec.ts, apps/client/src/board/Board.ts, apps/client/src/board/arteTablero.ts, apps/client/src/board/sueloArte.ts, apps/client/src/ui/senda/TableroDespliegue.tsx, apps/client/src/ui/senda/sueloArteSvg.tsx]
  related: [DEC-086, DEC-087]
---

# TC-851 — [feliz] Tablero de partida normal con los assets de El Paso

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright) en la rama experimental `perfectday/exp-arte-tablero` (EXP-ARTE, carril T); la parte pura, en `apps/client/test/tablero-arte.test.ts`.
- **Historia de usuario o requisito:** [[ESP-011]] ([[DEC-086]], [[DEC-087]], DEC-089 y DEC-090 (aún fuera de esta rama))
- **Datos de prueba:** la misma partida con `region=paso`.
- **Pasos:** igual que TC-850.
- **Resultado esperado:** suelo de grava gris, cortado de roca con carámbanos y rocas nevadas `obstaculo-paso-*`; sprites y aros como en TC-850.
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-851/` (01-paso-encuadre.png, 02-paso-zoom.png).

---
id: TC-852
type: test
title: "[feliz] Tablero de partida normal con los assets de La Ciudadela"
status: borrador
tags: [test, happy-path, nivel-e2e, exp-arte, tablero]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-arte-tablero.spec.ts, apps/client/src/board/Board.ts, apps/client/src/board/arteTablero.ts, apps/client/src/board/sueloArte.ts, apps/client/src/ui/senda/TableroDespliegue.tsx, apps/client/src/ui/senda/sueloArteSvg.tsx]
  related: [DEC-086, DEC-087]
---

# TC-852 — [feliz] Tablero de partida normal con los assets de La Ciudadela

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright) en la rama experimental `perfectday/exp-arte-tablero` (EXP-ARTE, carril T); la parte pura, en `apps/client/test/tablero-arte.test.ts`.
- **Historia de usuario o requisito:** [[ESP-011]] ([[DEC-086]], [[DEC-087]], DEC-089 y DEC-090 (aún fuera de esta rama))
- **Datos de prueba:** la misma partida con `region=ciudadela`.
- **Pasos:** igual que TC-850.
- **Resultado esperado:** adoquín oscuro, cortado de sillares y cascotes `obstaculo-ciudadela-*`; sprites y aros como en TC-850; las unidades se siguen leyendo sobre el suelo oscuro.
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-852/` (01-ciudadela-encuadre.png, 02-ciudadela-zoom.png).

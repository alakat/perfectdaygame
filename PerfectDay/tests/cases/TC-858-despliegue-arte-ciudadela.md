---
id: TC-858
type: test
title: "[feliz] Despliegue de La Senda en La Ciudadela con los assets"
status: borrador
tags: [test, happy-path, nivel-e2e, exp-arte, tablero]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-arte-tablero.spec.ts, apps/client/src/board/Board.ts, apps/client/src/board/arteTablero.ts, apps/client/src/board/sueloArte.ts, apps/client/src/ui/senda/TableroDespliegue.tsx, apps/client/src/ui/senda/sueloArteSvg.tsx]
  related: [DEC-086, DEC-087]
---

# TC-858 — [feliz] Despliegue de La Senda en La Ciudadela con los assets

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright) en la rama experimental `perfectday/exp-arte-tablero` (EXP-ARTE, carril T); la parte pura, en `apps/client/test/tablero-arte.test.ts`.
- **Historia de usuario o requisito:** [[ESP-011]] ([[DEC-086]], [[DEC-087]], DEC-089 y DEC-090 (aún fuera de esta rama))
- **Datos de prueba:** la senda de TC-857 con el acto de la parada forzado a 3.
- **Pasos:** igual que TC-857.
- **Resultado esperado:** `data-region="ciudadela"`, suelo de adoquín, cortado de sillares y obstáculos `obstaculo-ciudadela-*`; ninguna imagen rota.
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-858/` (01-despliegue-ciudadela.png, 02-despliegue-ciudadela-seleccion.png, 03-despliegue-ciudadela-zoom.png).

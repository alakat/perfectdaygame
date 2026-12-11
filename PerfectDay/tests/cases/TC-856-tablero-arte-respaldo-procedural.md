---
id: TC-856
type: test
title: "[alternativo] Una textura que no carga cae al arte procedural sin dejar hueco"
status: borrador
tags: [test, error-path, nivel-e2e, exp-arte, tablero]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-arte-tablero.spec.ts, apps/client/src/board/Board.ts, apps/client/src/board/arteTablero.ts, apps/client/src/board/sueloArte.ts, apps/client/src/ui/senda/TableroDespliegue.tsx, apps/client/src/ui/senda/sueloArteSvg.tsx]
  related: [DEC-086, DEC-087]
---

# TC-856 — [alternativo] Una textura que no carga cae al arte procedural sin dejar hueco

- **Tipo:** camino de error o alternativo
- **Nivel:** E2E (Playwright) en la rama experimental `perfectday/exp-arte-tablero` (EXP-ARTE, carril T); la parte pura, en `apps/client/test/tablero-arte.test.ts`.
- **Historia de usuario o requisito:** [[ESP-011]] ([[DEC-086]], [[DEC-087]], DEC-089 y DEC-090 (aún fuera de esta rama))
- **Datos de prueba:** la partida de TC-850 con tres peticiones abortadas (`page.route`): `sprite-soldado-azul.png`, `loseta-marca-suelo-a-rombo.png` y `obstaculo-marca-roca.png`.
- **Pasos:** abrir la partida; leer `__pdArte()`; capturar.
- **Resultado esperado:** `fallidas` lista las tres claves; el Soldado azul (A1) se pinta con la receta procedural y el resto de unidades con su PNG; la meseta y las rocas, en procedural; el cortado (que sí cargó) con su asset; nunca un hueco.
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-856/` (01-respaldo-procedural.png, 02-respaldo-procedural-zoom.png).

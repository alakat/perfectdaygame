---
id: TC-850
type: test
title: "[feliz] Tablero de partida normal con los assets de La Marca"
status: borrador
tags: [test, happy-path, nivel-e2e, exp-arte, tablero]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-arte-tablero.spec.ts, apps/client/src/board/Board.ts, apps/client/src/board/arteTablero.ts, apps/client/src/board/sueloArte.ts, apps/client/src/ui/senda/TableroDespliegue.tsx, apps/client/src/ui/senda/sueloArteSvg.tsx]
  related: [DEC-086, DEC-087]
---

# TC-850 — [feliz] Tablero de partida normal con los assets de La Marca

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright) en la rama experimental `perfectday/exp-arte-tablero` (EXP-ARTE, carril T); la parte pura, en `apps/client/test/tablero-arte.test.ts`.
- **Historia de usuario o requisito:** [[ESP-011]] ([[DEC-086]], [[DEC-087]], DEC-089 y DEC-090 (aún fuera de esta rama))
- **Datos de prueba:** partida de práctica `?modo=practica&semilla=7&ejercito=soldier,goliath,archer,mage` (mapa original 10×10, rocas), sin `region` (La Marca por defecto) y con `region=marca`.
- **Pasos:** abrir la partida; leer `window.__pdArte()`; capturar el encuadre inicial y el zoom ×3.
- **Resultado esperado:** las 8 unidades con sprite PNG de su bando (A `…:azul`, B `…:rojo`) y aro de hierro (rango 1, DEC-090); obstáculos `obstaculo-marca-*`; ninguna textura fallida; suelo de losetas con rejilla tenue y cortado de tierra que se funde a la oscuridad; pies anclados al centro del rombo y Goliath más alto que el Soldado.
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-850/` (01-marca-encuadre.png, 02-marca-zoom.png).

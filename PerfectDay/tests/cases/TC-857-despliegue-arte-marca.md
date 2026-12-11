---
id: TC-857
type: test
title: "[feliz] Despliegue de La Senda en La Marca con los assets"
status: borrador
tags: [test, happy-path, nivel-e2e, exp-arte, tablero]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-arte-tablero.spec.ts, apps/client/src/board/Board.ts, apps/client/src/board/arteTablero.ts, apps/client/src/board/sueloArte.ts, apps/client/src/ui/senda/TableroDespliegue.tsx, apps/client/src/ui/senda/sueloArteSvg.tsx]
  related: [DEC-086, DEC-087]
---

# TC-857 — [feliz] Despliegue de La Senda en La Marca con los assets

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright) en la rama experimental `perfectday/exp-arte-tablero` (EXP-ARTE, carril T); la parte pura, en `apps/client/test/tablero-arte.test.ts`.
- **Historia de usuario o requisito:** [[ESP-011]] ([[DEC-086]], [[DEC-087]], DEC-089 y DEC-090 (aún fuera de esta rama))
- **Datos de prueba:** senda con la compañía en rangos 1, 2, 3…, cuatro plazas (`conPlazas`) y la primera parada como batalla, en fase de despliegue.
- **Pasos:** continuar hasta el despliegue; comprobar sprites, aros, obstáculos e imágenes; seleccionar una pieza; acercar la cámara.
- **Resultado esperado:** `data-arte="true"` y `data-region="marca"`; sprites `-azul.png` en la compañía y `-rojo.png` en el rival; aros bajo la compañía; obstáculos `obstaculo-marca-*` como imágenes de pie ordenadas con las piezas; ninguna imagen rota; la selección y el menú contextual siguen funcionando.
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-857/` (01-despliegue-marca.png, 02-despliegue-marca-seleccion.png, 03-despliegue-marca-zoom.png).

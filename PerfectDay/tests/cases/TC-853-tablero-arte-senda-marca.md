---
id: TC-853
type: test
title: "[feliz] Combate de La Senda en La Marca: región del acto, aros por rango y árboles con volumen"
status: borrador
tags: [test, happy-path, nivel-e2e, exp-arte, tablero]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-arte-tablero.spec.ts, apps/client/src/board/Board.ts, apps/client/src/board/arteTablero.ts, apps/client/src/board/sueloArte.ts, apps/client/src/ui/senda/TableroDespliegue.tsx, apps/client/src/ui/senda/sueloArteSvg.tsx]
  related: [DEC-086, DEC-087]
---

# TC-853 — [feliz] Combate de La Senda en La Marca: región del acto, aros por rango y árboles con volumen

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright) en la rama experimental `perfectday/exp-arte-tablero` (EXP-ARTE, carril T); la parte pura, en `apps/client/test/tablero-arte.test.ts`.
- **Historia de usuario o requisito:** [[ESP-011]] ([[DEC-086]], [[DEC-087]], DEC-089 y DEC-090 (aún fuera de esta rama))
- **Datos de prueba:** senda nueva (semilla de `senda-fixtures`) con la compañía en rangos 1, 2, 3… (dato de prueba `conRangos`), primera parada convertida en batalla, desplegada y retomada con `?modo=senda`.
- **Pasos:** continuar la senda hasta el combate; leer `__pdArte()`; capturar encuadre y zoom.
- **Resultado esperado:** región `marca` (acto 1); aros distintos en la compañía según su rango; sprites por bando; árboles `obstaculo-marca-alto` de pie y ordenados en profundidad con las unidades; ninguna textura fallida.
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-853/` (01-senda-marca-encuadre.png, 02-senda-marca-zoom.png).

---
id: TC-384
type: test
title: "Sin acción o sin objetivo no hay pronóstico"
status: vigente
tags: [test, alternativo, nivel-e2e, ola-2, pronostico]
relations:
  traces_to: [ESP-007, HU-033]
  implemented_by: [tests/e2e/ola2-pronostico.spec.ts]
  related: [DEC-048]
---

# TC-384 — Sin acción o sin objetivo no hay pronóstico

- **Tipo:** camino alternativo
- **Nivel:** E2E (Playwright, modo práctica local)
- **Historia de usuario:** [[HU-033]]
- **Datos de prueba:** partida de práctica con semilla 7, `anim=0`, `ia=40`, `ejercito=soldier,lancer`, primer turno (ejércitos lejos).
- **Pasos:** no elegir nada; elegir un arma sin enemigos al alcance; señalar «Esperar» y «Mover».
- **Resultado esperado:** sin acción no hay pronóstico ni fila fantasma; con arma sin objetivo aparece el aviso «No hay ningún objetivo al alcance» y no el pronóstico; al señalar «Esperar» aparece la fila fantasma con la UT de la barra de coste y con «Mover» una UT mayor; no se envía ninguna intención.
- **Evidencia:** `tests/evidence/<fecha>/TC-384/` (capturas).

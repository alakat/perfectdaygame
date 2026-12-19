---
id: TC-1428
type: test
title: "Efectos de reliquia en batalla: quitar aflicción y aflicción al empezar"
status: vigente
tags: [test, happy-path, error-path, nivel-unitario, senda, plan-015a, reliquias]
relations:
  traces_to: [DEC-141, DEC-148, DEC-149, ESP-015]
  implemented_by: [packages/senda/test/relics.test.ts]
  depends_on: [DS-OLA7]
---

# TC-1428 — Efectos de reliquia en batalla: quitar aflicción y aflicción al empezar

- **Tipo:** camino feliz y de error
- **Nivel:** unitario (Vitest)
- **Requisito:** [[DEC-141]], [[DEC-148]], [[DEC-149]] y [[ESP-015]] §9.
- **Datos de prueba:** Compañía de guardia con aflicción Deslumbrada en dos unidades; luz de la parada forzada a día o noche. Dataset: [[DS-OLA7]].
- **Pasos:** Ganar y perder una batalla con quitaAfliccionTrasBatalla; sin afligidas; desplegar de noche y de día con afliccionAlEmpezar en varias semillas; una reliquia con dos afliccionAlEmpezar en 30 semillas; desplegar las mismas tres unidades en tres órdenes distintos en 20 semillas.
- **Resultado esperado:** Al ganar se quita una aflicción a una unidad al azar con ella; sin afligidas no hace nada; al perder no actúa. De noche una unidad desplegada queda Deslumbrada y de día ninguna; el sorteo es determinista por semilla. Dos efectos de la misma reliquia sortean su unidad por separado (el índice del efecto entra en la subsemilla). El orden del despliegue no cambia la unidad sorteada: se sortea entre las desplegadas ordenadas por key ([[DEC-149]]).
- **Evidencia:** `tests/evidence/<fecha>/TC-1428/` (quita-aflicciones.json, aflicion-al-empezar.json, dos-aflicciones-al-empezar.json, orden-de-despliegue.json).

---
id: TC-382
type: test
title: "La línea de tiempo predictiva coincide con la pila real"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-2, pronostico]
relations:
  traces_to: [ESP-007, HU-033]
  implemented_by: [apps/client/test/ola2-pronostico.test.ts]
  related: [DEC-048]
---

# TC-382 — La línea de tiempo predictiva coincide con la pila real

- **Tipo:** camino feliz y alternativos
- **Nivel:** unitario (Vitest, función pura)
- **Historia de usuario:** [[HU-033]]
- **Datos de prueba:** duelo soldado contra lancero, semilla 7; 40 semillas por acción.
- **Pasos:** prever el puesto con `timelineForAction` para esperar, terminar y atacar; aplicar la intención con el motor y leer la pila.
- **Resultado esperado:** sin bajas, índice, UT, puesto y total coinciden con la pila real y con la frase «actuarás de nuevo en UT N (puesto K de M)»; con bajas el puesto real nunca es posterior; con empate de UT entra tras los sucesos normales y antes de los fines de estado; sin acción o con acción imposible no hay previsión.
- **Evidencia:** `tests/evidence/<fecha>/TC-382/` (JSON).

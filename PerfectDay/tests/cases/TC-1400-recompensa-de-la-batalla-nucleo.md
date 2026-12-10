---
id: TC-1400
type: test
title: "La recompensa de la batalla la prevé el núcleo antes y durante ella (unitario)"
status: vigente
tags: [test, happy-path, error, nivel-unitario, ola6]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO, ANALISIS-FEEDBACK-DANO]
  implemented_by: [packages/senda/test/ola6-hallazgos.test.ts, packages/senda/src/prevision.ts, packages/senda/src/battle.ts]
  related: [DEC-066, DEC-071, DEC-079]
---

# TC-1400 — La recompensa de la batalla la prevé el núcleo antes y durante ella (unitario)

- **Tipo:** camino feliz, alternativo y error
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[ESP-011]]; ola 6 de [[PEND-EXP-CARTUCHO]] (hallazgos de combate de [[ANALISIS-FEEDBACK-DANO]]).
- **Datos de prueba:** sendas «guardia» con el contexto lineal (semilla 5), de día y de noche; UT 0 a 200; `utPrevias` 30.
- **Pasos:** `previewBattleReward` en despliegue y en batalla con varias UT; resolver la batalla con `fakeOutcome` y las mismas UT.
- **Resultado esperado:** la previsión coincide con `recompensaBatalla` (base, rapidez, reliquias, nocturno y total); el bono se mantiene hasta `rapidezHastaUt` y baja uno después; sin bono desde `rapidezSinBonoUt`; de noche suma el botín nocturno; las UT de asaltos anteriores cuentan; fuera de una parada de combate, null.
- **Evidencia:** `tests/evidence/<fecha>/TC-1400/prevision-vs-real.json`.

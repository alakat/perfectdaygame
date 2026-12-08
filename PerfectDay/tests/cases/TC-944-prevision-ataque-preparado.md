---
id: TC-944
type: test
title: "Previsión de un ataque preparado: UT de impacto y golpe diferido"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-1, prevision, dano]
relations:
  traces_to: [ESP-007, HU-033]
  implemented_by: [packages/rules-core/test/preview.test.ts, packages/rules-core/src/preview.ts]
  related: [DEC-095, DEC-048, DEC-079]
---

# TC-944 — Previsión de un ataque preparado: UT de impacto y golpe diferido

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest, función pura)
- **Historia de usuario o requisito:** [[ESP-007]], [[HU-033]]; propuesta D-4 (previsión de golpes en el núcleo, DEC-095).
- **Datos de prueba:** goliat activo en UT 5 con hacha (preparación 8 UT) contra un soldado adyacente con VIT 9.
- **Pasos:** pedir `previewStrike`; resolver la intención con el motor 400 veces siguiendo la pila hasta `PreparedAttackTriggered` (las demás unidades esperan).
- **Resultado esperado:** `preparado.ut` = 13, `costeUt` 20 y `proximaUt` 25; el golpe diferido tiene bruto 7, 28..3920 PV y contraataque previsto contra el goliat; las 400 resoluciones reales caen dentro de la previsión y sus medias se acercan al valor esperado.
- **Evidencia:** `tests/evidence/<fecha>/TC-944/hacha-preparada.json` (JSON) y salida de Vitest en `tests/results/unit.json`.

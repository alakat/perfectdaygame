---
id: TC-946
type: test
title: "La previsión devuelve el motivo del motor cuando el golpe no es posible"
status: vigente
tags: [test, camino-error, nivel-unitario, ola-1, prevision, dano]
relations:
  traces_to: [ESP-007, HU-033]
  implemented_by: [packages/rules-core/test/preview.test.ts, packages/rules-core/src/preview.ts]
  related: [DEC-095, DEC-048, DEC-079]
---

# TC-946 — La previsión devuelve el motivo del motor cuando el golpe no es posible

- **Tipo:** camino de error
- **Nivel:** unitario (Vitest, función pura)
- **Historia de usuario o requisito:** [[ESP-007]], [[HU-033]]; propuesta D-4 (previsión de golpes en el núcleo, DEC-095).
- **Datos de prueba:** soldado y hechicero contra dos soldados (uno adyacente y otro lejos).
- **Pasos:** pedir `previewStrike` con atacante inexistente, acción inexistente o ajena, objetivo fuera de alcance, aliado, inexistente, muerto o sin indicar, casilla vacía, casilla fuera del campo, `from` ocupada o fuera del campo, PM insuficientes y partida terminada.
- **Resultado esperado:** `ok: false` con UNIDAD_INEXISTENTE, ACCION_INVALIDA, FUERA_DE_ALCANCE, OBJETIVO_INVALIDO, FUERA_DEL_CAMPO, CASILLA_OCUPADA, PM_INSUFICIENTES o PARTIDA_TERMINADA según el caso; nunca lanza ni devuelve cifras.
- **Evidencia:** salida de Vitest en `tests/results/unit.json`.

---
id: TC-1302
type: test
title: "La intención del rival descuenta el veneno que actúa antes de su turno (unitario, núcleo)"
status: vigente
tags: [test, happy-path, error, nivel-unitario, ola5]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO]
  implemented_by: [packages/ai/test/intencion-ola5.test.ts, packages/ai/src/intencion.ts, packages/rules-core/src/match.ts]
  related: [DEC-098, DEC-122]
---

# TC-1302 — La intención del rival descuenta el veneno que actúa antes de su turno (unitario, núcleo)

- **Tipo:** camino feliz, alternativo y error
- **Nivel:** unitario (Vitest, v1 y v2)
- **Historia de usuario o requisito:** [[ESP-011]]; ola 5 de [[PEND-EXP-CARTUCHO]] (pulido del combate).
- **Datos de prueba:** duelo de soldados en el mapa original; el rival actúa 5 UT después; veneno con su primer efecto 2 UT antes.
- **Pasos:** `stateAtActivation` y `planIntent` con el objetivo envenenado, con el rival envenenado a 1 PV y sin nada en la pila.
- **Resultado esperado:** la vida del objetivo en la previsión es la de después del veneno; el rival que cae por su veneno tiene intención «cae»; sin sucesos, el estado de ahora con su activación; sin activación, null; planificar no cambia la partida.
- **Evidencia:** `tests/evidence/<fecha>/TC-1302/*.json`.

---
id: TC-997
type: test
title: "El parte del nuevo día dice el refuerzo real"
status: vigente
tags: [test, happy-path, camino-alternativo, nivel-unitario, exp-ola2, reglas-v2]
relations:
  traces_to: [ESP-013]
  implemented_by: [packages/senda/test/reglas-v2.test.ts, apps/client/test-v2/reglas-v2.test.ts, apps/client/src/game/senda/parte.ts, packages/senda/src/refuerzo.ts]
  related: [DEC-097, DEC-072]
---

# TC-997 — El parte del nuevo día dice el refuerzo real

- **Tipo:** camino feliz, alternativo
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[ESP-013]] (núcleo del daño v2 y conjunto de reglas conmutable).
- **Datos de prueba:** senda real con v2 y con v1; un día cerrado.
- **Pasos:** pedir `dailyReinforcement` de los días 1, 2 y 3 y generar las líneas del cambio de día.
- **Resultado esperado:** tras «Nuevo día, los enemigos son más poderosos» va «Día 2: los rivales llegan con un 5 % más de presupuesto y un 10 % más de vida que el primer día.»; el día 3, 10 % y 20 %; sin refuerzo de vida solo se anuncia el presupuesto.
- **Evidencia:** salida de Vitest en `tests/results/unit.json` y ficheros en `tests/evidence/<fecha>/TC-997/`.

---
id: TC-996
type: test
title: "La interfaz no supone cifras de v1"
status: vigente
tags: [test, happy-path, camino-error, nivel-unitario, exp-ola2, reglas-v2]
relations:
  traces_to: [ESP-013]
  implemented_by: [apps/client/test-v2/reglas-v2.test.ts, apps/client/src/game/combatLog.ts, apps/client/src/ui/ForecastPanel.tsx, apps/client/src/game/encyclopedia.ts, apps/client/src/game/senda/ficha.ts]
  related: [DEC-096]
---

# TC-996 — La interfaz no supone cifras de v1

- **Tipo:** camino feliz, de error
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[ESP-013]] (núcleo del daño v2 y conjunto de reglas conmutable).
- **Datos de prueba:** cliente con PD_REGLAS=v2: catálogo empaquetado, duelos de unidades base y contexto de La Senda.
- **Pasos:** pedir pronóstico, registro, números flotantes, ficha, calculadora, enciclopedia y ayuda; cargar un guardado sin etiqueta de reglas.
- **Resultado esperado:** PV de dos cifras; el pronóstico da una cifra y el crítico es sí o no; el registro no habla de tiradas ni de roce y dice la causa del crítico; ficha y calculadora usan la escala de PV; la enciclopedia explica el crítico; el guardado de otras reglas no se carga.
- **Evidencia:** salida de Vitest en `tests/results/unit.json` y ficheros en `tests/evidence/<fecha>/TC-996/`.

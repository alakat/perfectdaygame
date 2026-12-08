---
id: TC-998
type: test
title: "Calibración de La Senda con v2: indicadores frente a la línea base v1"
status: vigente
tags: [test, happy-path, nivel-simulacion, exp-ola2, reglas-v2]
relations:
  traces_to: [ESP-013]
  implemented_by: [apps/sim/src/senda.ts, packages/content/data/senda.json, packages/content/data/reglas.json]
  related: [DEC-096]
---

# TC-998 — Calibración de La Senda con v2: indicadores frente a la línea base v1

- **Tipo:** camino feliz
- **Nivel:** simulación (apps/sim)
- **Historia de usuario o requisito:** [[ESP-013]] (núcleo del daño v2 y conjunto de reglas conmutable).
- **Datos de prueba:** 1 000 sendas por jugador automático y compañía, ronda 3, los dos modos, semillas 1 a 1000; con PD_REGLAS=v1 (línea base) y PD_REGLAS=v2.
- **Pasos:** lanzar `pnpm --filter @perfectday/sim senda 1000 1 todas 3 <fecha> --modo=ambos` con cada conjunto y comparar las tablas.
- **Resultado esperado:** los indicadores que v1 cumple se siguen cumpliendo con v2, en particular 15, 16 y 35 («dos golpes o más por baja»); las desviaciones se documentan en ESP-013, anexo A.
- **Evidencia:** informes en `tests/results/senda-balance/ola2/` y tabla en `tests/evidence/<fecha>/TC-998/calibracion.md`.

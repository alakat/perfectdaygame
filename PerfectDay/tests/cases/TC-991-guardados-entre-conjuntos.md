---
id: TC-991
type: test
title: "Guardados de La Senda entre conjuntos de reglas"
status: vigente
tags: [test, happy-path, camino-error, nivel-unitario, exp-ola2, reglas-v2]
relations:
  traces_to: [ESP-013]
  implemented_by: [packages/senda/test/reglas-v2.test.ts, packages/senda/src/score.ts]
  related: [DEC-096]
---

# TC-991 — Guardados de La Senda entre conjuntos de reglas

- **Tipo:** camino feliz, de error
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[ESP-013]] (núcleo del daño v2 y conjunto de reglas conmutable).
- **Datos de prueba:** sendas guardadas con v1 y con v2 en varias fases.
- **Pasos:** cargar cada guardado con su conjunto, con el otro y con un v2 de otros parámetros.
- **Resultado esperado:** v1 con v1 se carga idéntica; v1 con v2, v2 con v1 y v2 con otro v2 dan `REGLAS_DISTINTAS` sin tocar el texto guardado; formato, versión y configuración conservan su código.
- **Evidencia:** salida de Vitest en `tests/results/unit.json` y ficheros en `tests/evidence/<fecha>/TC-991/`.

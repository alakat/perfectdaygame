---
id: TC-989
type: test
title: "El conmutador de conjuntos de reglas y sus piezas"
status: vigente
tags: [test, happy-path, camino-alternativo, camino-error, nivel-unitario, exp-ola2, reglas-v2]
relations:
  traces_to: [ESP-013]
  implemented_by: [packages/content/src/reglas.test.ts, packages/rules-core/test/reglas-v2.test.ts, packages/content/src/reglas.ts, packages/content/data/reglas.json]
  related: [DEC-096]
---

# TC-989 — El conmutador de conjuntos de reglas y sus piezas

- **Tipo:** camino feliz, alternativo, de error
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[ESP-013]] (núcleo del daño v2 y conjunto de reglas conmutable).
- **Datos de prueba:** reglas.json y catalog.json reales; conjuntos con una sola pieza activa; ficheros de reglas mal formados.
- **Pasos:** leer los conjuntos, forzar el activo con PD_REGLAS, derivar el catálogo con v2 y con cada pieza suelta, reaplicarlo y validarlo como catálogo.
- **Resultado esperado:** hay v1 (sin piezas) y v2 (cuatro piezas); la variable fuerza el conjunto y un id desconocido lanza; el catálogo derivado lleva el conjunto, las escalas y las funciones transformadas sin tocar el original; es idempotente; cada pieza cambia solo lo suyo, también en el motor; un fichero mal formado no arranca.
- **Evidencia:** salida de Vitest en `tests/results/unit.json` y ficheros en `tests/evidence/<fecha>/TC-989/`.

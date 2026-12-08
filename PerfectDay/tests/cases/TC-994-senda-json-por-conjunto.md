---
id: TC-994
type: test
title: "senda.json resuelto para un conjunto de reglas"
status: vigente
tags: [test, happy-path, camino-error, nivel-unitario, exp-ola2, reglas-v2]
relations:
  traces_to: [ESP-013]
  implemented_by: [packages/content/src/reglas.test.ts, packages/content/src/senda.ts]
  related: [DEC-096]
---

# TC-994 — senda.json resuelto para un conjunto de reglas

- **Tipo:** camino feliz, de error
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[ESP-013]] (núcleo del daño v2 y conjunto de reglas conmutable).
- **Datos de prueba:** senda.json real y copias con un ajuste a una ruta inexistente, un bloque desconocido y un refuerzo mal formado.
- **Pasos:** resolver y validar con las reglas originales, con v2 y con solo P-03.
- **Resultado esperado:** con v1 se retiran el bloque y el refuerzo; con v2 se aplican los ajustes de D-3 y queda el refuerzo; los datos malos se rechazan con su causa, y con v1 ni se miran.
- **Evidencia:** salida de Vitest en `tests/results/unit.json` y ficheros en `tests/evidence/<fecha>/TC-994/`.

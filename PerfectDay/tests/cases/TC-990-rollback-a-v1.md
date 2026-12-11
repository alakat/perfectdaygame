---
id: TC-990
type: test
title: "Rollback: con v1 el juego es exactamente el de antes"
status: vigente
tags: [test, happy-path, nivel-unitario, exp-ola2, reglas-v2]
relations:
  traces_to: [ESP-013]
  implemented_by: [packages/content/src/reglas.test.ts, packages/senda/test/reglas-v2.test.ts]
  related: [DEC-096]
---

# TC-990 — Rollback: con v1 el juego es exactamente el de antes

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[ESP-013]] (núcleo del daño v2 y conjunto de reglas conmutable).
- **Datos de prueba:** catalog.json y senda.json reales con el conjunto v1.
- **Pasos:** derivar el catálogo con v1, resolver senda.json para v1 y compararlo con el fichero sin el bloque de reglas ni el refuerzo; crear una senda.
- **Resultado esperado:** `withRuleset` devuelve el mismo objeto (mismo hash); la configuración de v1 no lleva nada nuevo y su huella no cambia; la senda no lleva etiqueta de reglas y sus PV son VIT × 100; los ajustes de D-3 solo se aplican con D-3.
- **Evidencia:** salida de Vitest en `tests/results/unit.json` y ficheros en `tests/evidence/<fecha>/TC-990/`.

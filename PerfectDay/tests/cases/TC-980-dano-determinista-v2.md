---
id: TC-980
type: test
title: "Con v2 el daño de un golpe es determinista y no consume tiradas"
status: vigente
tags: [test, happy-path, camino-alternativo, nivel-unitario, exp-ola2, reglas-v2]
relations:
  traces_to: [ESP-013]
  implemented_by: [packages/rules-core/test/reglas-v2.test.ts, packages/rules-core/src/engine.ts, packages/rules-core/src/formulas.ts]
  related: [DEC-096]
---

# TC-980 — Con v2 el daño de un golpe es determinista y no consume tiradas

- **Tipo:** camino feliz, alternativo
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[ESP-013]] (núcleo del daño v2 y conjunto de reglas conmutable).
- **Datos de prueba:** catálogo de fixture del núcleo derivado con un conjunto v2 fijo (escala de PV 30, de daño 10, crítico × 1,5); soldado contra soldado; mago de prueba contra soldado; 200 semillas.
- **Pasos:** resolver el mismo ataque con 200 semillas; repetirlo con las reglas originales; lanzar un hechizo de daño con 100 semillas.
- **Resultado esperado:** con v2 el golpe y su contraataque hacen siempre 30 PV, llevan `rolls: []`, nunca son roce y el generador no avanza; con v1 el mismo golpe da más de 20 daños distintos y lleva dos tiradas; el hechizo de daño hace siempre 18 PV y solo conserva la tirada de lanzamiento.
- **Evidencia:** salida de Vitest en `tests/results/unit.json` y ficheros en `tests/evidence/<fecha>/TC-980/`.

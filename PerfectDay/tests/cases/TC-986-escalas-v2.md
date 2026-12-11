---
id: TC-986
type: test
title: "Escalas de v2: PV, daño, cura y veneno"
status: vigente
tags: [test, happy-path, nivel-unitario, exp-ola2, reglas-v2]
relations:
  traces_to: [ESP-013]
  implemented_by: [packages/rules-core/test/reglas-v2.test.ts, packages/rules-core/src/match.ts, packages/rules-core/src/engine.ts]
  related: [DEC-096]
---

# TC-986 — Escalas de v2: PV, daño, cura y veneno

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[ESP-013]] (núcleo del daño v2 y conjunto de reglas conmutable).
- **Datos de prueba:** conjunto v2 fijo (PV × 30, daño × 10) sobre el catálogo de fixture; un arma «de rival» con impacto base 0,4 y daño mínimo 0,5.
- **Pasos:** desplegar, curar a un herido, envenenar y esperar al primer tick, y cruzar golpes entre un soldado y el rival.
- **Resultado esperado:** PV máximos = VIT × 30 (soldado 60, goliat 90) y con v1 × 100; los PM no cambian; la cura va en escala de PV y se limita al daño sufrido; el veneno quita el 10 % de los PV máximos; el arma del rival pega igual que la del soldado (30 PV) y con v1, menos de la mitad.
- **Evidencia:** salida de Vitest en `tests/results/unit.json` y ficheros en `tests/evidence/<fecha>/TC-986/`.

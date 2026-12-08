---
id: TC-983
type: test
title: "Crítico condicional: golpe dado con apoyo"
status: vigente
tags: [test, happy-path, camino-alternativo, nivel-unitario, exp-ola2, reglas-v2]
relations:
  traces_to: [ESP-013]
  implemented_by: [packages/rules-core/test/reglas-v2.test.ts, packages/rules-core/src/critico.ts]
  related: [DEC-096]
---

# TC-983 — Crítico condicional: golpe dado con apoyo

- **Tipo:** camino feliz, alternativo
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[ESP-013]] (núcleo del daño v2 y conjunto de reglas conmutable).
- **Datos de prueba:** muñeco junto a un soldado (apoyo ofensivo), junto a un lancero (apoyo defensivo) y junto a un portaestandarte con un apoyo sin efecto.
- **Pasos:** atacar con el muñeco y con el propio soldado.
- **Resultado esperado:** con apoyo ofensivo: crítico por `apoyo` (54 PV); quien da el apoyo no se apoya (33 PV, normal); con apoyo defensivo o sin efecto no hay crítico.
- **Evidencia:** salida de Vitest en `tests/results/unit.json` y ficheros en `tests/evidence/<fecha>/TC-983/`.

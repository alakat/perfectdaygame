---
id: TC-818
type: test
title: "Contraste de la paleta de ESP-011 §3.1 con los valores de tokens.css"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-063, ESP-012]
  implemented_by: [apps/client/test/arte.test.ts]
  related: [DEC-075]
---

# TC-818 — Contraste de la paleta de ESP-011 §3.1 con los valores de tokens.css

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-063]] (carril A, ESP-012 §7.3, tarea A3-01)
- **Datos de prueba:** las variables `--pd-*` leídas de `apps/client/src/ui/tokens.css` (sin copiar valores en el test). Fondos: `fondo`, `panel` y `panel-alto`. Texto normal: `texto` y `texto-2`. Iconos informativos y texto grande: `acento`, `aliado`, `rival`, `mover`, `atacar`, `objetivo`, `peligro`, `mejora`, `empeora`, las cuatro franjas, `reliquia`, `pacto` y `maldicion`.
- **Pasos:** calcular el contraste de WCAG 2.x (luminancia relativa) de cada color sobre cada fondo; comprobar el cálculo con un control negativo (`borde` sobre `panel`, que no es informativo) y con los extremos 21:1 y 1:1.
- **Resultado esperado:** todo texto llega a 4,5:1 y todo color informativo a 3:1 sobre los tres fondos (ESP-011 §7); texto principal y secundario sobre panel dan 13,3:1 y 7,4:1, como dice ESP-011 §3.1; el control negativo queda por debajo de 3:1.
- **Evidencia:** `tests/evidence/<fecha>/TC-818/`: `contraste.json` (cada par con su contraste y su mínimo) y `control-negativo.json`.

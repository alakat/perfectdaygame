---
id: TC-942
type: test
title: "Previsión de un golpe con contraataque: cifras exactas del ejemplo de referencia"
status: vigente
tags: [test, happy-path, camino-alternativo, nivel-unitario, ola-1, prevision, dano]
relations:
  traces_to: [ESP-007, HU-033]
  implemented_by: [packages/rules-core/test/preview.test.ts, packages/rules-core/src/preview.ts]
  related: [DEC-095, DEC-048, DEC-079]
---

# TC-942 — Previsión de un golpe con contraataque: cifras exactas del ejemplo de referencia

- **Tipo:** camino feliz y alternativos
- **Nivel:** unitario (Vitest, función pura)
- **Historia de usuario o requisito:** [[ESP-007]], [[HU-033]]; propuesta D-4 (previsión de golpes en el núcleo, DEC-095).
- **Datos de prueba:** soldado A1 con espada en (4,4), soldado aliado A2 en (3,4) (Tormenta de Espadas: ATQ +2) y soldado B1 en (4,5), atributos del catálogo de fixture; variantes con arquero a distancia, objetivo sin arma de contraataque y objetivo a 1 PV.
- **Pasos:** pedir `previewStrike` de la espada de A1 sobre B1; pedir las variantes; pedir dos veces la misma previsión y comparar el estado antes y después.
- **Resultado esperado:** bruto 3 e impacto 1,2: `min` 105, `max` 1020, `central` 360, esperado ≈ 378, letal con probabilidad > 0,9 y no segura, `pvRestantes` 0..95, crítico y roce 0,1; `contraataque` contra A1 con probabilidad 1 − letal, 75..900; `costeUt` 12 y 400 muestras. [alternativo] Sin arma de contraataque, fuera de su alcance o si el objetivo muere seguro, `contraataque` es null y `letal` es {1, seguro, posible}. La función es pura y determinista.
- **Evidencia:** `tests/evidence/<fecha>/TC-942/soldado-vs-soldado-con-apoyo.json` (JSON) y salida de Vitest en `tests/results/unit.json`.

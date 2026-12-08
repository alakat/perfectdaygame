---
id: TC-940
type: test
title: "La previsión de golpes acota siempre al motor (propiedad)"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-1, prevision, dano]
relations:
  traces_to: [ESP-007, HU-033]
  implemented_by: [packages/rules-core/test/preview.test.ts, packages/rules-core/src/preview.ts]
  related: [DEC-095, DEC-048, DEC-079]
---

# TC-940 — La previsión de golpes acota siempre al motor (propiedad)

- **Tipo:** camino feliz (propiedad)
- **Nivel:** unitario (Vitest, función pura)
- **Historia de usuario o requisito:** [[ESP-007]], [[HU-033]]; propuesta D-4 (previsión de golpes en el núcleo, DEC-095).
- **Datos de prueba:** 24 escenas al azar (generador local con semillas 1..24) sobre el catálogo de fixture ampliado: 4 unidades por bando de 12 tipos, atributos +0..2, daño previo, estados de prueba con sumas y multiplicadores, apoyos por adyacencia, armas de área con caída por distancia, hechizos (daño con fórmula, plano, % de VIT, cura, estado, muerte al fallar) y ataques preparados. Por cada unidad, acción y hasta dos objetivos que el motor acepte: 220 resoluciones reales con semillas distintas (120 en los preparados, seguidos hasta el impacto).
- **Pasos:** calcular `previewStrike` con la unidad SIN la activación; dársela y resolver la misma intención con `decide()` (y `advance()` en los preparados); comparar cada resolución con la previsión.
- **Resultado esperado:** todo importe observado cae en [`min`, `max`] de su destinatario (objetivo, otros, efecto de fallo y contraataque); los PV restantes caen en `pvRestantes`; `letal.seguro` y `letal.posible` no se contradicen nunca; la media empírica queda a menos de 4,5 errores típicos (más 1,5 PV o 1 %) de `tipico.esperado`; las frecuencias de muerte, contraataque, fallo y de recibir el efecto, a menos de 4,5 errores típicos más 0,02 de las previstas; p10 ≤ mediana ≤ p90 dentro de [min, max]. Con las tiradas extremas del generador (1/2^32 y 1 − 1/2^32) el motor da exactamente `min` y `max`. Cobertura mínima exigida: más de 120 previsiones, 20 000 golpes, 500 contraataques, 10 con apoyo, 10 con estado, 3 con caída por distancia, 10 hechizos, 3 preparados y 50 fallos de hechizo.
- **Evidencia:** `tests/evidence/<fecha>/TC-940/propiedad.json` (JSON) y salida de Vitest en `tests/results/unit.json`.

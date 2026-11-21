---
id: TC-755
type: test
title: "«Sentencia» en las métricas de batalla"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [REQ-082, HU-052, ESP-012]
  implemented_by: [packages/senda/test/bots-v2-metricas.test.ts]
  related: [DEC-074]
---

# TC-755 — «Sentencia» en las métricas de batalla

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[REQ-082]], [[HU-052]] (carril S, ESP-010 §4.3 y §8.1, BRIEF-S §5 (S2-02))
- **Datos de prueba:** Eventos fabricados con el hechizo de `rivales.sentencia.spellId` (efecto de muerte) sobre una unidad propia, el mismo hechizo fallido, el hechizo seguido de un ataque que remata, otro hechizo de muerte y Sentencia sobre una rival.
- **Pasos:** calcular `metricasDeCombate` sobre cada secuencia.
- **Resultado esperado:** la muerte por Sentencia cuenta como muerte por Sentencia, como golpe y como primera baja causada por Sentencia; el hechizo fallido no es golpe y la baja que remata un ataque no es de Sentencia; otro hechizo de muerte y una rival eliminada no cuentan.
- **Evidencia:** `tests/evidence/<fecha>/TC-755/sentencia.json`.

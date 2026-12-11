---
id: DEC-124
type: decision
title: "Límite de curaciones por acto"
status: vigente
tags: [decision, senda, balance, nivel-alta]
relations:
  traces_to: [PLAN-OLAS-5-8, MACRO-SENDA-LARGA]
  implemented_by: [packages/senda/src/curaciones.ts, packages/senda/src/map.ts, packages/senda/src/stops.ts, packages/senda/src/run.ts]
  related: [DEC-060, DEC-065, DEC-118]
---
# DEC-124 — Límite de curaciones por acto

```text
ID:            DEC-124
Fecha:         2026-12-10
Nivel:         alta
Título:        Límite de curaciones por acto
Decisión:      Como mucho 2 curaciones por acto. Cuentan la parada de campamento y el botín «Vendas». Todo camino pasa exactamente por un campamento (lo garantiza el generador), y «Vendas» solo se ofrece si aún cabe contando los campamentos que quedan por delante. Los descansos al raso siguen curando pero menos (alto 0,20 y acampada 0,45; campamento 0,50 y 0,90). No cuentan la cura del mercado, la del jefe ni la de los encuentros. Lo que cuenta es configurable en senda.json (curaciones.cuentan; añadir «descanso» haría contar los descansos).
Razón:         Miki pidió «una (máximo 2) por acto», y el límite debe cumplirse sin depender de la suerte. Qué cuenta como curación es la propuesta provisional del plan: Miki no lo ha confirmado.
Trazabilidad:  Especificación: okf/plan/MACRO-senda-larga-y-encuentros.md (MACRO-01, pregunta abierta)
               Casos: TC-1340..TC-1343
               Código: packages/senda/src/curaciones.ts, map.ts, stops.ts, run.ts, battle.ts, packages/content/src/senda.ts, reglasSenda.ts (rama perfectday/exp-ola7)
Relacionadas:  [[DEC-060]], [[DEC-065]], [[DEC-118]]
Estado:        vigente en la rama experimental; pendiente de que Miki confirme qué cuenta como curación
```

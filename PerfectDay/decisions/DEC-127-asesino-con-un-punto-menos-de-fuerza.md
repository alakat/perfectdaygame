---
id: DEC-127
type: decision
title: "P-18: asesino con un punto menos de FUE en La Senda"
status: vigente
tags: [decision, senda, balance, nivel-media]
relations:
  traces_to: [PLAN-OLAS-5-8, MACRO-SENDA-LARGA]
  implemented_by: [packages/content/data/senda.json, apps/sim/src/asesino.ts]
  related: [DEC-085, DEC-096]
---
# DEC-127 — P-18: asesino con un punto menos de FUE en La Senda

```text
ID:            DEC-127
Fecha:         2026-12-10
Nivel:         media
Título:        P-18: asesino con un punto menos de FUE en La Senda
Decisión:      ajustesUnidad.unit.assassin.FUE pasa de −1 a −2 en La Senda.
Razón:         Miki: «los asesinos están muy desequilibrados, sus ataques siempre matan» (P-18). Golpes que derriban de un golpe: el asesino propio baja del 43,6 % al 29,8 % (sin crítico y contra objetivos de más de 30 PV, del 36,9 % al 22,5 %; el soldado está en el 24,6 %); los asesinos rivales bajan del 3,4 % al 0,1 %. Lo que queda es sobre todo contra rivales de 30 PV, que cualquier unidad derriba de un golpe.
Trazabilidad:  Especificación: okf/plan/PENDIENTES-exp-cartucho.md (P-18)
               Casos: TC-1361
               Código: packages/content/data/senda.json, apps/sim/src/asesino.ts (rama perfectday/exp-ola7)
Relacionadas:  [[DEC-085]], [[DEC-096]]
Estado:        vigente en la rama experimental; pendiente de que Miki la valide jugando
```

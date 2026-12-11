---
id: DEC-115
type: decision
title: "Motivo del fallo de un puzle"
status: vigente
tags: [decision, puzles, interfaz, nivel-media]
relations:
  traces_to: [PEND-EXP-CARTUCHO]
  implemented_by: [apps/client/src/game/puzzles/index.ts]
  related: [DEC-050, DEC-079]
---
# DEC-115 — Motivo del fallo de un puzle

```text
ID:            DEC-115
Fecha:         2026-12-09
Nivel:         media
Título:        Motivo del fallo de un puzle
Decisión:      El núcleo da el motivo del fallo (puzzleFailure) y el diálogo lo dice; los objetivos van por nombre de la unidad, nunca por código (B1/B2).
Razón:         A-23 y fleco (c) de la ola 3.1: el puzle fallaba sin decir por qué y citaba códigos internos.
Trazabilidad:  Especificación: okf/plan/PENDIENTES-exp-cartucho.md, okf/plan/ANALISIS-feedback-y-dano.md
               Casos: TC-1144..TC-1146
               Código: apps/client/src/game/puzzles/index.ts (rama perfectday/exp-ola4, integrada en perfectday/exp-cartucho)
Relacionadas:  [[DEC-050]], [[DEC-079]]
Estado:        vigente en la rama experimental; pendiente de que Miki la valide jugando
```

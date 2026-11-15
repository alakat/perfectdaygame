---
id: DEC-006
type: decision
title: "Conservar la línea de tiempo con pila de activación"
status: vigente
tags: [decision, reglas, nivel-alta]
relations:
  traces_to: [REQ-001, REQ-002, REQ-004, REQ-006, REQ-007, REQ-008]
  related: [DEC-009]
---

# DEC-006 — Conservar la línea de tiempo con pila de activación

```text
ID:            DEC-006
Fecha:         2026-11-07
Nivel:         alta
Título:        Conservar la línea de tiempo con pila de activación
Decisión:      Se conserva el modelo sin rondas: pila de activación ordenada por UT,
               coste en UT por acción y la iniciativa como reductor del coste
               (fórmula original). Se mantienen también el combate en dos fases, los
               apoyos posicionales, los ataques preparados y el contraataque sin
               cadena.
Razón:         Es la identidad del juego y lo que lo diferencia de un táctico por
               rondas. Funcionaba en el original. Su naturaleza por eventos encaja
               con un servidor autoritativo (cada suceso es un paso atómico).
Trazabilidad:  Especificación: okf/juego/ANA-002, ANA-004
               Requisitos/HU: REQ-001, REQ-002, REQ-004, REQ-006, REQ-007, REQ-008
               Código: (futuro) packages/rules-core
Relacionadas:  [[DEC-009]]
Estado:        vigente (aprobada por Miki el 2026-11-15)
```

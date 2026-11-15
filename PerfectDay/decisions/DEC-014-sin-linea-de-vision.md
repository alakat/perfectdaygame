---
id: DEC-014
type: decision
title: "Sin línea de visión ni bloqueo por terreno"
status: vigente
tags: [decision, reglas, nivel-media]
relations:
  traces_to: [REQ-005, REQ-050]
  related: [DEC-006, DEC-010]
---

# DEC-014 — Sin línea de visión ni bloqueo por terreno

```text
ID:            DEC-014
Fecha:         2026-11-07
Nivel:         media
Título:        Sin línea de visión ni bloqueo por terreno
Decisión:      Se mantiene el comportamiento original: los alcances ignoran el
               terreno y las unidades interpuestas. El terreno solo afecta al coste
               de movimiento. El esquema de terreno no modela la línea de visión en
               esta versión.
Razón:         Decisión de Miki (2026-11-07) entre activar (configurable por
               terreno), mantener desactivada o solo cobertura: prima la fidelidad al
               original y la simplicidad del MVP. Si se quiere más profundidad
               táctica tras jugarlo, se sustituirá esta decisión.
Trazabilidad:  Especificación: okf/juego/ANA-003
               Requisitos/HU: REQ-005, REQ-050
               Código: (futuro) packages/rules-core/reach
Relacionadas:  [[DEC-006]], [[DEC-010]]
Estado:        vigente (decidida o confirmada por Miki el 2026-11-07)
```

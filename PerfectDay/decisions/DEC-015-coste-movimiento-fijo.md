---
id: DEC-015
type: decision
title: "Coste de movimiento fijo"
status: vigente
tags: [decision, reglas, nivel-media]
relations:
  traces_to: [REQ-002, REQ-003, REQ-062]
  related: [DEC-006]
---

# DEC-015 — Coste de movimiento fijo

```text
ID:            DEC-015
Fecha:         2026-11-07
Nivel:         media
Título:        Coste de movimiento fijo
Decisión:      Mover cuesta siempre el coste base (10 UT antes de iniciativa),
               independientemente de las casillas recorridas, como en el original.
Razón:         Decisión de Miki (2026-11-07). Conserva el ritmo del original y
               simplifica la previsualización de la barra de coste en UT.
               Alternativas descartadas: proporcional a la distancia y por tramos;
               revisables tras el playtest del MVP.
Trazabilidad:  Especificación: okf/juego/ANA-002
               Requisitos/HU: REQ-002, REQ-003, REQ-062
               Código: (futuro) packages/rules-core/movement
Relacionadas:  [[DEC-006]]
Estado:        vigente (decidida o confirmada por Miki el 2026-11-07)
```

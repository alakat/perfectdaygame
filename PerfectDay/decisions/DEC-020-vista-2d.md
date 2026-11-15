---
id: DEC-020
type: decision
title: "Vista 2D: cenital en el MVP, isométrica después y nunca 3D"
status: vigente
tags: [decision, estrategia, presentacion, nivel-alta]
relations:
  traces_to: [REQ-060, REQ-065, REQ-070]
  related: [DEC-002, DEC-010, DEC-011, DEC-019]
---

# DEC-020 — Vista 2D: cenital en el MVP, isométrica después y nunca 3D

```text
ID:            DEC-020
Fecha:         2026-11-15
Nivel:         alta
Título:        Vista 2D: cenital en el MVP, isométrica después y nunca 3D
Decisión:      El juego es 2D y no tendrá versión 3D en ningún caso. El MVP usa vista
               cenital ortogonal con sprites sencillos (pixel art, DEC-019). La vista
               final objetivo es 2D isométrica y puede llegar después del MVP. Las
               reglas, el protocolo y los mapas trabajan siempre sobre la rejilla
               ortogonal lógica (DEC-010); la proyección isométrica es solo de
               presentación en el cliente.
Razón:         Decisión de Miki (2026-11-15) al aprobar DEC-011. Cerrar el 3D evita
               reabrir el motor jPCT o cambiar de pila; separar rejilla lógica y
               proyección permite pasar a isométrica sin tocar reglas, servidor ni
               mapas (Phaser 4 y Tiled soportan isométrico). Los sprites isométricos
               exigirán una segunda tanda de arte.
Trazabilidad:  Especificación: okf/plan/ESP-002, ESP-003
               Requisitos/HU: REQ-060, REQ-065, REQ-070
               Código: (futuro) apps/client (render del tablero)
Relacionadas:  [[DEC-002]], [[DEC-010]], [[DEC-011]], [[DEC-019]]
Estado:        vigente (aprobada por Miki el 2026-11-15)
```

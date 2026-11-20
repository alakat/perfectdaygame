---
id: DEC-071
type: decision
title: "La Senda: luz v2"
status: vigente
tags: [decision, roguelite, luz, nivel-media]
relations:
  traces_to: [ESP-010, REQ-075, REQ-076, HU-047, HU-049]
  implemented_by: [packages/content/data/senda.json, packages/senda/src/clock.ts, packages/senda/src/attrs.ts, packages/senda/src/rival.ts]
  related: [DEC-059, DEC-065]
---

# DEC-071 — La Senda: luz v2

```text
ID:            DEC-071
Fecha:         2026-11-20
Nivel:         media
Título:        La Senda: luz v2
Decisión:      Las cuatro franjas duran lo mismo y el crepúsculo ocupa medio día.
               Afinidad diurna y nocturna +2/−1, sin efecto en el crepúsculo;
               crepuscular +1 en el crepúsculo y −1 fuera; plantillas y apoyos
               rivales por luz en lugar del peso doble; botín nocturno +25 %; el
               duelo de luz se mide en élites y jefes. Modifica valores de DEC-059;
               su regla no cambia.
Razón:         Ventaja de luz medida: 1,3 puntos.
Trazabilidad:  Especificación: ESP-010 §2.5
               Requisitos/HU: REQ-075, REQ-076, HU-047, HU-049
               Código: packages/content/data/senda.json, packages/senda/src/clock.ts,
               packages/senda/src/attrs.ts, packages/senda/src/rival.ts
Relacionadas:  [[DEC-059]], [[DEC-065]]
Estado:        vigente (aprobada por Miki el 2026-11-20)
```

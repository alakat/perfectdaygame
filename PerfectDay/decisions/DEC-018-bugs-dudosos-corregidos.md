---
id: DEC-018
type: decision
title: "Corrección de BUG-012, BUG-019 y BUG-021"
status: vigente
tags: [decision, reglas, nivel-media]
relations:
  traces_to: [REQ-004, REQ-007, REQ-014, REQ-064]
  related: [DEC-007, DEC-008]
---

# DEC-018 — Corrección de BUG-012, BUG-019 y BUG-021

```text
ID:            DEC-018
Fecha:         2026-11-07
Nivel:         media
Título:        Corrección de BUG-012, BUG-019 y BUG-021
Decisión:      BUG-012: el alcance de un ataque preparado se mide desde la casilla
               ACTUAL del atacante. BUG-019: tablas de progresión propias y que sumen
               1 (mago corregido, asesino con tabla propia, nueva clase sanador para
               druida y curandero). BUG-021: daño y VIT enteros en escala ×100 (VIT 2
               = 200 PV), redondeo a entero al aplicar cada daño; la interfaz manda:
               muestra 121 y nunca 1,21; crítico y roce se informan.
Razón:         Decisión de Miki (2026-11-07). En BUG-012 Miki prefiere la corrección
               a conservar el comportamiento original (recomendación descartada). Los
               enteros además eliminan problemas de coma flotante y facilitan el
               determinismo.
Trazabilidad:  Especificación: okf/juego/ANA-011
               Requisitos/HU: REQ-004, REQ-007, REQ-014, REQ-064
               Código: (futuro) packages/rules-core, packages/content
Relacionadas:  [[DEC-007]], [[DEC-008]]
Estado:        vigente (decidida o confirmada por Miki el 2026-11-07)
```

---
id: DEC-005
type: decision
title: "Contenido 100 % data-driven con primitivas parametrizables"
status: vigente
tags: [decision, contenido, unidades, nivel-alta]
relations:
  traces_to: [REQ-020, REQ-021, REQ-022, REQ-005, REQ-009]
  related: [DEC-007, DEC-012]
---

# DEC-005 — Contenido 100 % data-driven con primitivas parametrizables

```text
ID:            DEC-005
Fecha:         2026-11-07
Nivel:         alta
Título:        Contenido 100 % data-driven con primitivas parametrizables
Decisión:      Todo el contenido, incluidas las clases de unidad, se define en un
               catálogo de datos validado por el esquema de contenido. El código solo
               implementa primitivas parametrizables (formas de alcance, fórmulas de
               impacto/daño con coeficientes, modificadores sobre cualquier atributo,
               efectos periódicos, condiciones de victoria). No hay clases por
               unidad, arma o estado.
Razón:         Crear unidades nuevas es requisito obligatorio. En el original, una
               clase de unidad nueva (enum MiniType), un alcance, una fórmula o un
               estado activo exigían Java y recompilar, y los errores de datos daban
               NPE o System.exit(0). Las funciones originales (simple/high/fire_ball)
               solo difieren en constantes, así que caben como parámetros.
Trazabilidad:  Especificación: okf/plan/ESP-004
               Requisitos/HU: REQ-020, REQ-021, REQ-022, REQ-005, REQ-009
               Código: (futuro) packages/content
Relacionadas:  [[DEC-007]], [[DEC-012]]
Estado:        vigente (aprobada por Miki el 2026-11-15)
```

---
id: DEC-024
type: decision
title: "Historias de usuario y casos de test generados"
status: vigente
tags: [decision, documentacion, calidad, nivel-media]
relations:
  traces_to: [REQ-072]
  related: [DEC-013, DEC-023, DEC-012]
---

# DEC-024 — Historias de usuario y casos de test generados

```text
ID:            DEC-024
Fecha:         2026-11-15
Nivel:         media
Título:        Historias de usuario y casos de test generados
Decisión:      Las HU de la iteración 1 (okf/hu/) y sus casos de test
               (TC-100..TC-299) se generan desde tools/gen_hu.py y no se editan a
               mano. Cada REQ de iteración 1 tiene al menos una HU y cada HU al menos
               un TC de camino feliz y uno de error; los TC quedan en borrador y
               pendientes de implementación hasta su fase. Hitos: REQ-012 en H1
               (T1.6b); REQ-041 se reparte entre H1 (IA en el simulador) y H3
               (partida contra IA); crear clases de unidad desde el editor queda en
               H4. HU-040 agrupa REQ-072..074.
Razón:         Igual que requisitos y decisiones (DEC-013): un generador garantiza
               plantillas correctas, cobertura completa y numeración estable,
               comprobadas por el validador (E10) y TC-008.
Trazabilidad:  Especificación: okf/hu/INDEX.md
               Requisitos/HU: REQ-072
               Código: tools/gen_hu.py, tools/validate_okf.py, tests/run_tests.py
Relacionadas:  [[DEC-013]], [[DEC-023]], [[DEC-012]]
Estado:        vigente (aprobada por Miki el 2026-11-15)
```

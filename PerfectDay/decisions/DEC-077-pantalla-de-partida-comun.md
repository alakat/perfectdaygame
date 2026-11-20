---
id: DEC-077
type: decision
title: "Pantalla de partida común rediseñada"
status: vigente
tags: [decision, interfaz, combate, nivel-alta]
relations:
  traces_to: [ESP-011, ESP-012, REQ-091, REQ-092, HU-060, HU-061]
  implemented_by: [apps/client/src/ui/MatchScreen.tsx, apps/client/src/ui/BoardView.tsx, apps/client/src/ui/combate, apps/client/src/board/Board.ts, apps/client/src/board/projection.ts, apps/client/src/game/timeline.ts]
  related: [DEC-042, DEC-048]
---

# DEC-077 — Pantalla de partida común rediseñada

```text
ID:            DEC-077
Fecha:         2026-11-20
Nivel:         alta
Título:        Pantalla de partida común rediseñada
Decisión:      La línea de tiempo horizontal sobre el tablero, el tablero centrado
               con marco y las capas de alcance con color, trama y borde se aplican a
               la pantalla de partida de todos los modos (práctica, hot-seat, reto
               diario, tutorial, puzles, en línea y La Senda). Modifica la
               presentación de DEC-042 y DEC-048 (sus reglas no cambian).
Razón:         La pantalla es compartida; mantener dos disposiciones duplicaría el
               coste y Miki pidió los cambios sobre el combate en general. Confirmada
               por Miki el 2026-11-20 para todas las partidas, normales y en línea.
Trazabilidad:  Especificación: ESP-011 §5.1; ESP-012 §4.5 (punto 1)
               Requisitos/HU: REQ-091, REQ-092, HU-060, HU-061
               Código: apps/client/src/ui/MatchScreen.tsx,
               apps/client/src/ui/BoardView.tsx, apps/client/src/ui/combate,
               apps/client/src/board/Board.ts, apps/client/src/board/projection.ts,
               apps/client/src/game/timeline.ts
Relacionadas:  [[DEC-042]], [[DEC-048]]
Estado:        vigente (aprobada por Miki el 2026-11-20)
```

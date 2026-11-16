---
id: DEC-028
type: decision
title: "IA heurística en paquete propio y simulador"
status: vigente
tags: [decision, arquitectura, ia, nivel-media]
relations:
  traces_to: [REQ-040, REQ-041, REQ-013]
  related: [DEC-003, DEC-009]
---

# DEC-028 — IA heurística en paquete propio y simulador

```text
ID:            DEC-028
Fecha:         2026-11-16
Nivel:         media
Título:        IA heurística en paquete propio y simulador
Decisión:      La IA vive en packages/ai (la reutilizarán el simulador y el bot del
               servidor en F3). Genera intenciones candidatas, descarta las que
               decide() rechaza y las puntúa con evaluadores sumables (atacar al
               enemigo con menos PV, curar al aliado más herido, dañar con hechizos,
               acercarse por el camino real con Dijkstra según el coste de terreno,
               tratando como infranqueable una casilla cuyo coste supera el MOV).
               simulate() corta como ATASCADA una partida que supera el límite de
               eventos y devuelve semilla, motivo y hash del registro. apps/sim es la
               CLI.
Razón:         La IA no puede hacer trampas porque solo propone intenciones que
               valida el núcleo (DEC-003). El acercamiento en línea recta del
               original dejaba partidas bloqueadas por rocas de coste 3 frente a
               unidades de MOV 2 (6 de 100 en la primera prueba); con Dijkstra,
               100/100 terminan. Los evaluadores permiten ampliar la IA (utility/MCTS
               en iteración 2) sin tocar el protocolo.
Trazabilidad:  Especificación: okf/plan/ESP-003 (T1.7)
               Requisitos/HU: REQ-040, REQ-041, REQ-013
               Código: packages/ai/src/index.ts, packages/ai/src/simulate.ts, apps/sim/src/main.ts
Relacionadas:  [[DEC-003]], [[DEC-009]]
Estado:        vigente (aprobada por Miki el 2026-11-15)
```

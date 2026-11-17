---
id: DEC-034
type: decision
title: "Reglas del lobby y de la preparación de partida"
status: vigente
tags: [decision, multijugador, reglas, nivel-media]
relations:
  traces_to: [REQ-031, REQ-032, REQ-033, REQ-034, REQ-037, REQ-040]
  related: [DEC-016, DEC-031, DEC-026]
---

# DEC-034 — Reglas del lobby y de la preparación de partida

```text
ID:            DEC-034
Fecha:         2026-11-16
Nivel:         media
Título:        Reglas del lobby y de la preparación de partida
Decisión:      Lobby: una sala única creada al arrancar, con salas públicas que
               esperan rival, jugadores conectados y chat (200 caracteres, máximo 5
               mensajes en 10 s). Preparación: el anfitrión acepta implícitamente y
               el invitado acepta o rechaza; solo el anfitrión elige mapa; tiempos
               límite por defecto LOBBY 600 s, INVITADO 60 s, EJERCITOS 180 s, MAPA
               60 s (al vencer se elige el mapa por defecto), DESPLIEGUE 120 s,
               LISTOS 60 s (al vencer empieza la partida); el resto de vencimientos y
               cualquier cancelación devuelven a ambos al lobby y cierran la sala.
               Ejército: coste por unidad redondeado al entero más cercano; reglas
               por defecto presupuesto 100, 2-8 unidades, como máximo un héroe (rango
               ≥ 5; no es obligatorio llevarlo), máximo 3 por clase. Despliegue
               automático determinista que prioriza el frente y el centro; el
               despliegue del rival se revela en LISTOS. Bot de IA dentro del
               servidor con su propio generador derivado de la semilla, sin acceso a
               las tiradas futuras.
Razón:         Huecos de REQ-031..034 que había que cerrar para implementar la
               máquina de estados. Propuestas por el agente de F3; revisadas y
               aprobadas por Miki el 2026-11-17 sin cambios, tras probarlas jugando
               en H3 (se aclara que el héroe es opcional, como ya aplicaba el
               código).
Trazabilidad:  Especificación: okf/plan/ESP-003 (T3.2, T3.3, T3.5)
               Requisitos/HU: REQ-031, REQ-032, REQ-033, REQ-034, REQ-037, REQ-040
               Código: apps/server/src/lobby/, apps/server/src/match/PrepSession.ts, apps/server/src/match/AiBot.ts, packages/protocol/src/army.ts
Relacionadas:  [[DEC-016]], [[DEC-031]], [[DEC-026]]
Estado:        vigente
```

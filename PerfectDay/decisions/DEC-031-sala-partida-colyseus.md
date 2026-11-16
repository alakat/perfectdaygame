---
id: DEC-031
type: decision
title: "Sala de partida: puerto, sesión, abandono, registro y resincronización"
status: vigente
tags: [decision, multijugador, nivel-media]
relations:
  traces_to: [REQ-030, REQ-035, REQ-036, REQ-039]
  related: [DEC-029, DEC-009, DEC-004]
---

# DEC-031 — Sala de partida: puerto, sesión, abandono, registro y resincronización

```text
ID:            DEC-031
Fecha:         2026-11-16
Nivel:         media
Título:        Sala de partida: puerto, sesión, abandono, registro y resincronización
Decisión:      Fastify y Colyseus comparten el puerto 2567 (Colyseus atiende
               /matchmake/* y el WebSocket). MatchSession es la lógica pura de la
               partida (testeable sin red) y MatchRoom solo el adaptador. Orden de
               validación: esquema/versión, partida, duplicado por seq (no se
               reaplica), estado de la sala, NO_ES_TU_UNIDAD, NO_ES_TU_TURNO y rules-
               core. El abandono (ventana de reconexión expirada o salida voluntaria
               en partida) es un evento de sala MatchAbandoned dentro del registro,
               con su reductor en packages/protocol (applyMatchEvents).
               Resincronización con fromSeq = primer evento que falta; instantánea si
               hay una posterior; reenvío del fin. Registro JSON por partida con
               escritura atómica (SQLite en F3); la repetición reejecuta las
               intenciones y compara evento a evento (CATALOGO_NO_DISPONIBLE,
               REGISTRO_CORRUPTO). Vertical slice: soldado + arquero por bando en el
               mapa 10×10. Nombre de jugador saneado y límite de 40 mensajes/s por
               cliente. En el cliente, la conexión sobrevive al doble montaje de
               React StrictMode y el token de reconexión se guarda en sessionStorage
               para volver tras recargar.
Razón:         Concreta DEC-029 y ESP-002 para el vertical slice. El abandono no es
               una regla de juego, por eso no entra en rules-core. Tomada por el
               agente de T2.2 y completada al integrar el cliente (StrictMode
               provocaba «room is locked»).
Trazabilidad:  Especificación: okf/plan/ESP-002 §5, ESP-005
               Requisitos/HU: REQ-030, REQ-035, REQ-036, REQ-039
               Código: apps/server/src/game-server.ts, apps/server/src/match/, packages/protocol/src/match-events.ts, apps/client/src/net/RemoteConnection.ts, apps/client/src/ui/App.tsx
Relacionadas:  [[DEC-029]], [[DEC-009]], [[DEC-004]]
Estado:        vigente (aprobada por Miki el 2026-11-15)
```

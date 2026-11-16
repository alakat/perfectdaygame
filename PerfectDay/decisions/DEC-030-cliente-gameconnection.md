---
id: DEC-030
type: decision
title: "Cliente con transporte intercambiable y tablero Phaser"
status: vigente
tags: [decision, arquitectura, cliente, nivel-media]
relations:
  traces_to: [REQ-060, REQ-061, REQ-064, REQ-070]
  related: [DEC-002, DEC-009, DEC-020, DEC-029]
---

# DEC-030 — Cliente con transporte intercambiable y tablero Phaser

```text
ID:            DEC-030
Fecha:         2026-11-16
Nivel:         media
Título:        Cliente con transporte intercambiable y tablero Phaser
Decisión:      La interfaz de partida solo conoce GameConnection (getState,
               subscribe, send con veredicto, close). LocalConnection ejecuta rules-
               core en el navegador (práctica contra la IA y hot-seat) comprobando el
               turno igual que el servidor; RemoteConnection habla con la sala
               Colyseus. La vista nunca calcula reglas: resaltados y objetivos salen
               de rules-core. Tablero Phaser 4.2.1 que solo redibuja cuando algo
               cambia, teselas y fichas generadas en código hasta el carril de arte,
               proyección cenital e isométrica intercambiables (?vista=iso, DEC-020)
               y Phaser cargado solo al empezar partida. Opciones de desarrollo por
               query string (modo, semilla en local, anim, ia, rechazar, ejercito,
               vista) y botones «Jugada de la IA» / «IA juega por mí» cuyas
               intenciones viajan por la conexión como cualquier otra.
Razón:         Permite desarrollar y testear la UI sin servidor y conectar después el
               servidor sin tocar la vista (T2.3 y T2.2 se hicieron en paralelo). Las
               opciones de desarrollo hacen los E2E deterministas y rápidos. Tomada
               por el agente de T2.3.
Trazabilidad:  Especificación: okf/plan/ESP-002 §cliente
               Requisitos/HU: REQ-060, REQ-061, REQ-064, REQ-070
               Código: apps/client/src/net/, apps/client/src/board/, apps/client/src/ui/
Relacionadas:  [[DEC-002]], [[DEC-009]], [[DEC-020]], [[DEC-029]]
Estado:        vigente (aprobada por Miki el 2026-11-15)
```

---
id: DEC-035
type: decision
title: "Cliente de F3: conexiones de lobby y preparación"
status: vigente
tags: [decision, arquitectura, cliente, nivel-media]
relations:
  traces_to: [REQ-031, REQ-032, REQ-033, REQ-034, REQ-036, REQ-037, REQ-062, REQ-063, REQ-064]
  related: [DEC-030, DEC-031, DEC-033]
---

# DEC-035 — Cliente de F3: conexiones de lobby y preparación

```text
ID:            DEC-035
Fecha:         2026-11-16
Nivel:         media
Título:        Cliente de F3: conexiones de lobby y preparación
Decisión:      El cliente habla con el lobby y la preparación mediante las interfaces
               LobbyConnection y PrepConnection, con implementación Colyseus y una
               falsa en memoria (?falso=1) para desarrollar y testear sin servidor.
               Al empezar la partida, RemoteConnection reutiliza la misma sala
               (attach). La vuelta tras recargar es una única reconexión compartida
               (el token de reconexión es de un solo uso y React StrictMode monta los
               efectos dos veces) y el registro de combate se reconstruye con el
               historial de eventos. El coste del ejército se previsualiza con el
               mismo módulo que usa el servidor (packages/protocol/src/army.ts). La
               entrada antigua de F2 (nombre sin cuenta) solo aparece si el servidor
               no expone /auth/providers. E2E con 2 workers y un reintento por la
               sensibilidad a la carga de los tests con Phaser.
Razón:         Permitió construir cliente y servidor en paralelo contra el contrato
               lobby.ts. Los fallos de reconexión (4003) y del registro vacío se
               detectaron en la integración con el servidor real.
Trazabilidad:  Especificación: okf/plan/ESP-003 (T3.4)
               Requisitos/HU: REQ-031, REQ-032, REQ-033, REQ-034, REQ-036, REQ-037, REQ-062, REQ-063, REQ-064
               Código: apps/client/src/net/, apps/client/src/ui/online/, apps/client/src/game/armyPreview.ts, tests/e2e/playwright.config.ts
Relacionadas:  [[DEC-030]], [[DEC-031]], [[DEC-033]]
Estado:        vigente (aprobada por Miki el 2026-11-15)
```

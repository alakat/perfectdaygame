---
id: DEC-004
type: decision
title: "Protocolo con esquema versionado"
status: vigente
tags: [decision, multijugador, seguridad, nivel-alta]
relations:
  traces_to: [REQ-035, REQ-071]
  related: [DEC-003]
---

# DEC-004 — Protocolo con esquema versionado

```text
ID:            DEC-004
Fecha:         2026-11-07
Nivel:         alta
Título:        Protocolo con esquema versionado
Decisión:      WebSocket con mensajes tipados validados por esquemas Zod compartidos:
               {v, matchId, seq, type, payload}. Las entidades viajan por ID.
               Prohibida la deserialización de objetos arbitrarios.
Razón:         XStream 1.3 deserializaba grafos de objetos enviados por el rival
               (ejecución remota de código) y acoplaba la red al modelo interno. Un
               esquema versionado permite validar, evolucionar y testear el protocolo
               con clientes falsos.
Trazabilidad:  Especificación: okf/plan/ESP-002
               Requisitos/HU: REQ-035, REQ-071
               Código: (futuro) packages/protocol
Relacionadas:  [[DEC-003]]
Estado:        vigente (aprobada por Miki el 2026-11-15)
```

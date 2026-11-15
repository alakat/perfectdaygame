---
id: REQ-035
type: requisito
title: "Protocolo versionado"
status: borrador
tags: [requisito, multijugador, prioridad-must, iteracion-1]
relations:
  related: [ANA-007, DEC-004]
---

# REQ-035 — Protocolo versionado

```text
ID:           REQ-035
Título:       Protocolo versionado
Descripción:  Cliente y servidor se comunican por WebSocket con mensajes tipados
              validados por esquema; cada mensaje lleva versión de protocolo,
              identificador de partida y número de secuencia.
Criterios:    - Esquemas compartidos (Zod) para intenciones, eventos y errores.
              - Los mensajes referencian entidades por ID, nunca por objetos
                serializados del motor.
              - Un mensaje con versión incompatible o malformado se rechaza sin
                afectar a la sala.
```

- **Prioridad (MoSCoW):** Must · **Iteración de desarrollo:** 1
- **Área:** Multijugador
- **En el juego original:** XML de XStream 1.3 (deserialización arbitraria, RCE) dentro de mensajes de chat XMPP.
- **Relacionado:** [[ANA-007]], [[DEC-004]]

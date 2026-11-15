---
id: REQ-037
type: requisito
title: "Chat"
status: borrador
tags: [requisito, multijugador, prioridad-should, iteracion-1]
relations:
  depends_on: [REQ-030]
  related: [ANA-007, ANA-008]
---

# REQ-037 — Chat

```text
ID:           REQ-037
Título:       Chat
Descripción:  Chat de texto en el lobby y dentro de cada partida, servido por el
              propio servidor.
Criterios:    - Mensajes de partida visibles solo para sus jugadores.
              - Límite de longitud y de frecuencia.
              - El chat no depende de servicios de terceros.
Dependencias: REQ-030
```

- **Prioridad (MoSCoW):** Should · **Iteración de desarrollo:** 1
- **Área:** Multijugador
- **En el juego original:** Chat 1:1 de Google Talk; no había chat dentro de la partida.
- **Relacionado:** [[ANA-007]], [[ANA-008]]

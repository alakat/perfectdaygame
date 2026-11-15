---
id: REQ-031
type: requisito
title: "Lobby y salas"
status: borrador
tags: [requisito, multijugador, prioridad-must, iteracion-1]
relations:
  depends_on: [REQ-030, REQ-038]
  related: [ANA-008]
---

# REQ-031 — Lobby y salas

```text
ID:           REQ-031
Título:       Lobby y salas
Descripción:  Los jugadores ven un lobby con salas abiertas, pueden crear una
              partida (pública o privada con código de invitación), unirse a una y
              ver quién está conectado.
Criterios:    - Crear sala pública o privada; unirse por lista o por código.
              - La lista de salas se actualiza en tiempo real.
              - Un jugador no puede estar en dos partidas activas a la vez.
Dependencias: REQ-030, REQ-038
```

- **Prioridad (MoSCoW):** Must · **Iteración de desarrollo:** 1
- **Área:** Multijugador
- **En el juego original:** El lobby era la lista de contactos de Gmail; solo se podía retar a un contacto.
- **Relacionado:** [[ANA-008]]

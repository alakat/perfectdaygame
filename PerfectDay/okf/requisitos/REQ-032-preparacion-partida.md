---
id: REQ-032
type: requisito
title: "Preparación de partida"
status: borrador
tags: [requisito, multijugador, prioridad-must, iteracion-1]
relations:
  depends_on: [REQ-030, REQ-031]
  related: [ANA-008, DEC-003]
---

# REQ-032 — Preparación de partida

```text
ID:           REQ-032
Título:       Preparación de partida
Descripción:  La preparación es una máquina de estados explícita en el servidor:
              LOBBY → INVITADO → ACEPTADO → EJÉRCITOS → MAPA → DESPLIEGUE → LISTOS →
              EN_PARTIDA → TERMINADA, con cancelación, rechazo y tiempo límite en
              cada estado.
Criterios:    - Cada transición la dispara un evento tipado; no hay invocación por
                reflexión.
              - Rechazo o cancelación devuelven a ambos jugadores al lobby (ninguno
                queda bloqueado).
              - Tiempo límite configurable por fase con resolución definida.
Dependencias: REQ-030, REQ-031
```

- **Prioridad (MoSCoW):** Must · **Iteración de desarrollo:** 1
- **Área:** Multijugador
- **En el juego original:** Autómata lineal por reflexión, sin cancelación ni timeout; el anfitrión quedaba bloqueado si el rival rechazaba.
- **Relacionado:** [[ANA-008]], [[DEC-003]]

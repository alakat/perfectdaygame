---
id: HU-029
type: hu
title: "Chatear en el lobby y en la partida"
status: borrador
tags: [hu, multijugador, hito-H3, iteracion-1]
relations:
  traces_to: [REQ-037]
  depends_on: [HU-025]
  related: [ANA-007]
---

# HU-029 — Chatear en el lobby y en la partida

```text
ID:           HU-029
Título:       Chatear en el lobby y en la partida
Actor:        Jugador
Acción:       envía mensajes de chat en el lobby y dentro de su partida
Beneficio:    comunicarse con otros jugadores sin depender de servicios de terceros
Descripción:  El propio servidor sirve un chat de texto en el lobby y otro por
              partida. Los mensajes de partida solo los ven sus jugadores. Hay
              límite de longitud y de frecuencia.
Escenario:    Durante la partida Ana escribe 'buena jugada' y Bruno lo lee; un
              tercer jugador en el lobby no lo ve.
Happy Path:   Los mensajes llegan en orden a los destinatarios correctos.
Errores:      Un mensaje demasiado largo o un exceso de frecuencia se rechaza con
              aviso al emisor sin afectar a la sala.
Criterios:    - Mensajes de partida visibles solo para sus jugadores.
              - Límite de longitud y de frecuencia.
              - Sin servicios de terceros.
Dependencias: Mandatory: HU-025
              Weak: —
```

- **Hito:** H3 — Alfa jugable (fase F3 de [[ESP-003]])
- **Épica:** Multijugador
- **Requisitos:** [[REQ-037]]
- **Casos de test:** [[TC-158]] (camino feliz, e2e) · [[TC-159]] (camino de error, integracion)
- **Relacionado:** [[ANA-007]]

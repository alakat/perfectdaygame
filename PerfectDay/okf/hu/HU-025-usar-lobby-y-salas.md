---
id: HU-025
type: hu
title: "Usar el lobby y las salas"
status: borrador
tags: [hu, multijugador, hito-H3, iteracion-1]
relations:
  traces_to: [REQ-031]
  depends_on: [HU-021, HU-024]
  related: [ANA-008]
---

# HU-025 — Usar el lobby y las salas

```text
ID:           HU-025
Título:       Usar el lobby y las salas
Actor:        Jugador
Acción:       ve el lobby con las salas abiertas, crea una sala pública o privada y
              se une a una
Beneficio:    encontrar rival de forma sencilla o jugar con un amigo concreto
Descripción:  El lobby muestra en tiempo real las salas abiertas y los jugadores
              conectados. Un jugador crea una sala pública o privada (con código de
              invitación) y otro se une desde la lista o con el código. Un jugador
              no puede estar en dos partidas activas a la vez.
Escenario:    Ana crea una sala privada y comparte el código con Bruno, que se une.
Happy Path:   La sala aparece o desaparece de la lista en tiempo real; con el
              código, Bruno entra en la sala privada de Ana.
Errores:      Un código inválido, una sala llena o intentar unirse estando ya en una
              partida activa se rechazan con mensaje claro.
Criterios:    - Crear sala pública o privada; unirse por lista o por código.
              - Lista de salas en tiempo real.
              - Un jugador no está en dos partidas activas.
Dependencias: Mandatory: HU-021, HU-024
              Weak: —
```

- **Hito:** H3 — Alfa jugable (fase F3 de [[ESP-003]])
- **Épica:** Multijugador
- **Requisitos:** [[REQ-031]]
- **Casos de test:** [[TC-150]] (camino feliz, e2e) · [[TC-151]] (camino de error, integracion)
- **Relacionado:** [[ANA-008]]

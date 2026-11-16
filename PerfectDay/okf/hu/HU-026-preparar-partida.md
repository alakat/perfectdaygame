---
id: HU-026
type: hu
title: "Preparar la partida hasta empezar"
status: borrador
tags: [hu, multijugador, hito-H3, iteracion-1]
relations:
  traces_to: [REQ-032]
  depends_on: [HU-025]
  related: [DEC-003, ESP-002]
---

# HU-026 — Preparar la partida hasta empezar

```text
ID:           HU-026
Título:       Preparar la partida hasta empezar
Actor:        Jugador
Acción:       recorre la preparación de partida (invitación, ejércitos, mapa,
              despliegue, listos) pudiendo cancelar o rechazar
Beneficio:    llegar a la partida sin quedarse bloqueado si el rival abandona o
              tarda
Descripción:  La preparación de partida es una máquina de estados explícita en el
              servidor (LOBBY → INVITADO → ACEPTADO → EJÉRCITOS → MAPA → DESPLIEGUE
              → LISTOS → EN_PARTIDA → TERMINADA) disparada por eventos tipados, con
              cancelación, rechazo y tiempo límite configurable en cada fase.
Escenario:    Ana invita a Bruno, este acepta y ambos avanzan hasta LISTOS.
Happy Path:   Cada transición la provoca un mensaje tipado (Invite, Accept,
              SubmitArmy, MapAssigned, SubmitDeployment, Ready) y ambos clientes ven
              la fase actual.
Errores:      Un rechazo, una cancelación o un tiempo límite agotado devuelven a
              ambos jugadores al lobby; ningún jugador queda bloqueado; un mensaje
              fuera de fase se rechaza.
Criterios:    - Transiciones disparadas por eventos tipados (sin reflexión).
              - Rechazo o cancelación devuelven a ambos al lobby.
              - Tiempo límite configurable por fase con resolución definida.
Dependencias: Mandatory: HU-025
              Weak: —
```

- **Hito:** H3 — Alfa jugable (fase F3 de [[ESP-003]])
- **Épica:** Multijugador
- **Requisitos:** [[REQ-032]]
- **Casos de test:** [[TC-152]] (camino feliz, integracion) · [[TC-153]] (camino de error, integracion)
- **Relacionado:** [[DEC-003]], [[ESP-002]]

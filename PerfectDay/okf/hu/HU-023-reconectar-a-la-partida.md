---
id: HU-023
type: hu
title: "Reconectar a una partida en curso"
status: borrador
tags: [hu, multijugador, hito-H2, iteracion-1]
relations:
  traces_to: [REQ-036]
  depends_on: [HU-021, HU-022]
  related: [ESP-002]
---

# HU-023 — Reconectar a una partida en curso

```text
ID:           HU-023
Título:       Reconectar a una partida en curso
Actor:        Jugador
Acción:       vuelve a la partida tras perder la conexión
Beneficio:    no perder una partida por un corte de red
Descripción:  El servidor detecta desconexiones por heartbeat, marca al jugador como
              desconectado (visible para el rival) y mantiene la partida durante una
              ventana de reconexión configurable (p. ej. 120 s). Al reconectar con
              matchId, token y lastSeq recibe la instantánea más reciente y los
              eventos posteriores.
Escenario:    A mitad de partida se cierra el navegador de un jugador y lo vuelve a
              abrir antes de que expire la ventana.
Happy Path:   El jugador reconecta al punto exacto: mismo estado que el rival, y la
              partida continúa.
Errores:      Si la ventana expira, se aplica la política configurada (derrota por
              abandono por defecto) y ambos reciben PartidaTerminada con motivo
              abandono.
Criterios:    - Heartbeat y estado 'desconectado' visible para el rival.
              - Reconexión con instantánea + eventos posteriores dentro de la
                ventana.
              - Al expirar: política configurable (derrota por abandono por
                defecto).
Dependencias: Mandatory: HU-021, HU-022
              Weak: —
```

- **Hito:** H2 — Vertical slice (fase F2 de [[ESP-003]])
- **Épica:** Multijugador
- **Requisitos:** [[REQ-036]]
- **Casos de test:** [[TC-146]] (camino feliz, e2e) · [[TC-147]] (camino de error, integracion)
- **Relacionado:** [[ESP-002]]

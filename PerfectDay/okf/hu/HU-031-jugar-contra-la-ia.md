---
id: HU-031
type: hu
title: "Jugar una partida contra la IA"
status: borrador
tags: [hu, unjugador, hito-H3, iteracion-1]
relations:
  traces_to: [REQ-040, REQ-041]
  depends_on: [HU-021, HU-026, HU-030]
  related: [DEC-003, ESP-002]
---

# HU-031 — Jugar una partida contra la IA

```text
ID:           HU-031
Título:       Jugar una partida contra la IA
Actor:        Jugador
Acción:       inicia una partida contra la IA desde el lobby
Beneficio:    jugar cuando no hay rival humano disponible
Descripción:  La partida contra la IA usa el mismo servidor autoritativo, protocolo
              y preparación de partida; la IA es un cliente más que envía
              intenciones con los mismos tiempos límite que un humano y nunca muta
              el estado directamente.
Escenario:    Ana elige 'Jugar contra la IA', compone su ejército, despliega y
              juega.
Happy Path:   La IA envía intenciones válidas en su turno y la partida termina con
              PartidaTerminada como cualquier 1v1.
Errores:      Si la IA no responde dentro del tiempo límite se aplica la misma
              política que a un humano; una intención inválida de la IA se rechaza
              igual que la de cualquier cliente.
Criterios:    - No existe ruta de código separada para un jugador.
              - La IA no muta el estado directamente.
              - La IA respeta los mismos tiempos límite que un humano.
Dependencias: Mandatory: HU-021, HU-026, HU-030
              Weak: —
```

- **Hito:** H3 — Alfa jugable (fase F3 de [[ESP-003]])
- **Épica:** Un jugador e IA
- **Requisitos:** [[REQ-040]], [[REQ-041]]
- **Casos de test:** [[TC-162]] (camino feliz, e2e) · [[TC-163]] (camino de error, integracion)
- **Relacionado:** [[DEC-003]], [[ESP-002]]

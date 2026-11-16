---
id: HU-032
type: hu
title: "Ver la pila de activación"
status: borrador
tags: [hu, interfaz, hito-H2, iteracion-1]
relations:
  traces_to: [REQ-061]
  depends_on: [HU-001, HU-033]
  related: [ANA-009]
---

# HU-032 — Ver la pila de activación

```text
ID:           HU-032
Título:       Ver la pila de activación
Actor:        Jugador
Acción:       consulta los próximos sucesos de la pila de activación en pantalla
Beneficio:    planificar sabiendo quién actuará a continuación y cuándo
Descripción:  La interfaz muestra al menos los 5 próximos sucesos de la pila de
              activación con icono, nombre y UT, distinguiendo activaciones, ataques
              preparados y ticks de estado alterado. Al pasar el ratón se resalta la
              unidad en el tablero.
Escenario:    Durante la partida el jugador mira la pila y pasa el ratón sobre la
              tercera entrada.
Happy Path:   La pila se actualiza tras cada evento y el hover resalta la unidad
              correspondiente.
Errores:      Si la pila tiene menos de 5 sucesos se muestran los que haya; los
              sucesos de una unidad muerta desaparecen de la vista con el evento
              correspondiente.
Criterios:    - Se actualiza tras cada evento.
              - Distingue activaciones, ataques preparados y ticks.
              - Hover resalta la unidad en el tablero.
Dependencias: Mandatory: HU-001, HU-033
              Weak: —
```

- **Hito:** H2 — Vertical slice (fase F2 de [[ESP-003]])
- **Épica:** Interfaz de partida
- **Requisitos:** [[REQ-061]]
- **Casos de test:** [[TC-164]] (camino feliz, e2e) · [[TC-165]] (camino de error, e2e)
- **Relacionado:** [[ANA-009]]

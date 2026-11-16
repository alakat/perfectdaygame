---
id: HU-022
type: hu
title: "Repetir una partida desde su registro de eventos"
status: borrador
tags: [hu, multijugador, hito-H2, iteracion-1]
relations:
  traces_to: [REQ-039]
  depends_on: [HU-003, HU-021]
  related: [DEC-009, ESP-002]
---

# HU-022 — Repetir una partida desde su registro de eventos

```text
ID:           HU-022
Título:       Repetir una partida desde su registro de eventos
Actor:        Jugador
Acción:       reproduce paso a paso una partida terminada a partir de su registro de
              eventos de partida
Beneficio:    revisar jugadas y auditar resultados
Descripción:  Cada partida guarda semilla, versión y hash del catálogo, intenciones
              aceptadas y eventos de dominio. Reproducir las intenciones sobre el
              núcleo de reglas con la misma semilla da el mismo estado final. El
              registro es independiente de la proyección de estado. Un visor básico
              permite avanzar paso a paso.
Escenario:    Al terminar una partida, el jugador abre el visor de repetición y
              avanza evento a evento.
Happy Path:   La repetición reproduce exactamente los eventos y el estado final de
              la partida original.
Errores:      Si la versión del catálogo del registro no está disponible o el
              registro está corrupto, el visor muestra un error claro y no reproduce
              un estado distinto.
Criterios:    - Reproducir el registro da el mismo estado final (test de
                determinismo en CI).
              - El registro no depende de la proyección de estado de red.
              - Visor de repetición básico paso a paso.
Dependencias: Mandatory: HU-003, HU-021
              Weak: —
```

- **Hito:** H2 — Vertical slice (fase F2 de [[ESP-003]])
- **Épica:** Multijugador
- **Requisitos:** [[REQ-039]]
- **Casos de test:** [[TC-144]] (camino feliz, integracion) · [[TC-145]] (camino de error, integracion)
- **Relacionado:** [[DEC-009]], [[ESP-002]]

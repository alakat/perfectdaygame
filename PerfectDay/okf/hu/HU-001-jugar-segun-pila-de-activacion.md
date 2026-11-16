---
id: HU-001
type: hu
title: "Jugar según la pila de activación"
status: borrador
tags: [hu, reglas, hito-H1, iteracion-1]
relations:
  traces_to: [REQ-001]
  related: [DEC-006, DEC-009, ESP-002]
---

# HU-001 — Jugar según la pila de activación

```text
ID:           HU-001
Título:       Jugar según la pila de activación
Actor:        Jugador
Acción:       activa sus unidades en el orden que marca la pila de activación, sin
              rondas fijas
Beneficio:    que las unidades rápidas actúen más a menudo y el ritmo de la partida
              sea el del juego original
Descripción:  El núcleo de reglas mantiene una pila de activación de sucesos
              ordenados por UT (activaciones, ataques preparados, ticks y fin de
              estados alterados). En cada paso se procesa el suceso de menor UT y,
              si es una activación, el jugador propietario mueve su unidad. Al morir
              una unidad se retiran todos sus sucesos.
Escenario:    Partida 1v1 con varias unidades por bando; el servidor autoritativo
              anuncia qué suceso procesa y el jugador activo actúa con su unidad.
Happy Path:   Los sucesos se extraen en orden ascendente de UT con desempate estable
              por secuencia de inserción; la unidad activa coincide con la
              anunciada; al terminar su activación se reprograma en tiempo actual +
              coste del turno.
Errores:      Si un cliente intenta actuar con una unidad que no es la activa, la
              intención se rechaza con código de error y el estado no cambia. Si una
              unidad muere, sus activaciones y ataques preparados desaparecen de la
              pila y nunca se procesan.
Criterios:    - Orden ascendente por (UT, secuencia de inserción) en todos los casos
                de empate.
              - Cada suceso tiene identificador estable y el servidor anuncia cuál
                se procesa.
              - La muerte de una unidad elimina de la pila todos sus sucesos.
              - Misma semilla e intenciones producen el mismo orden de sucesos.
Dependencias: Mandatory: —
              Weak: —
```

- **Hito:** H1 — Simulación determinista (fase F1 de [[ESP-003]])
- **Épica:** Núcleo de reglas
- **Requisitos:** [[REQ-001]]
- **Casos de test:** [[TC-100]] (camino feliz, unitario) · [[TC-101]] (camino de error, unitario)
- **Relacionado:** [[DEC-006]], [[DEC-009]], [[ESP-002]]

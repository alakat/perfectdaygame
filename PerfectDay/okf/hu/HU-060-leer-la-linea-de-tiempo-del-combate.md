---
id: HU-060
type: hu
title: "Leer la línea de tiempo del combate"
status: borrador
tags: [hu, unjugador, hito-S2, iteracion-2]
relations:
  traces_to: [REQ-091]
  depends_on: [HU-043]
  related: [HU-063, ESP-011, ESP-012]
---

# HU-060 — Leer la línea de tiempo del combate

```text
ID:           HU-060
Título:       Leer la línea de tiempo del combate
Actor:        Jugador
Acción:       Consulta encima del tablero quién actúa, en qué orden y cuándo impacta
              cada ataque preparado
Beneficio:    Decidir su activación sabiendo qué pasará antes y después
Descripción:  Durante una batalla el jugador ve una línea de tiempo horizontal
              encima del tablero con los retratos de las unidades en la UT de su
              próxima activación, numerados por orden, y los ataques preparados como
              bandas que acaban en su impacto.
Escenario:    Batalla de La Senda con varias unidades por bando y un rival que
              prepara un ataque contra una unidad de la compañía.
Happy Path:   El jugador mira la línea de tiempo, ve que el impacto rival llega
              después de dos activaciones suyas, pasa por el retrato para saber a
              quién golpea y qué lo anula, y mueve a la unidad amenazada fuera del
              alcance.
Errores:      Si hay más activaciones de las que caben, las lejanas se agrupan en
              «más tarde» con su UT; si dos unidades coinciden en la misma UT se
              muestran una al lado de otra dentro de un corchete que las agrupa.
Criterios:    - La línea de tiempo está encima del tablero y es horizontal
              - El orden numerado coincide con el orden real de actuación
              - El eje se rotula en UT relativas a «ahora»
              - Las unidades que coinciden en una UT se ven todas, sin apilarse, y
                agrupadas por un corchete
              - Un ataque preparado se distingue de una activación normal sin leer
                texto
              - El tooltip de un ataque preparado dice inicio, impacto, objetivo y
                condiciones de anulación
              - Pasar por una acción enseña dónde quedaría la unidad activa
Dependencias: Mandatory: HU-043
              Weak: HU-063
```

- **Hito:** S2 — La Senda v2 (fase R1 a R3 de [[ESP-012]])
- **Épica:** Un jugador e IA
- **Requisitos:** [[REQ-091]]
- **Casos de test:** TC-580..TC-829, escritos por los carriles de [[ESP-012]] §6.5
- **Relacionado:** [[HU-063]], [[ESP-011]], [[ESP-012]]

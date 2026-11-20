---
id: HU-065
type: hu
title: "Leer el tiempo de la senda en la cabecera"
status: borrador
tags: [hu, unjugador, hito-S2, iteracion-2]
relations:
  traces_to: [REQ-095]
  depends_on: [HU-046]
  related: [HU-047, ESP-011, ESP-012]
---

# HU-065 — Leer el tiempo de la senda en la cabecera

```text
ID:           HU-065
Título:       Leer el tiempo de la senda en la cabecera
Actor:        Jugador
Acción:       Consulta en la cabecera el día, la franja, el tramo, el plazo, las
              provisiones y las plazas de despliegue
Beneficio:    Planear marchas y descansos sin hacer cuentas de horas
Descripción:  La cabecera dibuja las cuatro franjas del día y los diez tramos de la
              franja actual, marca el tramo en curso y el plazo, y enseña la vela de
              la vigilia, provisiones, plazas, el modo y las reliquias.
Escenario:    El jugador está en el mapa y duda entre dos caminos.
Happy Path:   Selecciona una parada, ve en la cabecera que llegaría en el último
              tramo del ocaso del día 2 y que quedarían 61 tramos de plazo, y
              marcha.
Errores:      Con el plazo vencido la cabecera lo dice y explica los refuerzos; sin
              reliquias la zona lo indica.
Criterios:    - No aparecen horas ni minutos
              - La franja y el tramo actuales y el plazo se identifican sin leer
                texto
              - El tramo o la franja de llegada se marca al previsualizar
              - Los tramos gastados de la franja actual se distinguen de los que
                quedan
Dependencias: Mandatory: HU-046
              Weak: HU-047
```

- **Hito:** S2 — La Senda v2 (fase R1 a R3 de [[ESP-012]])
- **Épica:** Un jugador e IA
- **Requisitos:** [[REQ-095]]
- **Casos de test:** TC-580..TC-829, escritos por los carriles de [[ESP-012]] §6.5
- **Relacionado:** [[HU-047]], [[ESP-011]], [[ESP-012]]

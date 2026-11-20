---
id: HU-042
type: hu
title: "Recorrer el mapa de la senda"
status: borrador
tags: [hu, unjugador, hito-S, iteracion-2]
relations:
  traces_to: [REQ-075]
  depends_on: [HU-041]
  related: [ESP-008, ESP-009]
---

# HU-042 — Recorrer el mapa de la senda

```text
ID:           HU-042
Título:       Recorrer el mapa de la senda
Actor:        Jugador
Acción:       elige la siguiente parada entre las conectadas con la actual
Beneficio:    planificar la ruta según el estado de su compañía, el tramo y la luz
              de llegada
Descripción:  El mapa del acto muestra todas las paradas, su tipo y los caminos.
              Solo se pueden elegir las paradas conectadas con la última visitada.
Escenario:    Ana ve que el camino de arriba pasa por una élite y el de abajo por un
              mercado.
Happy Path:   Al elegir una parada válida se abre su pantalla (batalla, campamento,
              mercado o encrucijada) y la parada queda marcada como visitada.
Errores:      Una parada no conectada no se puede elegir y explica por qué.
Criterios:    - Se ven el tipo de cada parada, los caminos de todo el acto y los
                tramos de cada marcha.
              - Cada parada conectada muestra el tramo y la luz con los que se
                llegaría.
              - Solo son elegibles las paradas conectadas.
              - El mapa cumple las reglas del generador (§5.2 de ESP-008).
Dependencias: Mandatory: HU-041
              Weak: —
```

- **Hito:** S — La Senda (fase R1 a R3 de [[ESP-009]])
- **Épica:** Un jugador e IA
- **Requisitos:** [[REQ-075]]
- **Casos de test:** TC-440..TC-579, escritos por los carriles de [[ESP-009]] §7
- **Relacionado:** [[ESP-008]], [[ESP-009]]

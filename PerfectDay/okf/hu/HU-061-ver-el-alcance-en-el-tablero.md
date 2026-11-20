---
id: HU-061
type: hu
title: "Ver el alcance en el tablero"
status: borrador
tags: [hu, unjugador, hito-S2, iteracion-2]
relations:
  traces_to: [REQ-092]
  depends_on: [HU-043]
  related: [ESP-011, ESP-012]
---

# HU-061 — Ver el alcance en el tablero

```text
ID:           HU-061
Título:       Ver el alcance en el tablero
Actor:        Jugador
Acción:       Distingue de un vistazo adónde puede mover, adónde alcanza su arma y a
              quién puede golpear
Beneficio:    No equivocarse de casilla ni de objetivo
Descripción:  El tablero, centrado y con marco, pinta el movimiento, el alcance de
              ataque y los objetivos con color, trama y borde distintos, con una
              leyenda a la vista.
Escenario:    Turno del jugador con una unidad que puede mover y atacar.
Happy Path:   El jugador pulsa «Mover» y ve la zona azul con puntos; pulsa su arma y
              ve la zona naranja rayada y la retícula sobre el rival alcanzable;
              ataca.
Errores:      Sin casillas alcanzables o sin objetivos, la acción aparece apagada
              con el motivo; con la zona de peligro activa, las capas se superponen
              sin taparse.
Criterios:    - Movimiento y ataque se distinguen también en escala de grises
              - Los objetivos válidos llevan retícula
              - El tablero está centrado y enmarcado
              - La leyenda del tablero es visible sin abrir nada
Dependencias: Mandatory: HU-043
              Weak: —
```

- **Hito:** S2 — La Senda v2 (fase R1 a R3 de [[ESP-012]])
- **Épica:** Un jugador e IA
- **Requisitos:** [[REQ-092]]
- **Casos de test:** TC-580..TC-829, escritos por los carriles de [[ESP-012]] §6.5
- **Relacionado:** [[ESP-011]], [[ESP-012]]

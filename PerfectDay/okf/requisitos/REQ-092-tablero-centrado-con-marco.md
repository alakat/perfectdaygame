---
id: REQ-092
type: requisito
title: "Tablero centrado, con marco y alcance diferenciado"
status: borrador
tags: [requisito, unjugador, prioridad-should, iteracion-2]
relations:
  depends_on: [REQ-075]
  related: [ESP-010, ESP-011, ESP-012, DEC-077]
---

# REQ-092 — Tablero centrado, con marco y alcance diferenciado

```text
ID:           REQ-092
Título:       Tablero centrado, con marco y alcance diferenciado
Descripción:  El tablero de combate debe mostrarse centrado y enmarcado, y las capas
              de movimiento, alcance de ataque, objetivo y zona de peligro deben
              distinguirse por color, trama y borde.
Criterios:    - El tablero queda centrado horizontalmente en la pantalla de partida
                a 1440 px y a 1200 px de ancho
              - El tablero tiene un marco visible cuyo filete indica la luz de la
                batalla
              - Movimiento y alcance de ataque usan colores, tramas y bordes
                distintos, y siguen distinguiéndose en una captura en escala de
                grises
              - La capa de alcance tiene una opacidad de relleno de al menos el 35 %
                y un borde con contraste de 3:1 sobre cualquier terreno
              - La leyenda del tablero está a la vista durante la partida
Dependencias: REQ-075
```

- **Prioridad (MoSCoW):** Should · **Iteración de desarrollo:** 2
- **Área:** Un jugador e IA
- **En el juego original:** No existía en el juego original.
- **Relacionado:** [[ESP-010]], [[ESP-011]], [[ESP-012]], [[DEC-077]]

---
id: REQ-091
type: requisito
title: "Línea de tiempo de combate horizontal"
status: borrador
tags: [requisito, unjugador, prioridad-should, iteracion-2]
relations:
  depends_on: [REQ-075]
  related: [ESP-010, ESP-011, ESP-012, DEC-077]
---

# REQ-091 — Línea de tiempo de combate horizontal

```text
ID:           REQ-091
Título:       Línea de tiempo de combate horizontal
Descripción:  La pantalla de partida debe mostrar las activaciones pendientes en una
              línea de tiempo horizontal situada encima del tablero, con el orden de
              actuación y los ataques preparados diferenciados.
Criterios:    - La línea de tiempo está encima del tablero, alineada con él y con su
                mismo ancho
              - Cada activación pendiente es el retrato de su unidad en su UT, con
                su número de orden; compañía y rival van en carriles distintos
              - Un ataque preparado se dibuja como una banda desde el inicio de la
                preparación hasta la UT del impacto, con el objetivo indicado
              - Al pasar por una acción se muestra dónde quedaría la siguiente
                activación de la unidad activa y, si procede, la banda hasta el
                impacto
              - El orden mostrado coincide con el de la pila de activación del
                núcleo en todos los estados de las partidas de prueba
Dependencias: REQ-075
```

- **Prioridad (MoSCoW):** Should · **Iteración de desarrollo:** 2
- **Área:** Un jugador e IA
- **En el juego original:** No existía en el juego original.
- **Relacionado:** [[ESP-010]], [[ESP-011]], [[ESP-012]], [[DEC-077]]

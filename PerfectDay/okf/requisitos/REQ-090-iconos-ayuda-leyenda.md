---
id: REQ-090
type: requisito
title: "Iconos con ayuda y leyenda"
status: borrador
tags: [requisito, unjugador, prioridad-should, iteracion-2]
relations:
  depends_on: [REQ-075]
  related: [ESP-010, ESP-011, ESP-012, DEC-075, DEC-076]
---

# REQ-090 — Iconos con ayuda y leyenda

```text
ID:           REQ-090
Título:       Iconos con ayuda y leyenda
Descripción:  El cliente debe representar cada atributo, recurso, estado, franja,
              acción y tipo de parada de La Senda con un icono único de la
              biblioteca de arte, con un texto de ayuda accesible y una leyenda que
              los reúne.
Criterios:    - Cada concepto del inventario de ESP-011 §4 tiene un id ui.* en la
                biblioteca y se pinta con el mismo icono en todas las pantallas
              - Pasar el ratón o enfocar un icono con valor muestra su nombre y para
                qué sirve
              - La leyenda se abre con el botón «?» y con la tecla H desde cualquier
                pantalla de La Senda y se cierra con Escape
              - Ningún icono de la interfaz es un carácter de texto ni un emoji
              - Toda unidad que aparece en La Senda se pinta con sprite
Dependencias: REQ-075
```

- **Prioridad (MoSCoW):** Should · **Iteración de desarrollo:** 2
- **Área:** Un jugador e IA
- **En el juego original:** No existía en el juego original.
- **Relacionado:** [[ESP-010]], [[ESP-011]], [[ESP-012]], [[DEC-075]], [[DEC-076]]

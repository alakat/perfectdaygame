---
id: REQ-096
type: requisito
title: "Inventario de reliquias, pactos y maldiciones"
status: borrador
tags: [requisito, unjugador, prioridad-should, iteracion-2]
relations:
  depends_on: [REQ-090]
  related: [ESP-010, ESP-011, ESP-012, DEC-078]
---

# REQ-096 — Inventario de reliquias, pactos y maldiciones

```text
ID:           REQ-096
Título:       Inventario de reliquias, pactos y maldiciones
Descripción:  El cliente debe permitir consultar en cualquier momento qué reliquias,
              pactos y maldiciones existen, cuáles lleva la compañía y qué hace cada
              una.
Criterios:    - El inventario se abre desde la cabecera en cualquier pantalla de La
                Senda, también en combate
              - Muestra todas las entradas de senda.json agrupadas por clase y
                distingue las que lleva la compañía, las descubiertas y las sin
                descubrir
              - De una entrada sin descubrir solo se muestra la silueta de su clase
              - Una entrada vista en cualquier senda queda descubierta para siempre
              - El detalle de una entrada muestra su efecto, a qué unidades de la
                compañía afecta en ese momento y cómo se obtiene o se quita
              - La clase se distingue por la forma de la ficha además del color
Dependencias: REQ-090
```

- **Prioridad (MoSCoW):** Should · **Iteración de desarrollo:** 2
- **Área:** Un jugador e IA
- **En el juego original:** No existía en el juego original.
- **Relacionado:** [[ESP-010]], [[ESP-011]], [[ESP-012]], [[DEC-078]]

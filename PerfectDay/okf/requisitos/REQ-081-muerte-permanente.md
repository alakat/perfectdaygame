---
id: REQ-081
type: requisito
title: "Modo de muerte permanente"
status: borrador
tags: [requisito, unjugador, prioridad-should, iteracion-2]
relations:
  depends_on: [REQ-075]
  related: [ESP-010, ESP-011, ESP-012, DEC-080, DEC-056]
---

# REQ-081 — Modo de muerte permanente

```text
ID:           REQ-081
Título:       Modo de muerte permanente
Descripción:  Al empezar una senda el jugador elige si juega con muerte permanente,
              que viene activada. Con ella, la unidad que cae en combate muere y no
              vuelve en esa senda; sin ella se aplican las caídas y cicatrices.
              Perder una batalla termina la senda en los dos modos.
Criterios:    - El modo se elige al crear la senda, viene activado y no cambia
                durante la senda.
              - Con muerte permanente, una unidad cuyos PV llegan a 0 en una batalla
                ganada sale de la compañía y queda registrada como muerta, con su
                parada.
              - Sin muerte permanente, la unidad que cae vuelve con una fracción de
                sus PV y, si entró malherida, recibe una cicatriz; la tercera es la
                muerte.
              - En los dos modos, perder una batalla (o un asalto) termina la senda.
              - La plaza de despliegue de una unidad muerta se conserva.
              - Con muerte permanente el campamento ofrece un recluta y el mercado
                al menos dos.
              - El modo se ve en el inicio, la cabecera, la pantalla previa a la
                batalla, el fin de la senda, la crónica y el texto para compartir.
              - El modo se guarda con la senda y multiplica la puntuación por un
                valor en datos.
              - El simulador mide los indicadores en los dos modos.
Dependencias: REQ-075
```

- **Prioridad (MoSCoW):** Should · **Iteración de desarrollo:** 2
- **Área:** Un jugador e IA
- **En el juego original:** No existía en el juego original.
- **Relacionado:** [[ESP-010]], [[ESP-011]], [[ESP-012]], [[DEC-080]], [[DEC-056]]

---
id: REQ-076
type: requisito
title: "Reloj de la senda por tramos"
status: borrador
tags: [requisito, unjugador, prioridad-should, iteracion-2]
relations:
  depends_on: [REQ-075]
  related: [ESP-010, ESP-011, ESP-012, DEC-065, DEC-071]
---

# REQ-076 — Reloj de la senda por tramos

```text
ID:           REQ-076
Título:       Reloj de la senda por tramos
Descripción:  El reloj de la senda cuenta tramos en lugar de horas y minutos. Cada
              día tiene cuatro franjas (alba, día, ocaso y noche) con el mismo
              número de tramos, y cada marcha, batalla, alto o entrenamiento gasta
              un número entero de ellos.
Criterios:    - Los tramos por franja están en datos (valor de partida: 10; 40 por
                día).
              - Ninguna pantalla ni dato de la senda muestra ni usa horas o minutos.
              - La luz de una batalla es la de la franja del tramo en que empieza.
              - Una batalla gasta 1 tramo por cada reloj.utPorTramo UT completas,
                con un mínimo en datos (valor de partida: 10 UT y 1 tramo).
              - En una parada con varios asaltos las UT se suman y los tramos se
                gastan una vez.
              - El plazo, la vigilia y el recargo del plazo se expresan en tramos.
              - Pasado el plazo, cada batalla suma 1 unidad rival por cada 6 tramos
                de retraso empezados, con un tope en datos.
              - Antes de elegir una parada o un descanso se ve la franja en la que
                terminará.
              - Las reliquias de tiempo quitan o añaden tramos enteros o cambian
                reloj.utPorTramo.
Dependencias: REQ-075
```

- **Prioridad (MoSCoW):** Should · **Iteración de desarrollo:** 2
- **Área:** Un jugador e IA
- **En el juego original:** No existía en el juego original.
- **Relacionado:** [[ESP-010]], [[ESP-011]], [[ESP-012]], [[DEC-065]], [[DEC-071]]

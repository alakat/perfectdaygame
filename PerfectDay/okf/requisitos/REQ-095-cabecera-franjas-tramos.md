---
id: REQ-095
type: requisito
title: "Cabecera de la senda por franjas y tramos"
status: borrador
tags: [requisito, unjugador, prioridad-should, iteracion-2]
relations:
  depends_on: [REQ-090]
  related: [ESP-010, ESP-011, ESP-012, DEC-065, DEC-075]
---

# REQ-095 — Cabecera de la senda por franjas y tramos

```text
ID:           REQ-095
Título:       Cabecera de la senda por franjas y tramos
Descripción:  La cabecera de La Senda debe mostrar el tiempo como días, franjas y
              tramos, el plazo, la vigilia, las provisiones, las plazas de
              despliegue, el modo de muerte permanente y las reliquias de forma
              gráfica y sin horas ni minutos.
Criterios:    - Ninguna pantalla de La Senda muestra horas ni minutos
              - La cabecera muestra las cuatro franjas del día con icono, la actual
                destacada, y los tramos de la franja actual distinguiendo gastados,
                actual y por gastar
              - La cabecera muestra los tramos que quedan hasta el plazo y los
                tramos sin acampar
              - Al previsualizar una marcha o un descanso se marca el tramo o la
                franja de llegada
              - La cabecera muestra provisiones, plazas de despliegue, el modo de
                muerte permanente y las reliquias, pactos y maldiciones que lleva la
                compañía
              - Con el plazo vencido la cabecera lo indica con texto e icono
              - En batalla, un medidor muestra las UT acumuladas del tramo en curso
                y los tramos gastados
Dependencias: REQ-090
```

- **Prioridad (MoSCoW):** Should · **Iteración de desarrollo:** 2
- **Área:** Un jugador e IA
- **En el juego original:** No existía en el juego original.
- **Relacionado:** [[ESP-010]], [[ESP-011]], [[ESP-012]], [[DEC-065]], [[DEC-075]]

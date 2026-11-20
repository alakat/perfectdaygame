---
id: REQ-080
type: requisito
title: "Plazas de despliegue de pago"
status: borrador
tags: [requisito, unjugador, prioridad-should, iteracion-2]
relations:
  depends_on: [REQ-075]
  related: [ESP-010, ESP-011, ESP-012, DEC-069, DEC-073]
---

# REQ-080 — Plazas de despliegue de pago

```text
ID:           REQ-080
Título:       Plazas de despliegue de pago
Descripción:  El número de unidades que la compañía puede desplegar en una batalla
              es su número de plazas de despliegue. Se empieza con un número fijo y
              las demás se compran con provisiones a un precio creciente.
Criterios:    - Plazas iniciales, tope y precio de cada plaza están en datos
                (partida: 3, 6 y 80/130/200).
              - Una plaza comprada vale para el resto de la senda.
              - Las plazas se compran en mercados y campamentos y siempre están
                disponibles.
              - No se pueden desplegar más unidades que plazas.
              - Reclutar con las plazas llenas manda la unidad a la reserva.
              - Pactos, reliquias y maldiciones pueden sumar o restar plazas; nunca
                quedan menos de 2.
              - Los jugadores automáticos compran plazas y el informe del simulador
                las mide.
Dependencias: REQ-075
```

- **Prioridad (MoSCoW):** Should · **Iteración de desarrollo:** 2
- **Área:** Un jugador e IA
- **En el juego original:** No existía en el juego original.
- **Relacionado:** [[ESP-010]], [[ESP-011]], [[ESP-012]], [[DEC-069]], [[DEC-073]]

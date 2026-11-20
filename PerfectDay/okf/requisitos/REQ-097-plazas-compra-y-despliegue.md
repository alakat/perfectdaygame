---
id: REQ-097
type: requisito
title: "Plazas de despliegue: compra y despliegue"
status: borrador
tags: [requisito, unjugador, prioridad-should, iteracion-2]
relations:
  depends_on: [REQ-095]
  related: [ESP-010, ESP-011, ESP-012, DEC-068, DEC-069, DEC-079]
---

# REQ-097 — Plazas de despliegue: compra y despliegue

```text
ID:           REQ-097
Título:       Plazas de despliegue: compra y despliegue
Descripción:  El cliente debe mostrar las plazas de despliegue, permitir comprarlas
              donde las reglas lo permitan (mercado y campamento) y hacer visible el
              coste de oportunidad frente a potenciar unidades.
Criterios:    - La pantalla de despliegue muestra las plazas compradas, la siguiente
                con su precio y las unidades que entran y las que quedan en reserva
              - No se pueden elegir más unidades que plazas; el intento muestra un
                aviso con las dos salidas (sacar otra o comprar una plaza en un
                mercado o un campamento)
              - La pantalla previa muestra la plantilla del rival, las unidades de
                cada asalto, que perder termina la senda y el modo de muerte
                permanente
              - Entre asaltos se pueden relevar unidades; las caídas en la parada
                aparecen bloqueadas
              - La compra, en mercado y campamento, pide confirmación mostrando las
                provisiones antes y después, y no se ofrece si no alcanzan
              - Junto al precio de la plaza se muestra lo que se podría comprar con
                las mismas provisiones
              - Las unidades en reserva indican que no ganarán Experiencia
Dependencias: REQ-095
```

- **Prioridad (MoSCoW):** Should · **Iteración de desarrollo:** 2
- **Área:** Un jugador e IA
- **En el juego original:** No existía en el juego original.
- **Relacionado:** [[ESP-010]], [[ESP-011]], [[ESP-012]], [[DEC-068]], [[DEC-069]], [[DEC-079]]

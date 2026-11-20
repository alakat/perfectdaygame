---
id: REQ-079
type: requisito
title: "Encuentros por plantilla, asaltos y escalado"
status: borrador
tags: [requisito, unjugador, prioridad-should, iteracion-2]
relations:
  depends_on: [REQ-075, REQ-078]
  related: [ESP-010, ESP-011, ESP-012, DEC-068, DEC-072]
---

# REQ-079 — Encuentros por plantilla, asaltos y escalado

```text
ID:           REQ-079
Título:       Encuentros por plantilla, asaltos y escalado
Descripción:  El ejército rival de cada parada de combate se genera a partir de una
              plantilla de encuentro con núcleo, relleno, perfil de IA, despliegue
              rival, luces válidas y uno o varios asaltos. El presupuesto y el
              número de unidades rivales crecen con la parada, con el día y con la
              ascensión.
Criterios:    - Las plantillas están en datos y se sortean con una subsemilla por
                parada.
              - Hay un mínimo y un máximo de unidades rivales por acto, en datos.
              - Una plantilla solo sale con las luces que declara.
              - Una parada puede tener varios asaltos; entre asaltos se arrastran PV
                y caídas de ambos bandos y el jugador puede relevar unidades desde
                la reserva.
              - Experiencia, provisiones y botín se resuelven una vez, al terminar
                la parada.
              - El despliegue rival puede colocar unidades fuera de su zona de
                despliegue.
              - Antes de entrar se ven la plantilla, el número de unidades rivales y
                los asaltos.
              - El presupuesto rival no depende de la compañía del jugador.
              - Cada ascensión cambia al menos una cantidad entera (unidades,
                rangos, asaltos, tramos o plazas).
Dependencias: REQ-075, REQ-078
```

- **Prioridad (MoSCoW):** Should · **Iteración de desarrollo:** 2
- **Área:** Un jugador e IA
- **En el juego original:** No existía en el juego original.
- **Relacionado:** [[ESP-010]], [[ESP-011]], [[ESP-012]], [[DEC-068]], [[DEC-072]]

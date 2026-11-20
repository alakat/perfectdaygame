---
id: REQ-077
type: requisito
title: "Experiencia por participación y curva de ascensos"
status: borrador
tags: [requisito, unjugador, prioridad-should, iteracion-2]
relations:
  depends_on: [REQ-075]
  related: [ESP-010, ESP-011, ESP-012, DEC-066]
---

# REQ-077 — Experiencia por participación y curva de ascensos

```text
ID:           REQ-077
Título:       Experiencia por participación y curva de ascensos
Descripción:  Las unidades de la compañía acumulan experiencia (antes, galones) y
              ascienden al alcanzar umbrales definidos en datos. La experiencia de
              una batalla ganada solo la reciben las unidades que han participado en
              ella.
Criterios:    - El término «galón» no aparece en la interfaz ni en los datos; se usa
                «experiencia».
              - Participa la unidad desplegada que ataca, lanza un hechizo o es
                objetivo de un ataque o hechizo rival en algún asalto de la batalla.
              - Una unidad desplegada que no participa y una unidad de la reserva no
                reciben experiencia por la batalla.
              - El botín «Experiencia» solo se puede asignar a una unidad que
                participó.
              - Una unidad que cae habiendo participado recibe la experiencia.
              - Tras la batalla se muestra qué unidades participaron y cuánta
                experiencia recibe cada una.
              - Fuentes, cantidades y umbrales están en datos.
              - Con los valores de partida, la batalla mediana del primer ascenso es
                la 3 o la 4.
Dependencias: REQ-075
```

- **Prioridad (MoSCoW):** Should · **Iteración de desarrollo:** 2
- **Área:** Un jugador e IA
- **En el juego original:** No existía en el juego original.
- **Relacionado:** [[ESP-010]], [[ESP-011]], [[ESP-012]], [[DEC-066]]

---
id: REQ-078
type: requisito
title: "Catálogo de rivales de la senda"
status: borrador
tags: [requisito, unjugador, prioridad-should, iteracion-2]
relations:
  depends_on: [REQ-075, REQ-052]
  related: [ESP-010, ESP-011, ESP-012, DEC-067]
---

# REQ-078 — Catálogo de rivales de la senda

```text
ID:           REQ-078
Título:       Catálogo de rivales de la senda
Descripción:  La senda dispone de unidades, armas, hechizos, apoyos y estados que
              solo usan los rivales. Se definen en datos y entran en cada batalla
              por el catálogo derivado, sin cambios en el núcleo de reglas ni en el
              catálogo del juego.
Criterios:    - Hay al menos 12 arquetipos de rival, 20 armas, 8 hechizos y 10
                apoyos de rival.
              - Cada entrada cumple el esquema del catálogo y los límites de
                balance.
              - El catálogo derivado con rivales pasa la misma validación que el de
                enseñanzas.
              - El coste de cada arquetipo lo calcula la fórmula de point-buy.
              - Cada arquetipo tiene afinidad de luz en la tabla de afinidades.
              - El jugador puede consultar la ficha de cualquier unidad rival antes
                de la batalla.
              - Las piezas del catálogo de rivales marcadas como enseñables se
                pueden aprender como trofeo de élite o jefe, en el botín y en el
                mercado.
              - packages/rules-core no cambia.
Dependencias: REQ-075, REQ-052
```

- **Prioridad (MoSCoW):** Should · **Iteración de desarrollo:** 2
- **Área:** Un jugador e IA
- **En el juego original:** No existía en el juego original.
- **Relacionado:** [[ESP-010]], [[ESP-011]], [[ESP-012]], [[DEC-067]]

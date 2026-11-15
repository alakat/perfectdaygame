---
id: REQ-008
type: requisito
title: "Apoyos"
status: borrador
tags: [requisito, reglas, prioridad-must, iteracion-1]
relations:
  depends_on: [REQ-005]
  related: [ANA-005]
---

# REQ-008 — Apoyos

```text
ID:           REQ-008
Título:       Apoyos
Descripción:  Una unidad con apoyo proyecta un aura sobre su zona de influencia que
              suma modificadores a los combates de su bando (ofensivos en la casilla
              del atacante, defensivos en la del defensor).
Criterios:    - Los modificadores pueden afectar a cualquier atributo (no solo ATQ,
                DEF, FUE) y son datos.
              - Los apoyos de varias unidades se acumulan.
              - Al moverse o morir una unidad, su aura se retira de las casillas
                antiguas.
              - Los modificadores se calculan como capas; nunca mutan los atributos
                base.
Dependencias: REQ-005
```

- **Prioridad (MoSCoW):** Must · **Iteración de desarrollo:** 1
- **Área:** Núcleo de reglas
- **En el juego original:** Funcionaba para auras pasivas; los apoyos activos nunca se creaban (SupportFactory comparaba la clave errónea).
- **Relacionado:** [[ANA-005]]

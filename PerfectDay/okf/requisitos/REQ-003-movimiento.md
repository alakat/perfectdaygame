---
id: REQ-003
type: requisito
title: "Movimiento"
status: borrador
tags: [requisito, reglas, prioridad-must, iteracion-1]
relations:
  depends_on: [REQ-001, REQ-050]
  related: [ANA-003, DEC-015]
---

# REQ-003 — Movimiento

```text
ID:           REQ-003
Título:       Movimiento
Descripción:  Una unidad activa puede moverse por la rejilla con conectividad
              4-vecinos a cualquier casilla cuyo coste acumulado de terreno no
              supere su MOV; las casillas ocupadas no se atraviesan.
Criterios:    - El conjunto de casillas alcanzables y la ruta los calcula el núcleo
                de reglas; la ruta viaja en el evento UnidadMovida.
              - Coste de paso por terreno definido en datos (por defecto hierba 1,
                árbol 1, roca 3).
              - No se puede atravesar ni terminar en una casilla ocupada por otra
                unidad.
              - Una intención de movimiento a una casilla no alcanzable se rechaza
                con un código de error y no cambia el estado.
              - Mover y después atacar en la misma activación está permitido; el
                coste en UT del movimiento es fijo, independiente de la distancia
                (DEC-015).
Dependencias: REQ-001, REQ-050
```

- **Prioridad (MoSCoW):** Must · **Iteración de desarrollo:** 1
- **Área:** Núcleo de reglas
- **En el juego original:** Funcionaba (MasterMovement). La IA movía mutando el tablero sin evento.
- **Relacionado:** [[ANA-003]], [[DEC-015]]

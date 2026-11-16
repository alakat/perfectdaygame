---
id: HU-004
type: hu
title: "Mover una unidad por el campo de batalla"
status: borrador
tags: [hu, reglas, hito-H1, iteracion-1]
relations:
  traces_to: [REQ-003]
  depends_on: [HU-001, HU-002, HU-019]
  related: [DEC-015, DEC-014]
---

# HU-004 — Mover una unidad por el campo de batalla

```text
ID:           HU-004
Título:       Mover una unidad por el campo de batalla
Actor:        Jugador
Acción:       mueve su unidad activa a una casilla alcanzable según su MOV y el
              terreno
Beneficio:    posicionarse para atacar, apoyar o huir
Descripción:  El núcleo de reglas calcula las casillas alcanzables con conectividad
              4-vecinos y coste de paso de terreno en datos, sin atravesar ni
              terminar en casillas ocupadas. El coste en UT del movimiento es fijo e
              independiente de la distancia; tras moverse la unidad puede atacar en
              la misma activación.
Escenario:    La unidad activa del jugador se mueve a una casilla del rango
              resaltado y la ruta viaja en el evento UnidadMovida.
Happy Path:   La intención Move a una casilla alcanzable produce UnidadMovida con la
              ruta calculada por el núcleo de reglas y el coste fijo de movimiento.
Errores:      Una intención Move a una casilla no alcanzable, ocupada o fuera del
              campo de batalla se rechaza con código de error y el estado no cambia.
Criterios:    - Casillas alcanzables calculadas con coste de terreno (hierba 1,
                árbol 1, roca 3 por defecto).
              - No se atraviesan ni se ocupan casillas con otra unidad.
              - Coste en UT fijo, independiente de la distancia (DEC-015).
              - Mover y después atacar en la misma activación está permitido.
Dependencias: Mandatory: HU-001, HU-002, HU-019
              Weak: —
```

- **Hito:** H1 — Simulación determinista (fase F1 de [[ESP-003]])
- **Épica:** Núcleo de reglas
- **Requisitos:** [[REQ-003]]
- **Casos de test:** [[TC-106]] (camino feliz, unitario) · [[TC-107]] (camino de error, unitario)
- **Relacionado:** [[DEC-015]], [[DEC-014]]

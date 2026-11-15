---
id: REQ-050
type: requisito
title: "Terreno data-driven"
status: borrador
tags: [requisito, mapas, prioridad-must, iteracion-1]
relations:
  depends_on: [REQ-020]
  related: [ANA-003, DEC-010, DEC-014]
---

# REQ-050 — Terreno data-driven

```text
ID:           REQ-050
Título:       Terreno data-driven
Descripción:  Los tipos de terreno se definen en datos con propiedades de juego:
              coste de paso, transitable y etiquetas (sin línea de visión, DEC-014).
Criterios:    - Terrenos de serie: hierba (1), árbol (1), roca (3).
              - Añadir un terreno no requiere código.
              - Un único sistema de coordenadas documentado (x hacia la derecha, y
                hacia abajo).
Dependencias: REQ-020
```

- **Prioridad (MoSCoW):** Must · **Iteración de desarrollo:** 1
- **Área:** Campo de batalla y mapas
- **En el juego original:** Tres taxonomías incompatibles (TypeField, bitmask, MapTools); ejes contradictorios.
- **Relacionado:** [[ANA-003]], [[DEC-010]], [[DEC-014]]

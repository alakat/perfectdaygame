---
id: REQ-024
type: requisito
title: "Coste en puntos"
status: borrador
tags: [requisito, contenido, prioridad-must, iteracion-1]
relations:
  depends_on: [REQ-020]
  related: [ANA-006, ANA-008]
---

# REQ-024 — Coste en puntos

```text
ID:           REQ-024
Título:       Coste en puntos
Descripción:  Cada unidad tiene un coste en puntos = coste base × multiplicador del
              rango (1.0/1.2/1.6/1.8/2.0/2.5), usado para componer ejércitos.
Criterios:    - Multiplicadores por rango son datos.
              - Para unidades creadas por jugadores, el coste base mínimo se deriva
                de sus atributos y acciones con una fórmula de datos (point-buy); el
                creador no puede declarar un coste inferior.
              - El coste mostrado en el cliente coincide con el calculado en el
                servidor.
Dependencias: REQ-020
```

- **Prioridad (MoSCoW):** Must · **Iteración de desarrollo:** 1
- **Área:** Contenido y creación de unidades
- **En el juego original:** Coste declarado en .properties; sin relación con la potencia real.
- **Relacionado:** [[ANA-006]], [[ANA-008]]

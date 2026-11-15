---
id: REQ-014
type: requisito
title: "Progresión por rango"
status: borrador
tags: [requisito, reglas, prioridad-must, iteracion-1]
relations:
  depends_on: [REQ-021, REQ-013]
  related: [ANA-006, DEC-018]
---

# REQ-014 — Progresión por rango

```text
ID:           REQ-014
Título:       Progresión por rango
Descripción:  Al crear una unidad con un rango, recibe puntos extra de atributo
              (3/5/7/9/13/17) repartidos según los pesos de su clase de unidad, con
              RNG con semilla.
Criterios:    - Puntos por rango y pesos por clase son datos.
              - La suma de pesos se valida (= 1) en el esquema (el MAGICAN original
                sumaba 0.95).
              - Cada clase original tiene tabla propia: mago corregido, asesino con
                tabla propia (no la del soldado) y una clase sanador para druida y
                curandero (DEC-018).
              - El reparto se hace en el servidor y el resultado es visible antes de
                confirmar el ejército.
Dependencias: REQ-021, REQ-013
```

- **Prioridad (MoSCoW):** Must · **Iteración de desarrollo:** 1
- **Área:** Núcleo de reglas
- **En el juego original:** Funcionaba; pesos de MAGICAN mal sumados; clases cerradas en un enum.
- **Relacionado:** [[ANA-006]], [[DEC-018]]

---
id: REQ-021
type: requisito
title: "Clase de unidad en datos"
status: borrador
tags: [requisito, contenido, prioridad-must, iteracion-1]
relations:
  depends_on: [REQ-020]
  related: [ANA-006, DEC-005]
---

# REQ-021 — Clase de unidad en datos

```text
ID:           REQ-021
Título:       Clase de unidad en datos
Descripción:  Las clases de unidad (arquetipos de progresión) se definen en el
              catálogo y se pueden crear nuevas sin código.
Criterios:    - Una clase define nombre, descripción y pesos de progresión por
                atributo.
              - Las 6 clases originales (soldado, lancero, arquero, goliat, mago,
                asesino) existen como datos migrados.
              - Crear una clase nueva en el editor y usarla en una unidad funciona
                sin desplegar código.
Dependencias: REQ-020
```

- **Prioridad (MoSCoW):** Must · **Iteración de desarrollo:** 1
- **Área:** Contenido y creación de unidades
- **En el juego original:** Enum cerrado MiniType con switch en dos factorías.
- **Relacionado:** [[ANA-006]], [[DEC-005]]

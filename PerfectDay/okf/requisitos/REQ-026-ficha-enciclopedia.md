---
id: REQ-026
type: requisito
title: "Ficha de enciclopedia autogenerada"
status: borrador
tags: [requisito, contenido, prioridad-could, iteracion-2]
relations:
  depends_on: [REQ-020]
  related: [ANA-009]
---

# REQ-026 — Ficha de enciclopedia autogenerada

```text
ID:           REQ-026
Título:       Ficha de enciclopedia autogenerada
Descripción:  Cada unidad del catálogo, incluidas las creadas por jugadores, tiene
              una ficha de enciclopedia generada a partir de sus datos, ampliable
              con texto propio.
Criterios:    - Ficha generada con atributos, acciones, alcances y apoyo.
              - Los textos de helper.db (5 fichas, ambientación, créditos) se migran
                como contenido inicial.
Dependencias: REQ-020
```

- **Prioridad (MoSCoW):** Could · **Iteración de desarrollo:** 2
- **Área:** Contenido y creación de unidades
- **En el juego original:** Enciclopedia en serialización Java (helper.db), dos copias divergentes.
- **Relacionado:** [[ANA-009]]

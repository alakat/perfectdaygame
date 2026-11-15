---
id: REQ-020
type: requisito
title: "Catálogo de contenido data-driven"
status: borrador
tags: [requisito, contenido, prioridad-must, iteracion-1]
relations:
  related: [ANA-006, DEC-005]
---

# REQ-020 — Catálogo de contenido data-driven

```text
ID:           REQ-020
Título:       Catálogo de contenido data-driven
Descripción:  Todo el contenido (clases de unidad, unidades, armas, hechizos,
              estados, apoyos, alcances, terrenos, condiciones de victoria,
              misiones) se define en un catálogo de datos versionado y validado por
              un esquema de contenido.
Criterios:    - Ninguna definición de contenido referencia clases de código; solo
                primitivas parametrizables por clave.
              - Al cargar se validan esquema y referencias cruzadas; un error
                produce un mensaje con fichero, ruta y causa, nunca un cierre
                silencioso.
              - El catálogo tiene versión y un hash; la partida registra con qué
                versión se jugó.
              - Añadir una unidad nueva que reutilice primitivas existentes no
                requiere tocar código ni recompilar.
```

- **Prioridad (MoSCoW):** Must · **Iteración de desarrollo:** 1
- **Área:** Contenido y creación de unidades
- **En el juego original:** Semi data-driven (.properties + clases Java por nombre); System.exit(0) ante errores.
- **Relacionado:** [[ANA-006]], [[DEC-005]]

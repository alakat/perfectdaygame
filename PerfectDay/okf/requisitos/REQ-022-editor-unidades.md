---
id: REQ-022
type: requisito
title: "Editor de unidades"
status: borrador
tags: [requisito, contenido, prioridad-must, iteracion-1]
relations:
  depends_on: [REQ-020, REQ-023, REQ-024]
  related: [ANA-006, DEC-005, DEC-012, DEC-016]
---

# REQ-022 — Editor de unidades

```text
ID:           REQ-022
Título:       Editor de unidades
Descripción:  El juego incluye un editor donde un jugador crea, edita, duplica y
              guarda unidades (atributos base, clase, armas, apoyo, hechizos, coste
              base, descripción, icono) a partir de las primitivas del catálogo.
Criterios:    - Formulario generado a partir del esquema de contenido, con
                validación en vivo y mensajes por campo.
              - Previsualización de la ficha de la unidad y de sus alcances sobre
                una rejilla.
              - Permite crear armas y apoyos nuevos combinando primitivas (alcance,
                función de daño con coeficientes, estado).
              - Al guardarse válidas, las unidades se publican en el catálogo
                compartido y aparecen en la creación de ejército de todos los
                jugadores sin reiniciar el servidor (DEC-016).
              - El icono y el sprite se eligen de la biblioteca de arte del juego
                (por clase de unidad).
              - Una unidad inválida no se puede guardar; el servidor devuelve los
                errores de validación.
Dependencias: REQ-020, REQ-023, REQ-024
```

- **Prioridad (MoSCoW):** Must · **Iteración de desarrollo:** 1
- **Área:** Contenido y creación de unidades
- **En el juego original:** No existía: solo edición manual de .properties y recompilación del JAR.
- **Relacionado:** [[ANA-006]], [[DEC-005]], [[DEC-012]], [[DEC-016]]

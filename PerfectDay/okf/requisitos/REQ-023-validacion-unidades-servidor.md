---
id: REQ-023
type: requisito
title: "Validación de unidades en servidor"
status: borrador
tags: [requisito, contenido, prioridad-must, iteracion-1]
relations:
  depends_on: [REQ-020]
  related: [ANA-008, DEC-003, DEC-016]
---

# REQ-023 — Validación de unidades en servidor

```text
ID:           REQ-023
Título:       Validación de unidades en servidor
Descripción:  El servidor valida toda unidad creada o importada (esquema,
              referencias, límites de balance) antes de aceptarla en el catálogo de
              un jugador o en una partida.
Criterios:    - Límites de balance configurables: suma máxima de atributos por
                coste, rangos por atributo, fuerza máxima de arma.
              - El servidor revalida los ejércitos de ambos jugadores al empezar la
                partida (contenido + hash).
              - Una unidad modificada a mano por un cliente se rechaza con motivo.
              - Catálogo compartido: cada unidad muestra su autor; editar una unidad
                publicada crea una versión nueva y los ejércitos guardados conservan
                la versión que usaban.
              - Nombres y descripciones con límite de longitud y filtro básico de
                contenido.
Dependencias: REQ-020
```

- **Prioridad (MoSCoW):** Must · **Iteración de desarrollo:** 1
- **Área:** Contenido y creación de unidades
- **En el juego original:** No existía; el host ni siquiera revalidaba el ejército del rival.
- **Relacionado:** [[ANA-008]], [[DEC-003]], [[DEC-016]]

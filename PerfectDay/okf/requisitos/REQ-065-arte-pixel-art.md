---
id: REQ-065
type: requisito
title: "Arte pixel art generado con IA"
status: borrador
tags: [requisito, interfaz, prioridad-must, iteracion-1]
relations:
  depends_on: [REQ-060]
  related: [ANA-010, DEC-011, DEC-019]
---

# REQ-065 — Arte pixel art generado con IA

```text
ID:           REQ-065
Título:       Arte pixel art generado con IA
Descripción:  El juego tiene desde la iteración 1 una dirección de arte pixel art
              propia: tiles de terreno, sprites de unidad por clase (con variantes
              por bando), iconos de acciones, estados y apoyos, y piezas de
              interfaz, generados con IA y curados con una hoja de estilo.
Criterios:    - Hoja de estilo aprobada por Miki (paleta, tamaño de tile,
                perspectiva, contorno) antes de producir en serie.
              - Cobertura mínima: 3 terrenos con transiciones (auto-tiling), 1
                sprite por clase de unidad original (y sanador) en dos colores de
                bando, iconos de todas las acciones, estados y apoyos del catálogo.
              - Biblioteca de arte versionada con manifiesto (id, ruta, uso); el
                editor de unidades permite elegir sprite e icono de ella.
              - Sin assets de terceros con licencia dudosa; ningún sprite del juego
                original.
Dependencias: REQ-060
```

- **Prioridad (MoSCoW):** Must · **Iteración de desarrollo:** 1
- **Área:** Interfaz de partida
- **En el juego original:** Sprites estilo RPG Maker duplicados y con posible riesgo de licencia; no se reutilizan.
- **Relacionado:** [[ANA-010]], [[DEC-011]], [[DEC-019]]

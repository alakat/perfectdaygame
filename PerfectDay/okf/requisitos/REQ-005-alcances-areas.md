---
id: REQ-005
type: requisito
title: "Alcances y áreas parametrizables"
status: borrador
tags: [requisito, reglas, prioridad-must, iteracion-1]
relations:
  related: [ANA-004, DEC-005, DEC-007, DEC-014]
---

# REQ-005 — Alcances y áreas parametrizables

```text
ID:           REQ-005
Título:       Alcances y áreas parametrizables
Descripción:  Los alcances de armas, hechizos y apoyos y las áreas de efecto se
              definen por datos mediante formas parametrizables (cruz con radio
              mín/máx, rombo Manhattan mín/máx con exclusiones, cuadrado), sin
              clases por tipo.
Criterios:    - Existen al menos las formas que reproducen los alcances originales:
                cuerpo a cuerpo (4 ortogonales), lanza (cruz radio 2, corrigiendo el
                bug OR) y arco (Manhattan 2–3 sin las diagonales (1,1), 16
                casillas).
              - El área de efecto se centra en la casilla objetivo.
              - Validación de alcance y listado de casillas alcanzables usan la
                misma definición (sin divergencias como en la lanza original).
              - Sin línea de visión: los alcances ignoran el terreno y las unidades
                interpuestas, como en el original (DEC-014).
```

- **Prioridad (MoSCoW):** Must · **Iteración de desarrollo:** 1
- **Área:** Núcleo de reglas
- **En el juego original:** Clases CombatKeep con constantes en código; bug de la lanza (alcance casi infinito).
- **Relacionado:** [[ANA-004]], [[DEC-005]], [[DEC-007]], [[DEC-014]]

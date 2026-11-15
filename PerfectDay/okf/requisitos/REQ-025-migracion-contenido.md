---
id: REQ-025
type: requisito
title: "Migración del contenido original"
status: borrador
tags: [requisito, contenido, prioridad-must, iteracion-1]
relations:
  depends_on: [REQ-020]
  related: [ANA-006, DEC-007]
---

# REQ-025 — Migración del contenido original

```text
ID:           REQ-025
Título:       Migración del contenido original
Descripción:  El contenido original (8 unidades, 8 armas, 2 hechizos, 3 apoyos, 2
              estados, 3 alcances, 3 terrenos, 3 misiones) se migra al nuevo
              catálogo con un script reproducible, usando los valores de la ruta
              data-driven.
Criterios:    - Script de migración .properties → formato del catálogo, versionado y
                con test.
              - Las unidades que no cargaban (Curandero, Cañón) quedan corregidas y
                marcadas.
              - Informe de migración con las diferencias respecto a los valores
                hardcodeados descartados.
Dependencias: REQ-020
```

- **Prioridad (MoSCoW):** Must · **Iteración de desarrollo:** 1
- **Área:** Contenido y creación de unidades
- **En el juego original:** Dos rutas de creación con valores distintos (datos frente a CombatActionFactory).
- **Relacionado:** [[ANA-006]], [[DEC-007]]

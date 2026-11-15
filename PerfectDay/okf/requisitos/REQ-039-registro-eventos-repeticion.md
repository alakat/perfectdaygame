---
id: REQ-039
type: requisito
title: "Registro de eventos y repetición"
status: borrador
tags: [requisito, multijugador, prioridad-should, iteracion-1]
relations:
  depends_on: [REQ-013, REQ-030]
  related: [ANA-007, DEC-009]
---

# REQ-039 — Registro de eventos y repetición

```text
ID:           REQ-039
Título:       Registro de eventos y repetición
Descripción:  Cada partida guarda su semilla, versión de catálogo, intenciones
              aceptadas y eventos de dominio; con ello se puede reproducir la
              partida.
Criterios:    - Reproducir el registro sobre el núcleo de reglas da el mismo estado
                final (test).
              - El registro es independiente de la proyección de estado de red
                (Colyseus Schema no es la fuente de verdad).
              - Visor de repetición básico (paso a paso).
Dependencias: REQ-013, REQ-030
```

- **Prioridad (MoSCoW):** Should · **Iteración de desarrollo:** 1
- **Área:** Multijugador
- **En el juego original:** GameBackUp: esqueleto que no funcionaba.
- **Relacionado:** [[ANA-007]], [[DEC-009]]

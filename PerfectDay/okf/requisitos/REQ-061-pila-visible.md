---
id: REQ-061
type: requisito
title: "Pila de activación visible"
status: borrador
tags: [requisito, interfaz, prioridad-must, iteracion-1]
relations:
  depends_on: [REQ-001]
  related: [ANA-009]
---

# REQ-061 — Pila de activación visible

```text
ID:           REQ-061
Título:       Pila de activación visible
Descripción:  La interfaz muestra los próximos sucesos de la pila de activación (al
              menos 5) con icono, nombre y UT; al pasar el ratón se resalta la
              unidad en el tablero.
Criterios:    - Se actualiza tras cada evento.
              - Distingue activaciones, ataques preparados y ticks de estado.
Dependencias: REQ-001
```

- **Prioridad (MoSCoW):** Must · **Iteración de desarrollo:** 1
- **Área:** Interfaz de partida
- **En el juego original:** ActivationStackPanel (5 próximos) funcionaba.
- **Relacionado:** [[ANA-009]]

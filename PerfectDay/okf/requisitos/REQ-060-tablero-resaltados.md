---
id: REQ-060
type: requisito
title: "Tablero con resaltados"
status: borrador
tags: [requisito, interfaz, prioridad-must, iteracion-1]
relations:
  depends_on: [REQ-003, REQ-005]
  related: [ANA-009]
---

# REQ-060 — Tablero con resaltados

```text
ID:           REQ-060
Título:       Tablero con resaltados
Descripción:  El cliente dibuja el campo de batalla y resalta la unidad activa, las
              casillas alcanzables, el alcance del arma seleccionada y el aura de
              apoyo al pasar el ratón.
Criterios:    - Selección de acción → resaltado → clic en casilla/objetivo →
                intención.
              - Los resaltados se calculan con el núcleo de reglas compartido (mismo
                resultado que el servidor).
              - Las animaciones de movimiento siguen la ruta del evento.
Dependencias: REQ-003, REQ-005
```

- **Prioridad (MoSCoW):** Must · **Iteración de desarrollo:** 1
- **Área:** Interfaz de partida
- **En el juego original:** JBattelField Swing: casillas de 30 px de color plano.
- **Relacionado:** [[ANA-009]]

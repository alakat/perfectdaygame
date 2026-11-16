---
id: HU-033
type: hu
title: "Usar el tablero con resaltados"
status: borrador
tags: [hu, interfaz, hito-H2, iteracion-1]
relations:
  traces_to: [REQ-060]
  depends_on: [HU-004, HU-005, HU-021]
  related: [DEC-020, ANA-009]
---

# HU-033 — Usar el tablero con resaltados

```text
ID:           HU-033
Título:       Usar el tablero con resaltados
Actor:        Jugador
Acción:       selecciona una acción, ve resaltadas las casillas válidas y hace clic
              para enviar la intención
Beneficio:    jugar sin errores entendiendo de un vistazo qué puede hacer su unidad
Descripción:  El cliente dibuja el campo de batalla en vista cenital y resalta la
              unidad activa, las casillas alcanzables, el alcance del arma
              seleccionada y el aura de apoyo al pasar el ratón. Los resaltados se
              calculan con el núcleo de reglas compartido y las animaciones de
              movimiento siguen la ruta del evento.
Escenario:    El jugador elige 'Mover', ve las casillas alcanzables, hace clic en
              una y la unidad se anima por la ruta.
Happy Path:   Selección de acción → resaltado → clic → intención → animación del
              evento recibido.
Errores:      Un clic en una casilla no resaltada no envía intención; si el servidor
              rechaza una intención, se muestra el motivo sin desincronizar el
              tablero.
Criterios:    - Flujo selección → resaltado → clic → intención.
              - Resaltados idénticos a los del servidor (mismo núcleo de reglas).
              - Animaciones siguen la ruta del evento.
Dependencias: Mandatory: HU-004, HU-005, HU-021
              Weak: —
```

- **Hito:** H2 — Vertical slice (fase F2 de [[ESP-003]])
- **Épica:** Interfaz de partida
- **Requisitos:** [[REQ-060]]
- **Casos de test:** [[TC-166]] (camino feliz, e2e) · [[TC-167]] (camino de error, e2e)
- **Relacionado:** [[DEC-020]], [[ANA-009]]

---
id: REQ-099
type: requisito
title: "Accesibilidad de la interfaz de La Senda"
status: borrador
tags: [requisito, unjugador, prioridad-should, iteracion-2]
relations:
  depends_on: [REQ-090, REQ-091, REQ-092]
  related: [ESP-010, ESP-011, ESP-012, DEC-075]
---

# REQ-099 — Accesibilidad de la interfaz de La Senda

```text
ID:           REQ-099
Título:       Accesibilidad de la interfaz de La Senda
Descripción:  La interfaz de La Senda debe poder usarse con teclado, con daltonismo
              y con lector de pantalla.
Criterios:    - Toda acción disponible con ratón lo está con teclado, con foco
                visible
              - Ninguna información se transmite solo por color
              - El texto cumple un contraste de 4,5:1 y los iconos informativos de
                3:1
              - Los popups atrapan el foco y se cierran con Escape
              - Las animaciones de latido se desactivan con movimiento reducido
Dependencias: REQ-090, REQ-091, REQ-092
```

- **Prioridad (MoSCoW):** Should · **Iteración de desarrollo:** 2
- **Área:** Un jugador e IA
- **En el juego original:** No existía en el juego original.
- **Relacionado:** [[ESP-010]], [[ESP-011]], [[ESP-012]], [[DEC-075]]

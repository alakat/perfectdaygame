---
id: REQ-040
type: requisito
title: "Partida contra IA"
status: borrador
tags: [requisito, unjugador, prioridad-must, iteracion-1]
relations:
  depends_on: [REQ-030, REQ-041]
  related: [ANA-009, DEC-003]
---

# REQ-040 — Partida contra IA

```text
ID:           REQ-040
Título:       Partida contra IA
Descripción:  Un jugador puede jugar contra la IA usando el mismo servidor y
              protocolo; la IA es un cliente más que envía intenciones.
Criterios:    - No existe una ruta de código separada para un jugador.
              - La IA no muta el estado directamente.
              - La IA respeta los mismos tiempos límite que un humano.
Dependencias: REQ-030, REQ-041
```

- **Prioridad (MoSCoW):** Must · **Iteración de desarrollo:** 1
- **Área:** Un jugador e IA
- **En el juego original:** Funcionaba con ruta propia (OnePlayerPlugCommunication); la IA mutaba el tablero.
- **Relacionado:** [[ANA-009]], [[DEC-003]]

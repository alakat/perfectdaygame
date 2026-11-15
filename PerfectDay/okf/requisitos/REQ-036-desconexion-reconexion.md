---
id: REQ-036
type: requisito
title: "Desconexión y reconexión"
status: borrador
tags: [requisito, multijugador, prioridad-must, iteracion-1]
relations:
  depends_on: [REQ-030, REQ-039]
  related: [ANA-007]
---

# REQ-036 — Desconexión y reconexión

```text
ID:           REQ-036
Título:       Desconexión y reconexión
Descripción:  El servidor detecta desconexiones, mantiene la partida durante una
              ventana de reconexión y permite al jugador volver al punto exacto.
Criterios:    - Heartbeat y estado 'desconectado' visible para el rival.
              - Reconexión dentro de la ventana (configurable, p. ej. 120 s) con
                instantánea + eventos posteriores.
              - Al expirar: política configurable (derrota por abandono por
                defecto).
Dependencias: REQ-030, REQ-039
```

- **Prioridad (MoSCoW):** Must · **Iteración de desarrollo:** 1
- **Área:** Multijugador
- **En el juego original:** No existía gestión de desconexión.
- **Relacionado:** [[ANA-007]]

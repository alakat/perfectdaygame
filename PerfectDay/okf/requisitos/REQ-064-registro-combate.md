---
id: REQ-064
type: requisito
title: "Registro de combate no bloqueante"
status: borrador
tags: [requisito, interfaz, prioridad-must, iteracion-1]
relations:
  related: [ANA-009]
---

# REQ-064 — Registro de combate no bloqueante

```text
ID:           REQ-064
Título:       Registro de combate no bloqueante
Descripción:  Los resultados de combate se muestran en un registro desplazable y
              notificaciones breves, sin diálogos modales que detengan la partida.
Criterios:    - Cada entrada muestra atacante, objetivo, tiradas, impacto, daño,
                crítico/roce y contraataque.
              - La partida nunca espera a que un jugador cierre un diálogo para
                continuar el turno del rival.
```

- **Prioridad (MoSCoW):** Must · **Iteración de desarrollo:** 1
- **Área:** Interfaz de partida
- **En el juego original:** CombatInformationDialog modal que bloqueaba el bucle de juego.
- **Relacionado:** [[ANA-009]]

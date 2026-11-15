---
id: REQ-013
type: requisito
title: "Aleatoriedad con semilla"
status: borrador
tags: [requisito, reglas, prioridad-must, iteracion-1]
relations:
  related: [ANA-004, ANA-007, DEC-008]
---

# REQ-013 — Aleatoriedad con semilla

```text
ID:           REQ-013
Título:       Aleatoriedad con semilla
Descripción:  Toda la aleatoriedad del juego usa un generador pseudoaleatorio con
              semilla por partida, inyectable en el núcleo de reglas y ejecutado
              solo en el servidor.
Criterios:    - El generador es reproducible (misma semilla → mismas tiradas) y se
                inyecta (sin singletons).
              - Los clientes nunca generan tiradas que afecten al estado.
              - Cada tirada usada se incluye en el evento de dominio
                correspondiente.
```

- **Prioridad (MoSCoW):** Must · **Iteración de desarrollo:** 1
- **Área:** Núcleo de reglas
- **En el juego original:** MasterRoll singleton global; algunas tiradas en el cliente.
- **Relacionado:** [[ANA-004]], [[ANA-007]], [[DEC-008]]

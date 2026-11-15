---
id: REQ-001
type: requisito
title: "Línea de tiempo y pila de activación"
status: borrador
tags: [requisito, reglas, prioridad-must, iteracion-1]
relations:
  related: [ANA-002, DEC-006]
---

# REQ-001 — Línea de tiempo y pila de activación

```text
ID:           REQ-001
Título:       Línea de tiempo y pila de activación
Descripción:  El núcleo de reglas ordena la partida con una pila de activación de
              sucesos ordenados por UT (activaciones de unidad, ataques preparados,
              ticks y fin de estados, hechizos pendientes), sin rondas fijas.
Criterios:    - Los sucesos se procesan en orden ascendente de UT con desempate
                total y estable (UT, secuencia de inserción).
              - Cada suceso tiene un identificador estable; el servidor anuncia qué
                suceso se procesa y ningún cliente hace extracciones a ciegas.
              - Al morir una unidad se eliminan de la pila todas sus activaciones y
                ataques preparados.
              - Con la misma semilla y las mismas intenciones, dos ejecuciones
                producen el mismo orden de sucesos (test de determinismo).
```

- **Prioridad (MoSCoW):** Must · **Iteración de desarrollo:** 1
- **Área:** Núcleo de reglas
- **En el juego original:** Funcionaba (ActivationStack). Bugs: reloj global mutable que se adelanta; pops ciegos en el cliente multijugador.
- **Relacionado:** [[ANA-002]], [[DEC-006]]

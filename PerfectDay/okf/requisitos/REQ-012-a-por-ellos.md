---
id: REQ-012
type: requisito
title: "«¡A por ellos!»"
status: borrador
tags: [requisito, reglas, prioridad-must, iteracion-1]
relations:
  depends_on: [REQ-003, REQ-013]
  related: [ANA-002, ANA-003, DEC-012]
---

# REQ-012 — «¡A por ellos!»

```text
ID:           REQ-012
Título:       «¡A por ellos!»
Descripción:  Acción de carga: tirada en el servidor para obtener movimiento extra
              con probabilidad decreciente (p_n = 0.5·p_{n−1}·0.9, máximo 3
              intentos); si falla, penaliza en UT.
Criterios:    - La tirada la hace el servidor y queda registrada.
              - Probabilidades, intentos y penalización son datos.
Dependencias: REQ-003, REQ-013
```

- **Prioridad (MoSCoW):** Must · **Iteración de desarrollo:** 1
- **Área:** Núcleo de reglas
- **En el juego original:** Parcial: cableado al botón (GoForAllCommand, fallo = 22 UT) pero la tirada se hacía en el cliente y el límite de 3 intentos no se aplicaba.
- **Relacionado:** [[ANA-002]], [[ANA-003]], [[DEC-012]]

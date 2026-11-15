---
id: REQ-007
type: requisito
title: "Ataques preparados"
status: borrador
tags: [requisito, reglas, prioridad-should, iteracion-1]
relations:
  depends_on: [REQ-001, REQ-004]
  related: [ANA-004, DEC-018]
---

# REQ-007 — Ataques preparados

```text
ID:           REQ-007
Título:       Ataques preparados
Descripción:  Las armas con preparación encolan el ataque en la pila de activación
              (tiempo actual + preparación) y se resuelven al vencer; se anulan si
              atacante o defensor han muerto o el defensor ha salido del alcance.
Criterios:    - El ataque preparado aparece en la pila de activación visible con su
                UT.
              - Al vencer, se resuelve con las mismas funciones que un ataque
                normal.
              - Se anula (con evento AtaquePreparadoAnulado y motivo) si el objetivo
                muere o sale del alcance medido desde la casilla ACTUAL del atacante
                (DEC-018).
Dependencias: REQ-001, REQ-004
```

- **Prioridad (MoSCoW):** Should · **Iteración de desarrollo:** 1
- **Área:** Núcleo de reglas
- **En el juego original:** Funcionaba (OffensiveAction: hacha y cañón; el cañón no cargaba).
- **Relacionado:** [[ANA-004]], [[DEC-018]]

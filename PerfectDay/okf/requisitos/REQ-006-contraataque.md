---
id: REQ-006
type: requisito
title: "Contraataque"
status: borrador
tags: [requisito, reglas, prioridad-must, iteracion-1]
relations:
  depends_on: [REQ-004]
  related: [ANA-004]
---

# REQ-006 — Contraataque

```text
ID:           REQ-006
Título:       Contraataque
Descripción:  Tras recibir un ataque, si el defensor sigue vivo y tiene arma de
              contraataque que alcanza al atacante, contraataca automáticamente una
              vez; un contraataque nunca provoca otro.
Criterios:    - El contraataque valida el alcance de su propia arma (una daga no
                responde a un arco).
              - No hay contraataques encadenados.
              - El contraataque se registra como evento propio con sus tiradas.
Dependencias: REQ-004
```

- **Prioridad (MoSCoW):** Must · **Iteración de desarrollo:** 1
- **Área:** Núcleo de reglas
- **En el juego original:** Funcionaba.
- **Relacionado:** [[ANA-004]]

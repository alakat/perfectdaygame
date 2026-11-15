---
id: REQ-033
type: requisito
title: "Creación de ejército validada"
status: borrador
tags: [requisito, multijugador, prioridad-must, iteracion-1]
relations:
  depends_on: [REQ-024, REQ-032]
  related: [ANA-008]
---

# REQ-033 — Creación de ejército validada

```text
ID:           REQ-033
Título:       Creación de ejército validada
Descripción:  Cada jugador compone su ejército con unidades del catálogo (originales
              y propias) dentro del presupuesto; el servidor valida la composición.
Criterios:    - Presupuesto por defecto 100 puntos, configurable por sala o misión.
              - Reglas de composición en datos: presupuesto, mínimo y máximo de
                unidades, límite por rango alto (héroes) y por clase.
              - El cliente previsualiza; el servidor decide. Cerrar la ventana no
                salta la validación.
Dependencias: REQ-024, REQ-032
```

- **Prioridad (MoSCoW):** Must · **Iteración de desarrollo:** 1
- **Área:** Multijugador
- **En el juego original:** Única regla (presupuesto) comprobada solo en la UI y evitable.
- **Relacionado:** [[ANA-008]]

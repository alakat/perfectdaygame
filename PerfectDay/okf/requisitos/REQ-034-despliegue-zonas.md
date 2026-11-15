---
id: REQ-034
type: requisito
title: "Despliegue por zonas"
status: borrador
tags: [requisito, multijugador, prioridad-should, iteracion-1]
relations:
  depends_on: [REQ-032, REQ-051]
  related: [ANA-008, ANA-003]
---

# REQ-034 — Despliegue por zonas

```text
ID:           REQ-034
Título:       Despliegue por zonas
Descripción:  Antes de empezar, cada jugador coloca sus unidades en su zona de
              despliegue del mapa; el servidor valida las posiciones.
Criterios:    - Solo casillas transitables, libres y dentro de la zona propia.
              - Opción de despliegue automático.
              - El rival no ve el despliegue hasta que ambos confirman.
Dependencias: REQ-032, REQ-051
```

- **Prioridad (MoSCoW):** Should · **Iteración de desarrollo:** 1
- **Área:** Multijugador
- **En el juego original:** Solo despliegue automático con errores de índice.
- **Relacionado:** [[ANA-008]], [[ANA-003]]

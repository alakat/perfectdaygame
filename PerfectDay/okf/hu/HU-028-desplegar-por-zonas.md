---
id: HU-028
type: hu
title: "Desplegar unidades por zonas"
status: borrador
tags: [hu, multijugador, hito-H3, iteracion-1]
relations:
  traces_to: [REQ-034]
  depends_on: [HU-026, HU-020]
  related: [ANA-003]
---

# HU-028 — Desplegar unidades por zonas

```text
ID:           HU-028
Título:       Desplegar unidades por zonas
Actor:        Jugador
Acción:       coloca sus unidades en su zona de despliegue o usa el despliegue
              automático
Beneficio:    empezar la partida con la formación que ha planeado
Descripción:  Antes de empezar, cada jugador coloca sus unidades en su zona de
              despliegue del mapa Tiled; el servidor valida que las casillas sean
              transitables, libres y propias. Existe despliegue automático. El rival
              no ve el despliegue hasta que ambos confirman.
Escenario:    En la fase DESPLIEGUE Bruno coloca sus unidades a mano y Ana usa el
              despliegue automático.
Happy Path:   SubmitDeployment válido de ambos; al confirmar los dos, cada uno ve el
              despliegue del rival y la preparación pasa a LISTOS.
Errores:      Una posición fuera de la zona, ocupada o no transitable se rechaza con
              la casilla culpable; la proyección de estado no revela el despliegue
              rival antes de tiempo.
Criterios:    - Solo casillas transitables, libres y de la zona propia.
              - Despliegue automático disponible.
              - El rival no ve el despliegue hasta que ambos confirman.
Dependencias: Mandatory: HU-026, HU-020
              Weak: —
```

- **Hito:** H3 — Alfa jugable (fase F3 de [[ESP-003]])
- **Épica:** Multijugador
- **Requisitos:** [[REQ-034]]
- **Casos de test:** [[TC-156]] (camino feliz, e2e) · [[TC-157]] (camino de error, integracion)
- **Relacionado:** [[ANA-003]]

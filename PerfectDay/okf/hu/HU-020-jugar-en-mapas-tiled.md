---
id: HU-020
type: hu
title: "Jugar en mapas Tiled"
status: borrador
tags: [hu, mapas, hito-H3, iteracion-1]
relations:
  traces_to: [REQ-051]
  depends_on: [HU-019]
  related: [DEC-010, DEC-020]
---

# HU-020 — Jugar en mapas Tiled

```text
ID:           HU-020
Título:       Jugar en mapas Tiled
Actor:        Jugador
Acción:       elige uno de los mapas Tiled disponibles para la partida
Beneficio:    jugar en campos de batalla variados, incluido el 10×10 original
Descripción:  Los mapas son ficheros JSON de Tiled con capas de terreno, objetos y
              zonas de despliegue, y admiten tamaños no cuadrados. El servidor los
              carga y valida; en el MVP hay al menos 3 mapas jugables.
Escenario:    En la preparación de partida se asigna un mapa de 12×9 y ambos
              jugadores ven sus zonas de despliegue.
Happy Path:   El servidor carga y valida el mapa, lee sus zonas de despliegue y
              envía MapAssigned.
Errores:      Un mapa con terreno desconocido, sin zonas de despliegue o mal formado
              se rechaza con motivo y no se ofrece en la sala.
Criterios:    - Carga y validación de Tiled JSON en el servidor.
              - Al menos 3 mapas jugables, incluido el 10×10 original migrado.
              - Zonas de despliegue leídas del mapa.
              - Tamaños no cuadrados soportados.
Dependencias: Mandatory: HU-019
              Weak: —
```

- **Hito:** H3 — Alfa jugable (fase F3 de [[ESP-003]])
- **Épica:** Campo de batalla y mapas
- **Requisitos:** [[REQ-051]]
- **Casos de test:** [[TC-139]] (camino feliz, integracion) · [[TC-140]] (camino de error, integracion)
- **Relacionado:** [[DEC-010]], [[DEC-020]]

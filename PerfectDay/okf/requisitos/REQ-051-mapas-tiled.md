---
id: REQ-051
type: requisito
title: "Mapas en formato Tiled"
status: borrador
tags: [requisito, mapas, prioridad-must, iteracion-1]
relations:
  depends_on: [REQ-050]
  related: [ANA-003, DEC-010]
---

# REQ-051 — Mapas en formato Tiled

```text
ID:           REQ-051
Título:       Mapas en formato Tiled
Descripción:  Los mapas son ficheros JSON de Tiled con capas de terreno, objetos y
              zonas de despliegue, y admiten tamaños no cuadrados.
Criterios:    - Carga y validación de mapas Tiled JSON en el servidor.
              - Al menos 3 mapas jugables en el MVP, incluido el 10×10 original
                migrado.
              - Las zonas de despliegue se leen del mapa.
Dependencias: REQ-050
```

- **Prioridad (MoSCoW):** Must · **Iteración de desarrollo:** 1
- **Área:** Campo de batalla y mapas
- **En el juego original:** Mapas .properties 10×10 escritos a mano; los no cuadrados fallaban.
- **Relacionado:** [[ANA-003]], [[DEC-010]]

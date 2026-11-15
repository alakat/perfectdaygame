---
id: REQ-052
type: requisito
title: "Generador procedural"
status: borrador
tags: [requisito, mapas, prioridad-could, iteracion-2]
relations:
  depends_on: [REQ-050, REQ-051]
  related: [ANA-003, DEC-010]
---

# REQ-052 — Generador procedural

```text
ID:           REQ-052
Título:       Generador procedural
Descripción:  Generador de mapas con semilla basado en el algoritmo de MapTools
              (montañas agrupadas, zonas de despliegue, 1–4 caminos garantizados,
              río con puentes) con verificación de conectividad.
Criterios:    - Misma semilla → mismo mapa.
              - Conectividad entre zonas de despliegue garantizada por BFS.
              - Simetría opcional para equidad.
Dependencias: REQ-050, REQ-051
```

- **Prioridad (MoSCoW):** Could · **Iteración de desarrollo:** 2
- **Área:** Campo de batalla y mapas
- **En el juego original:** 4 generadores: solo SimpleMapGenerator estaba en uso (mapa multijugador 17×17, ruido casi uniforme); MapTools era el único que garantizaba mapas jugables y no estaba integrado.
- **Relacionado:** [[ANA-003]], [[DEC-010]]

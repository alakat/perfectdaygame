---
id: DEC-010
type: decision
title: "Terreno en datos, mapas Tiled y generador en iteración 2"
status: vigente
tags: [decision, mapas, nivel-media]
relations:
  traces_to: [REQ-050, REQ-051, REQ-052]
  related: [DEC-005, DEC-012]
---

# DEC-010 — Terreno en datos, mapas Tiled y generador en iteración 2

```text
ID:            DEC-010
Fecha:         2026-11-07
Nivel:         media
Título:        Terreno en datos, mapas Tiled y generador en iteración 2
Decisión:      Terrenos definidos en el catálogo con propiedades de juego; mapas en
               Tiled JSON multicapa (terreno, objetos, zonas de despliegue) editados
               con Tiled; un único sistema de coordenadas (x a la derecha, y hacia
               abajo). El generador procedural (base MapTools + BFS + semilla) pasa a
               la iteración 2.
Razón:         Había tres taxonomías de terreno incompatibles y ejes contradictorios.
               Tiled evita construir un editor de mapas propio. El generador no es
               imprescindible para el MVP: con 3 mapas hechos a mano basta.
Trazabilidad:  Especificación: okf/juego/ANA-003
               Requisitos/HU: REQ-050, REQ-051, REQ-052
               Código: (futuro) packages/content/maps
Relacionadas:  [[DEC-005]], [[DEC-012]]
Estado:        vigente (aprobada por Miki el 2026-11-15)
```

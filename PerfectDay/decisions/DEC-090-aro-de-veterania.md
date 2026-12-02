---
id: DEC-090
type: decision
title: "El aro de veteranía bajo la mini marca el rango de la unidad"
status: vigente
tags: [decision, arte, assets, interfaz, nivel-media]
relations:
  traces_to: [ESP-011]
  implemented_by: [okf/arte/assets/inventario/sprites.json]
  refines: [DEC-087]
  related: [DEC-086, DEC-089]
---

# DEC-090 — El aro de veteranía bajo la mini marca el rango de la unidad

```text
ID:            DEC-090
Fecha:         2026-12-02
Nivel:         media
Título:        El aro de veteranía bajo la mini marca el rango de la unidad
Decisión:      El rango de una unidad se enseña en el tablero con un aro de veteranía:
               una peana elíptica bajo sus pies, una por rango (1 a 6). La escalera se
               lee contando: hierro con 1 tachón, bronce con 2, plata con 3, oro con 1
               estrella, oro de doble reborde con 2 estrellas (héroe) y oro blanco con
               3 estrellas (héroe legendario). La banda mantiene el mismo grosor en
               todo el contorno. Los aros no llevan rojo ni azul (son los colores de bando,
               que ya da la mini) ni son un anillo dorado liso (es la marca de unidad
               activa).
Razón:         Miki (2026-12-02): «prepara algún aro o detalle vistoso para marcar el
               nivel de veteranía». Como el sprite es la identidad de la unidad
               (DEC-087), el rango no puede ir en un retrato; un aro bajo la mini se ve
               en el tablero sin tapar el sprite y sirve igual para los dos bandos.
Trazabilidad:  Especificación: ESP-011 (se actualizará al integrar)
               Código: okf/arte/assets/inventario/sprites.json (aro-rango-1 … 6)
Relacionadas:  [[DEC-087]], [[DEC-086]], [[DEC-089]]
Estado:        vigente (revisada por Miki el 2026-12-02: estrellas en los rangos 4 a 6
               en lugar de gemas, laureles y puntas; grosor de banda constante)
```

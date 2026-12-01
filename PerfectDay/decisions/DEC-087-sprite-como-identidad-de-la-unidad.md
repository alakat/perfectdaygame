---
id: DEC-087
type: decision
title: "El sprite de cuerpo entero identifica a la unidad (sin retratos por ahora)"
status: vigente
tags: [decision, interfaz, arte, roguelite, nivel-media]
relations:
  traces_to: [ESP-011]
  related: [DEC-086, DEC-039, DEC-075]
---

# DEC-087 — El sprite de cuerpo entero identifica a la unidad (sin retratos por ahora)

```text
ID:            DEC-087
Fecha:         2026-12-01
Nivel:         media
Título:        El sprite de cuerpo entero identifica a la unidad (sin retratos por ahora)
Decisión:      En la dirección «Cartucho isométrico» cada unidad se reconoce por su
               sprite de cuerpo entero, el mismo del tablero, en todas las pantallas
               (victoria, reservas, listas, orden de turnos, ventanas). No se producen
               retratos de busto aparte. Decisión provisional: puede revisarse en el
               futuro.
Razón:         Miki (2026-12-01), al elegir la victoria con la compañía en fila: «hacemos
               que el sprite sea la forma de reconocer a la unidad; así evitamos tener
               que hacer retrato y alinearlo con la unidad». Un solo arte por unidad
               reduce la producción a la mitad y elimina el riesgo de que retrato y
               sprite no se parezcan.
Trazabilidad:  Especificación: ESP-011 (se actualizará); conceptos en
               okf/arte/workflows/cartucho-v3
               Código: apps/client (spriteFor), sin cambios todavía
Relacionadas:  [[DEC-086]], [[DEC-039]], [[DEC-075]]
Estado:        vigente (provisional, decisión de Miki del 2026-12-01)
```

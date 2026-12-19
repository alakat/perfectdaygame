---
id: DEC-143
type: decision
title: "Ascensión 1: los rivales se refuerzan más deprisa cada día"
status: borrador
tags: [decision, senda, ascensiones, nivel-media]
relations:
  traces_to: [ESP-015, DEC-137]
  refines: [DEC-137]
  implemented_by: [packages/content/data/senda.json]
  related: [DEC-139, DEC-097]
---
# DEC-143 — Ascensión 1: los rivales se refuerzan más deprisa cada día

```text
ID:            DEC-143
Fecha:         2026-12-19
Nivel:         media
Título:        Ascensión 1: los rivales se refuerzan más deprisa cada día
Decisión:      La ascensión 1 pasa a ser «Los rivales se refuerzan más deprisa cada día», con el ajuste `rivales.escaladoPorDia` +0,01. Sustituye al antiguo «el plazo se adelanta», que desaparece con el plazo.
Razón:         Hacía falta una ascensión 1 que no dependa del plazo. El escalado por día (DEC-139) ya existe y es el mecanismo natural. Es una propuesta del controlador del plan, pendiente de que Miki la confirme; la alternativa que ESP-015 §3.2 apuntaba era «las noches duran una franja más». Si Miki la cambia, se registrará una decisión que sustituya a esta.
Trazabilidad:  Especificación: okf/plan/ESP-015-motor-de-eventos-y-senda-sin-plazo.md; okf/plan/PLAN-015a-senda-sin-plazo-y-reliquias.md
               Código: packages/content/data/senda.json (ascensión 1)
Relacionadas:  [[DEC-137]], [[DEC-139]], [[DEC-097]]
Estado:        borrador; pendiente de confirmación de Miki
```

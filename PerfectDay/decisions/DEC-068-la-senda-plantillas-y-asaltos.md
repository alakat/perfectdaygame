---
id: DEC-068
type: decision
title: "La Senda: plantillas de encuentro, despliegue rival y asaltos"
status: vigente
tags: [decision, roguelite, rivales, nivel-alta]
relations:
  traces_to: [ESP-010, ESP-012, REQ-079, REQ-097, HU-052, HU-067]
  implemented_by: [packages/content/data/senda.json, packages/content/src/senda.ts, packages/senda/src/rival.ts, packages/senda/src/battle.ts, packages/senda/src/types.ts]
  related: [DEC-059, DEC-067]
---

# DEC-068 — La Senda: plantillas de encuentro, despliegue rival y asaltos

```text
ID:            DEC-068
Fecha:         2026-11-20
Nivel:         alta
Título:        La Senda: plantillas de encuentro, despliegue rival y asaltos
Decisión:      El rival sale de una plantilla (núcleo, relleno, perfil de IA,
               despliegue, luces, asaltos). Oleadas y fases de jefe son batallas
               encadenadas en la misma parada, con PV y caídas arrastrados y relevo
               desde la reserva. Modifica ESP-008 §5.3; amplía DEC-059 (rivales por
               luz).
Razón:         Da superioridad numérica, variedad y jefes con fases sin tocar el
               núcleo.
Trazabilidad:  Especificación: ESP-010 §4.4 y §4.5; ESP-012 §4.4 (reglas 8 a 10, 15 y
               18)
               Requisitos/HU: REQ-079, REQ-097, HU-052, HU-067
               Código: packages/content/data/senda.json,
               packages/content/src/senda.ts, packages/senda/src/rival.ts,
               packages/senda/src/battle.ts, packages/senda/src/types.ts
Relacionadas:  [[DEC-059]], [[DEC-067]]
Estado:        vigente (aprobada por Miki el 2026-11-20)
```

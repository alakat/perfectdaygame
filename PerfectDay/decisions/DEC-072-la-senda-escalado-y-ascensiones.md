---
id: DEC-072
type: decision
title: "La Senda: escalado por día y ascensiones discretas"
status: vigente
tags: [decision, roguelite, rivales, balance, nivel-media]
relations:
  traces_to: [ESP-010, ESP-012, REQ-079, HU-052]
  implemented_by: [packages/content/data/senda.json, packages/content/src/senda.ts, packages/senda/src/rival.ts]
  related: [DEC-064, DEC-068]
---

# DEC-072 — La Senda: escalado por día y ascensiones discretas

```text
ID:            DEC-072
Fecha:         2026-11-20
Nivel:         media
Título:        La Senda: escalado por día y ascensiones discretas
Decisión:      Presupuesto rival 22 + 2 por parada, +5 % por día; mínimo y máximo de
               unidades por acto; élites × 1,2 y jefes × 1,3 en dos asaltos; siete
               ascensiones con efectos enteros. Valores para una senda sin retirada.
               Modifica valores de DEC-064.
Razón:         El rival vigente tiene 2 unidades el 89 % de las veces y la ascensión
               5 no hace nada.
Trazabilidad:  Especificación: ESP-010 §4.6; ESP-012 §4.4 (regla 18)
               Requisitos/HU: REQ-079, HU-052
               Código: packages/content/data/senda.json,
               packages/content/src/senda.ts, packages/senda/src/rival.ts
Relacionadas:  [[DEC-064]], [[DEC-068]]
Estado:        vigente (aprobada por Miki el 2026-11-20); sustituida en parte por DEC-125 (curva de presupuesto por acto en la senda larga)
```

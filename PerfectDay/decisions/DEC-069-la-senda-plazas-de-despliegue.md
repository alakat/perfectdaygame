---
id: DEC-069
type: decision
title: "La Senda: plazas de despliegue de pago"
status: vigente
tags: [decision, roguelite, economia, nivel-alta]
relations:
  traces_to: [ESP-010, ESP-011, ESP-012, REQ-080, REQ-097, HU-051, HU-067]
  implemented_by: [packages/content/data/senda.json, packages/content/src/senda.ts, packages/senda/src/market.ts, packages/senda/src/stops.ts, packages/senda/src/types.ts]
  related: [DEC-060]
---

# DEC-069 — La Senda: plazas de despliegue de pago

```text
ID:            DEC-069
Fecha:         2026-11-20
Nivel:         alta
Título:        La Senda: plazas de despliegue de pago
Decisión:      El despliegue máximo es el número de plazas: 3 al empezar, hasta 6, a
               80, 130 y 200 provisiones, permanentes, en mercados y campamentos
               (confirmado por Miki el 2026-11-20). Sin unidades temporales. Modifica
               `compania.despliegueMax`; coherente con DEC-060.
Razón:         Petición directa de Miki. Medido: una unidad más vale seis ascensos;
               debe ser la compra cara.
Trazabilidad:  Especificación: ESP-010 §5.1 a §5.4; ESP-011 §5.6; ESP-012 §4.4 (regla
               6)
               Requisitos/HU: REQ-080, REQ-097, HU-051, HU-067
               Código: packages/content/data/senda.json,
               packages/content/src/senda.ts, packages/senda/src/market.ts,
               packages/senda/src/stops.ts, packages/senda/src/types.ts
Relacionadas:  [[DEC-060]]
Estado:        vigente (aprobada por Miki el 2026-11-20)
```

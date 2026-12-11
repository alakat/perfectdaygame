---
id: DEC-066
type: decision
title: "La Senda: experiencia por participación"
status: vigente
tags: [decision, roguelite, progresion, nivel-alta]
relations:
  traces_to: [ESP-010, ESP-012, REQ-077, REQ-098, HU-044, HU-050, HU-068]
  implemented_by: [packages/content/data/senda.json, packages/content/src/senda.ts, packages/senda/src/battle.ts, packages/senda/src/stops.ts, packages/senda/src/market.ts]
  related: [DEC-064]
---

# DEC-066 — La Senda: experiencia por participación

```text
ID:            DEC-066
Fecha:         2026-11-20
Nivel:         alta
Título:        La Senda: experiencia por participación
Decisión:      «Galón» pasa a «Experiencia». Solo la gana la unidad desplegada que
               ataca, lanza un hechizo o es atacada. Valores: 10 por batalla, +5 la
               más valiosa, +5 élite, +10 jefe; umbrales 40, 100, 170 y 260. Fuera de
               una batalla la experiencia solo se compra: entrenar en el campamento o
               una opción de encuentro con coste en provisiones; ningún encuentro,
               mal encuentro ni modificador la da gratis (ESP-012 §4.4, regla 5).
               Modifica ESP-008 §6.4 y los valores de DEC-064.
Razón:         Petición directa de Miki. Medido: hoy 10 ascensos en el primer acto y
               un 15 % de desplegadas sin participar; con la curva, primer ascenso en
               la batalla 3.
Trazabilidad:  Especificación: ESP-010 §3; ESP-012 §4.4 (reglas 4 y 5)
               Requisitos/HU: REQ-077, REQ-098, HU-044, HU-050, HU-068
               Código: packages/content/data/senda.json,
               packages/content/src/senda.ts, packages/senda/src/battle.ts,
               packages/senda/src/stops.ts, packages/senda/src/market.ts
Relacionadas:  [[DEC-064]]
Estado:        vigente (aprobada por Miki el 2026-11-20); cifras de la senda larga en DEC-125: umbrales de rango 120/435/495/525
```

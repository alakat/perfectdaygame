---
id: DEC-082
type: decision
title: "La Senda v2: objetivos de calibración rebajados en muerte permanente"
status: vigente
tags: [decision, roguelite, calibracion, nivel-media]
relations:
  traces_to: [ESP-010, ESP-012, REQ-082]
  implemented_by: [apps/sim/src/senda.ts, packages/senda/src/bots/informe.ts]
  related: [DEC-074, DEC-080, DEC-064]
---

# DEC-082 — La Senda v2: objetivos de calibración rebajados en muerte permanente

```text
ID:            DEC-082
Fecha:         2026-11-21
Nivel:         media
Título:        La Senda v2: objetivos de calibración rebajados en muerte permanente
Decisión:      En el modo de muerte permanente los objetivos de calibración de
               ESP-010 §8.1 se rebajan; el modo clásico conserva los suyos.
               (1) Tasas de victoria por jugador automático (indicadores 1, 2 y 3):
               la mitad del rango que fijaba ESP-010 §8.1 para la muerte permanente
               («cauto» 15–30 % → 7,5–15 %). (2) Indicadores de progresión que
               dependen de sobrevivir (22, 23 y 24): sus límites al 70 % de los del
               clásico (22: 2–4 → 1,4–2,8; 23: 6–9 → 4,2–6,3). (3) El 30 se
               reevalúa en coherencia: más bajas es lo esperado, así que la parte
               «ganadas antes del plazo» se amplía a 50–80 %. (4) El resto de
               indicadores, igual que en ESP-010 §8.1. La calibración sigue: los
               rivales en R2 (pasos 2 a 4) y se repite el paso 1 contra estos
               objetivos; si no converge, se vuelve a parar con datos.
Razón:         Decisión de Miki del 2026-11-21 tras el cierre de R1: con los rivales
               de v1, el paso 1 no convergía en muerte permanente (indicadores 22,
               23, 24 y 30; «cauto» ganaba el 0,5 % de las sendas). Que la muerte
               permanente sea más dura y con menos progresión es parte del modo;
               exigirle los objetivos del clásico forzaba a abaratar la experiencia
               a costa del modo clásico (los indicadores 21 y 22 tiran en sentidos
               opuestos con el umbral del rango 2).
Trazabilidad:  Especificación: ESP-010 §8.1; ESP-012 §9
               Requisitos/HU: REQ-082
               Código: apps/sim/src/senda.ts, packages/senda/src/bots/informe.ts
                       (objetivos por modo del informe)
Relacionadas:  [[DEC-074]], [[DEC-080]], [[DEC-064]]
Estado:        vigente (decisión de Miki del 2026-11-21)
```

## Objetivos que cambian

| N.º | Indicador | Objetivo en muerte permanente (DEC-082) | Modo clásico (sin cambios) |
|---|---|---|---|
| 1 | Sendas ganadas por «cauto» | 7,5–15 % | 20–35 % |
| 2 | Sendas ganadas por «codicioso» | 7,5–17,5 % | 20–40 % |
| 3 | Sendas ganadas por «aleatorio» | Menos del 1 % | Menos del 2 % |
| 22 | Ascensos en el primer acto | 1,4–2,8 | 2–4 |
| 23 | Ascensos por senda ganada | 4,2–6,3 | 6–9 |
| 24 | Rango medio final de las titulares; sendas ganadas con héroe | 1,96–2,45; 7–21 % | 2,8–3,5; 10–30 % |
| 30 | Días que dura una senda ganada; ganadas antes del plazo | 2,5–3,5; 50–80 % | 2,5–3,5; 50–70 % |

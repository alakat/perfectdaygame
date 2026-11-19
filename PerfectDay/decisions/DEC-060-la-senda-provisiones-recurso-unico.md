---
id: DEC-060
type: decision
title: "La Senda: las provisiones son el único recurso y los descansos se pagan"
status: borrador
tags: [decision, roguelite, diseno-de-juego, economia, nivel-media]
relations:
  traces_to: [ESP-008, REQ-040]
  related: [DEC-055, DEC-038, DEC-061]
---

# DEC-060 — La Senda: las provisiones son el único recurso y los descansos se pagan

```text
ID:            DEC-060
Fecha:         2026-11-19
Nivel:         media
Título:        La Senda: las provisiones son el único recurso y los descansos se pagan
Decisión:      La senda tiene un solo recurso, las provisiones, que paga el mercado
               (reclutas, reliquias, enseñanzas, curas y quitar penalizaciones) y
               también cada descanso: 1 provisión por unidad un alto y 2 acampar, la
               mitad en una parada de campamento. Sin provisiones se puede descansar,
               pero no cura. Se puede descansar en el mapa antes de cada marcha, como
               máximo una vez entre parada y parada.
Razón:         Miki pidió un recurso para ir al mercado y que los descansos cuesten.
               El recurso ya existía (provisiones); que pague también el descanso crea
               la decisión «comer o comprar» y hace que una compañía grande cueste más
               de mantener. Descartado: una segunda moneda para reliquias (más
               interfaz y más calibración sin una decisión nueva; queda como
               posibilidad si un recurso no basta) y descansos que solo cuesten tiempo
               (con varios días de reloj, el tiempo solo no frena el descanso).
Trazabilidad:  Especificación: ESP-008 §8.1 y §8.3
               Requisitos/HU: REQ-040
               Código: packages/senda (previsto), packages/content/data/senda.json (previsto)
Relacionadas:  [[DEC-055]], [[DEC-038]], [[DEC-061]]
Estado:        propuesta (pendiente de revisión de Miki)
```

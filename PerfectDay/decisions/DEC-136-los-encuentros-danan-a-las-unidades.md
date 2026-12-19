---
id: DEC-136
type: decision
title: "Los encuentros dañan a las unidades: aflicciones de atributo, cicatrices y media vida"
status: vigente
tags: [decision, senda, eventos, encuentro, nivel-media]
relations:
  traces_to: [MACRO-SENDA-LARGA, ESP-014]
  refines: [DEC-130, DEC-134]
  related: [DEC-056, DEC-061, DEC-135]
---
# DEC-136 — Los encuentros dañan a las unidades

```text
ID:            DEC-136
Fecha:         2026-12-17
Nivel:         media
Título:        Los encuentros dañan a las unidades: aflicciones de atributo, cicatrices y media vida
Decisión:      Se añaden 9 encuentros negativos (24 en total: 19 negativos, 4 grises, 1 positivo) que dañan a las unidades: 5 ponen una aflicción de −1 a un atributo (ATQ, DEF, RES, MOV, INI), 3 ponen una cicatriz negativa y 1 puede quitar la mitad de la vida a una unidad. Aflicciones nuevas: Dedos helados (−1 ATQ, 3 batallas), Magulladura (−1 DEF, 2 batallas) y Frío de cripta (−1 RES, 3 batallas). La herida del 50 % supera el tope general del 30 % y solo vale como peor resultado de una tirada. Una cicatriz de encuentro no recae en una unidad con 2 cicatrices (se elige otra o se cambia por −30 % de vida) y ninguna herida de evento baja de 1 PV. Las aflicciones son de −1 y no de −2 porque los atributos base van de 1 a 4.
Razón:         Miki (2026-12-17): los encuentros apenas hacían daño a las unidades; pidió modificadores negativos de atributo, al menos 3 con cicatriz y la pérdida de media vida. El reparto de tonos de los encuentros se carga hacia lo negativo (79 %) respecto al 10/4/1 anterior; señalado a Miki.
Trazabilidad:  Especificación: okf/plan/ESP-014-eventos-de-la-senda-diseno.md §2 y §5.1
               Código: okf/plan/senda/eventos/encuentros-2.json; packages/content/data/senda.json (aflicciones nuevas, pendiente)
Relacionadas:  [[DEC-130]], [[DEC-134]], [[DEC-056]], [[DEC-061]]
Estado:        vigente; pendiente de implementar
```

---
id: DEC-140
type: decision
title: "Motor de eventos nuevo por módulos de efecto, y se programa ya"
status: vigente
tags: [decision, senda, eventos, motor, nivel-alta]
relations:
  traces_to: [ESP-015, MACRO-SENDA-LARGA]
  supersedes: [DEC-061]
  refines: [DEC-130, DEC-132, DEC-134, DEC-135, DEC-136]
  related: [DEC-066, DEC-056]
---
# DEC-140 — Motor de eventos nuevo por módulos de efecto, y se programa ya

```text
ID:            DEC-140
Fecha:         2026-12-19
Nivel:         alta
Título:        Motor de eventos nuevo por módulos de efecto, y se programa ya
Decisión:      Se sustituye el motor de encrucijadas y encuentros por uno nuevo: un módulo por efecto, tirada de 2 o 3 resultados con probabilidades ocultas y modificadores, condiciones de aparición y de opción, y cadenas de eventos. Las fichas de diseño se exportan a los datos del juego. Se programa ya, sin esperar a que Miki juegue La Senda v2 y las olas 5 a 7, que quedan sustituidas por la senda nueva. Datos cerrados: El patio de Brisa 60/30/10 (15 de experiencia, 10, subir de nivel); la pared de encargos de Dunna da Tier C y su patio la enseñanza de arma existente; la Hermana Ysolde invitada es una Curandera de rango 2 que ocupa plaza, no gana experiencia y se retira si cae; el Lobo mítico es una unidad especial permanente de rango 1 que cuenta para el tope de 6.
Razón:         Miki validó 54 fichas y añadió mecánicas (cadena de Dunna, invitada, unidad especial, subir de nivel, piezas legendarias) que el motor actual no admite; sus validaciones prohíben además cicatrices, reliquias y tiradas en los encuentros. Descartado ampliar el motor actual.
Trazabilidad:  Especificación: okf/plan/ESP-015-motor-de-eventos-y-senda-sin-plazo.md §2, §6 y §7
               Código: packages/senda/src/effects.ts, stops.ts, run.ts; packages/content/src/senda.ts; okf/plan/senda/eventos
Sustituye a:   DEC-061 (probabilidad visible y límites de los malos encuentros)
Relacionadas:  [[DEC-130]], [[DEC-132]], [[DEC-134]], [[DEC-135]], [[DEC-136]]
Estado:        vigente; pendiente de implementar
```

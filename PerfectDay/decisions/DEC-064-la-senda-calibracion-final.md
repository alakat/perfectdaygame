---
id: DEC-064
type: decision
title: "La Senda: calibración final (ronda 3)"
status: vigente
tags: [decision, roguelite, balance, nivel-media]
relations:
  supersedes: [DEC-063]
  traces_to: [ESP-008, ESP-009, REQ-075]
  implemented_by: [packages/content/data/senda.json, packages/senda/src/bots]
  related: [DEC-055, DEC-056, DEC-059]
---

# DEC-064 — La Senda: calibración final (ronda 3)

```text
ID:            DEC-064
Fecha:         2026-11-19
Nivel:         media
Título:        La Senda: calibración final (ronda 3)
Decisión:      Sobre DEC-063: rivales.candidatos 8 → 3, rivales.jefes.mult 1 → 0,85
               y caidas.pvRetorno 0,6 → 0,4. Se mantienen 3 minutos por UT y el
               plazo 5040 (mediodía del día 4). El jugador automático codicioso
               elige el botín por lo que le rinde (vendas bajo el 50 % de PV,
               galón si asciende, si no provisiones) en lugar de una prioridad
               fija. La tabla final se mide en la ascensión 0 con las compañías
               iniciales; las desbloqueables y las ascensiones van aparte.
Razón:         Con 1 000 sendas cumplen 9 de 14 indicadores de ESP-008 §14 (eran 6
               en la línea base de R3): senda ganada en 3,3 días, 61,6 % antes del
               plazo, 38,9 % de batallas de noche o crepúsculo, parada mediana de
               derrota la 8. Al límite: victorias de cauto 24,5 % (25-40 %) y días
               perfectos 0,79 (0,8-1,5). No se arreglan con números y necesitan
               una regla que decida Miki tras jugar: ventaja de luz 1,3 puntos
               (con afinidad ±3 llega a 11-13); muertes 0 (cauto no despliega
               malheridas); Los Cazadores 6,7 % frente a La Guardia 40,1 % (con
               lancero en lugar de druida, 28,5 %); la ascensión 5 no tiene efecto
               (el ×1,2 del jefe final nunca añade una unidad); el hito de Los
               Noctámbulos es inalcanzable (0 de 6 000 sendas).
Trazabilidad:  Especificación: ESP-008 §14; ESP-009 §6
               Requisitos/HU: REQ-075
               Código: packages/content/data/senda.json, packages/senda/src/bots
Sustituye a:   DEC-063
Relacionadas:  [[DEC-055]], [[DEC-056]], [[DEC-059]]
Estado:        vigente (2026-11-19; pendiente de la prueba jugando de Miki)
```

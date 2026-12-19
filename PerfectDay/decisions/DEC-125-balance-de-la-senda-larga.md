---
id: DEC-125
type: decision
title: "Balance de la senda larga"
status: vigente
tags: [decision, senda, balance, nivel-media]
relations:
  supersedes: [DEC-072]
  traces_to: [PLAN-OLAS-5-8, MACRO-SENDA-LARGA]
  implemented_by: [packages/content/data/senda.json, packages/senda/src/rival.ts]
  related: [DEC-137, DEC-065, DEC-066, DEC-072, DEC-083, DEC-096, DEC-097]
---
# DEC-125 — Balance de la senda larga

```text
ID:            DEC-125
Fecha:         2026-12-10
Nivel:         media
Título:        Balance de la senda larga
Decisión:      Presupuesto rival por acto: base 22 en v2, más 0/15/30 por acto y 0,8 por etapa. Escalado por día 0,017 y refuerzo diario 0,033. Jefes con un rango más y multiplicador 1,6 (el final 1,8). Plazo 330 tramos (ascensión 1: −30); vigilia, marchas y recargo sin cambio. Umbrales de experiencia 120/435/495/525. Provisiones por batalla 8 y por élite 13. Plazas a 240/340/460. Acampar cuesta 3 por unidad. El día perfecto pide 5 batallas. Puntuación 35/70/100. Noctámbulos con 30 batallas. compania.supervivencia.vitFactor = 1,3.
Razón:         Una senda de unas 39 paradas tiene que seguir siendo ganable sin que el final se dispare (con +3,4 por parada el último jefe era imposible). Sin vitFactor salen 5,3 muertes por senda ganada (el objetivo es de 1 a 3), pero eso choca con DEC-096: está pendiente de Miki.
Trazabilidad:  Especificación: okf/plan/PLAN-olas-5-a-8.md (ola 7); tests/data/ola7-calibracion.md
               Código: packages/content/data/senda.json, packages/senda/src/rival.ts (rama perfectday/exp-ola7)
Sustituye a:   DEC-072 en la curva de presupuesto por parada
Relacionadas:  [[DEC-065]], [[DEC-066]], [[DEC-072]], [[DEC-083]], [[DEC-096]], [[DEC-097]]
Estado:        vigente en la rama experimental; vitFactor pendiente de Miki (choca con DEC-096). Nota: plazo, recargo y vigilia retirados por DEC-137 (2026-12-19); el resto sigue vigente
```

---
id: DEC-141
type: decision
title: "Catálogo de reliquias por Tier: 27 piezas nuevas"
status: vigente
tags: [decision, senda, reliquias, tier, nivel-media]
relations:
  traces_to: [ESP-015, MACRO-SENDA-LARGA]
  refines: [DEC-133]
  implemented_by: [packages/content/data/senda.json, packages/content/src/senda.ts, apps/client/src/art/ui.ts, apps/client/src/art/arte-manifiesto.json]
  related: [DEC-140, DEC-137]
---
# DEC-141 — Catálogo de reliquias por Tier: 27 piezas nuevas

```text
ID:            DEC-141
Fecha:         2026-12-19
Nivel:         media
Título:        Catálogo de reliquias por Tier: 27 piezas nuevas
Decisión:      Las 32 piezas actuales son de Tier B. Se añaden 27: 9 reliquias y 4 maldiciones de Tier C, 2 pactos de Tier B, 6 reliquias de Tier A y el Metal especial (pieza de encargo), 3 de Tier S y 2 piezas legendarias de unidad (arma y armadura de Dunna). El Brasero pasa a reducir a la mitad el riesgo de encuentro al raso en lugar de anularlo.
Razón:         Las fichas aprobadas dan y quitan reliquias de Tier C, A y S que no existían. Miki aprobó el diseño el 2026-12-19.
Trazabilidad:  Especificación: okf/plan/ESP-015-motor-de-eventos-y-senda-sin-plazo.md §9
               Código: packages/content/data/senda.json (reliquias); packages/content/src/senda.ts;
                       apps/client/src/art/ui.ts y arte-manifiesto.json (iconos)
               Tests: TC-1425 a TC-1430
Relacionadas:  [[DEC-133]], [[DEC-140]], [[DEC-137]]
Estado:        vigente. PLAN-015a añade 19 de las 27 (las que usan efectos ya existentes o los de la tarea 9-10); las 8 restantes (candil_de_sebo, dados_de_hueso, sombra_pegajosa, cascabel_roto, llave_del_carcelero, catalejo_del_ultimo_vigia y las dos legendarias) y el cambio del Brasero quedan para PLAN-015b, 015c y 015d
```

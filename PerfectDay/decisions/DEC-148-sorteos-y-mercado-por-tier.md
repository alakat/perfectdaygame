---
id: DEC-148
type: decision
title: "Sorteos y mercado solo de Tier C y B; encargo fuera; precioMercado en todos los precios"
status: vigente
tags: [decision, senda, reliquias, tier, mercado, nivel-media]
relations:
  traces_to: [ESP-015]
  refines: [DEC-141]
  implemented_by: [packages/senda/src/effects.ts, packages/senda/src/market.ts, packages/senda/src/stops.ts, packages/senda/src/battle.ts, packages/senda/src/run.ts, packages/senda/src/core.ts]
  related: [DEC-133, DEC-080, DEC-149]
---
# DEC-148 — Sorteos y mercado solo de Tier C y B; encargo fuera; precioMercado en todos los precios

```text
ID:            DEC-148
Fecha:         2026-12-19
Nivel:         media
Título:        Sorteos y mercado solo de Tier C y B; encargo fuera; precioMercado en todos los precios
Decisión:      Las reliquias de Tier A y S y las de encargo no salen nunca en el mercado ni en un «azar»: relicPool (effects.ts, reexportada por market.ts) filtra clase, Tier {C, B}, encargo y las ya tenidas. Lo usan el mercado, los sorteos «reliquia azar» y «pacto azar» (pacto: también C y B), el botín de élite y jefe y la disponibilidad de la opción. Un id concreto sí admite cualquier Tier. Las maldiciones al azar no se filtran por Tier pero nunca son de encargo (relicPool con los cuatro Tier, en resolveVisible y applyEffects). El efecto precioMercado multiplica todos los precios del mercado (reclutas, reliquias, enseñanzas, curar, quitar, plaza) antes de redondear hacia arriba una sola vez. quitaAfliccionTrasBatalla actúa solo al ganar, tras la cura y antes de restar duración, sobre unidades al azar con aflicción (rngFor(seed, "reliquia", paradaId, "quitaAfliccion")). afliccionAlEmpezar se aplica al desplegar el primer asalto (no en relevos), sobre una unidad desplegada al azar (rngFor(seed, "reliquia", paradaId, relicId, índice del efecto), para que dos efectos de la misma reliquia sorteen por separado) y solo con la luz indicada. sinCicatrices hace que addScar no haga nada (la caída se aplica igual).
Razón:         Las piezas A, S y de encargo se consiguen por encargo o fichas, no por azar (DEC-141). Un único redondeo evita que el descuento acumulado de dos reliquias se pierda por redondeos intermedios (0,9 x 0,85 = 0,765).
Trazabilidad:  Especificación: okf/plan/ESP-015-motor-de-eventos-y-senda-sin-plazo.md §9
               Código: packages/senda/src/effects.ts, market.ts, stops.ts, battle.ts, run.ts, core.ts
Sustituye a:   (ninguna; refina DEC-141)
Relacionadas:  [[DEC-141]], [[DEC-133]], [[DEC-080]], [[DEC-149]] (precisa sinCicatrices y el alcance de precioMercado)
Estado:        vigente
```

Nota: [[DEC-149]] precisa esta decisión: sinCicatrices solo bloquea cicatrices negativas y salva de la muerte por cicatrices llenas; precioMercado es vivo y solo se aplica en la parada de mercado (no en el campamento).

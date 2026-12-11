---
id: DEC-085
type: decision
title: "La Senda: ajustes de balance de unidades en senda.json (asesino)"
status: vigente
tags: [decision, roguelite, calibracion, unidades, nivel-media]
relations:
  traces_to: [ESP-010, ESP-012, REQ-082]
  implemented_by: [packages/content/data/senda.json, packages/content/src/senda.ts, packages/senda/src/catalog.ts, packages/senda/src/run.ts]
  related: [DEC-083, DEC-082, DEC-074, DEC-005]
---

# DEC-085 — La Senda: ajustes de balance de unidades en senda.json (asesino)

```text
ID:            DEC-085
Fecha:         2026-11-21
Nivel:         media
Título:        La Senda: ajustes de balance de unidades en senda.json (asesino)
Decisión:      senda.json admite `ajustesUnidad` (unidad del catálogo base → atributo →
               entero de −5 a 5 que se suma a su atributo base, con suelo en 0). Se
               aplica en los catálogos de La Senda (`rivalCatalog`, del que salen los
               rivales y las batallas, y `companyCatalog`, del que salen las unidades
               de la compañía), como la supervivencia de DEC-083: no toca catalog.json,
               rules-core ni los demás modos. Primer uso: el asesino (`unit.assassin`)
               pierde 1 de FUE en La Senda. Las sendas guardadas conservan los
               atributos con que se crearon sus unidades.
Razón:         Miki: «los asesinos están muy desbalanceados» (2026-11-21). Medido con el
               simulador (política «cauto», semillas 1..200 por compañía y 200 duelos
               por par): el asesino de la compañía hacía el doble de daño y de bajas por
               batalla que la media (1 036 frente a 501 PV; 1,89 frente a 0,94 bajas) y
               ganaba el 72 % de los duelos 1 contra 1; como rival base (canteras) era
               el más letal. La causa está en catalog.json (dagas de fuerza 3 con FUE 2
               e INI 3), pero cambiarlo afectaría a todos los modos, y senda.json no
               podía redefinir unidades base (solo `unit.rival_*`). Descartados: tocar
               catalog.json (afecta a todos los modos), la afinidad de luz (no cambia
               nada medible) y sacarlo solo de las canteras (no corrige la compañía).
               Después (mismas semillas): 844 frente a 527 PV y 1,70 frente a 1,01
               bajas por batalla, 63 % de duelos 1v1; rival base 296 PV. Indicadores
               (100 sendas por política y compañía): «cauto» 11 % en muerte permanente
               y 28,7 % en clásico (en rango); el 34 entra en rango; el 6 (78,1 %) y el
               23 (4,12) quedan justo por debajo de su mínimo: los recalibra S.
Trazabilidad:  Especificación: ESP-010 §4 (catálogo derivado); ESP-012 §4.3
               Requisitos/HU: REQ-082
               Código: packages/content/data/senda.json, packages/content/src/senda.ts,
                       packages/senda/src/catalog.ts (withUnitAdjustments),
                       packages/senda/src/run.ts (validación)
Relacionadas:  [[DEC-083]], [[DEC-082]], [[DEC-074]], [[DEC-005]]
Estado:        vigente (ajuste pedido por Miki el 2026-11-21; número calibrable); sustituida en parte por DEC-096 (2026-12-08), solo con el conjunto de reglas v2; sigue vigente para v1
```

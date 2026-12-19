---
id: DEC-149
type: decision
title: "sinCicatrices solo bloquea cicatrices negativas y salva de la muerte por cicatrices; precioMercado vivo y solo en el mercado"
status: vigente
tags: [decision, senda, reliquias, cicatrices, mercado, nivel-media]
relations:
  traces_to: [ESP-015, TC-1423, TC-1427, TC-1428, TC-1429]
  refines: [DEC-148, DEC-141]
  implemented_by: [packages/senda/src/core.ts, packages/senda/src/battle.ts, packages/senda/src/prevision.ts, packages/senda/src/market.ts, packages/senda/src/types.ts, packages/senda/src/run.ts, packages/content/data/senda.json, apps/client/src/game/senda/efectos.ts, apps/client/src/ui/senda.css]
  related: [DEC-080, DEC-079, DEC-054]
---
# DEC-149 — sinCicatrices solo bloquea cicatrices negativas y salva de la muerte por cicatrices; precioMercado vivo y solo en el mercado

```text
ID:            DEC-149
Fecha:         2026-12-19
Nivel:         media
Título:        sinCicatrices solo bloquea cicatrices negativas y salva de la muerte por cicatrices; precioMercado vivo y solo en el mercado
Decisión:      1) sinCicatrices (Sudario de Santa Irsa): addScar no aplica la cicatriz sorteada si su delta es negativo; las de delta >= 0 se aplican. En el modo clásico, una malherida con las cicatrices llenas que cae NO muere (causa «cicatrices»): la siguiente cicatriz simplemente no se aplica y vuelve como cualquier caída. La previsión (fallRisks) no anuncia riesgo («cicatriz» ni «muerte») con la reliquia. El Sudario lleva soloModo «clasico» (con muerte permanente no tiene efecto). Texto: «tus unidades no reciben cicatrices negativas».
               2) precioMercado se aplica a todo lo que se compra con provisiones en una parada de MERCADO (reclutas, reliquias, enseñanzas, curar, quitar y plaza) y se calcula en vivo: cada artículo guarda su precioBase (sin el factor) y refreshMarket pone el precio con las reliquias del momento, así que ganar el Sello en ese mercado abarata lo que queda (lo vendido conserva lo que costó). No se aplica en el campamento (plaza, recluta, entrenar): slotOffer solo lleva el factor con fase «mercado». Texto: «en el mercado cobran un N % menos», derivado del factor (DEC-079).
               3) afliccionAlEmpezar sortea entre las desplegadas ordenadas por key, como quitaAfliccionTrasBatalla: el orden del despliegue no elige la unidad (DEC-054).
               4) Cabecera compacta: en pantallas de hasta 1000 px (donde parte en varias líneas) el reloj reserva siempre una línea fina debajo para «Acabarías en …», que antes tapaba la segunda línea (provisiones, plazas, modo, semilla); así no tapa nada y la cabecera no cambia de alto al previsualizar (DEC-137).
Razón:         Revisión final de PLAN-015a. Sin el filtro, el Sudario anunciaba cicatrices que no llegaban y mataba por cicatrices llenas, contradiciendo su descripción; bloquear las positivas castigaría al jugador. Con muerte permanente no hay cicatrices, por eso solo clásico. El mercado «en vivo» es lo que el jugador espera al comprar un descuento; limitarlo al mercado mantiene el nombre del efecto. Descartado: recalcular la parada entera (cambiaría los sorteos) o reescalar coste/factor (pierde precisión con el redondeo).
Trazabilidad:  Especificación: okf/plan/ESP-015-motor-de-eventos-y-senda-sin-plazo.md §9
               Requisitos/HU: TC-1423, TC-1427, TC-1428, TC-1429
               Código: packages/senda/src/core.ts (blocksScars, addScar), battle.ts, prevision.ts (fallRisks), market.ts (refreshMarket, marketPending, slotOffer), types.ts (ArticuloMercado.precioBase), run.ts; packages/content/data/senda.json; apps/client/src/game/senda/efectos.ts, apps/client/src/ui/senda.css
Sustituye a:   (ninguna; precisa la parte de sinCicatrices y precioMercado de DEC-148)
Relacionadas:  [[DEC-148]], [[DEC-141]], [[DEC-080]], [[DEC-079]], [[DEC-054]]
Estado:        vigente
```

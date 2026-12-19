---
id: TC-1430
type: test
title: "Las 19 piezas nuevas del catálogo y su efecto"
status: vigente
tags: [test, happy-path, error-path, nivel-unitario, senda, plan-015a, reliquias]
relations:
  traces_to: [DEC-141, DEC-148, ESP-015]
  implemented_by: [packages/content/src/senda-v2.test.ts, packages/senda/test/relics.test.ts, packages/content/data/senda.json, apps/client/src/art/ui.ts, apps/client/src/art/arte-manifiesto.json]
  depends_on: [DS-OLA7]
---

# TC-1430 — Las 19 piezas nuevas del catálogo y su efecto

- **Tipo:** camino feliz y de error
- **Nivel:** unitario (Vitest)
- **Requisito:** [[DEC-141]], [[DEC-148]] y [[ESP-015]] §9.1 a §9.5.
- **Datos de prueba:** senda.json real (51 piezas) y catálogo de unidades; compañía de guardia con rangos, clases (arquero, asesino) y atributos ajustados por caso; luz de la parada forzada a día o noche. Dataset: [[DS-OLA7]].
- **Pasos:** Validar el catálogo con `parseSendaConfig` y comprobar Tier, clase, nombre, descripción e `iconId` de cada pieza nueva. Para cada pieza, comparar la partida con y sin ella usando la utilidad de la pieza existente equivalente: `unitAttrs` (atributos, filtros y luz), batalla ganada (cura, provisiones, aflicciones), `restOptions` (cura de descanso), `recruitPrice` (precio de mercado), despliegue de noche y de día (aflicción al empezar), `deploySlots` (plazas), `addScar` (cicatrices) y `relicPool` (encargo).
- **Resultado esperado:** 51 piezas; Tier y clase según ESP-015 §9; solo el Metal especial es de encargo y no tiene efectos. Hebilla de latón +1 DEF solo a rango 1; Silbato de trampero +1 INI solo a arqueros y asesinos; Saquito de sal +1 RES de noche y nada de día; Odre remendado cura un 5 %; Zurrón de buhonero +2 provisiones; Yesca seca cura un 25 % más al descansar; Sello del barón precio x 0,9; Moneda falsa −1 provisión; Frío en los huesos −1 RES de noche; Diente de huargo +1 ATQ y −1 DEF; Vasija sellada +1 AM y Deslumbrada a una unidad al empezar de noche (ninguna de día); Yelmo del vigía +1 DEF; Hoja de Torrenegra +1 ATQ solo a rango 2 o más; Lámpara de Santa Irsa anula la pena de luz de diurnas y nocturnas y conserva la ventaja; Relicario de sal cura un 10 % y quita una aflicción; Arca de la capataz +6 provisiones y precio x 0,85; Metal especial sin efecto y fuera de todo sorteo; Corona del vigía +1 plaza en batalla, élite y jefe y +1 INI; Sudario de Santa Irsa sin cicatrices. Caminos de error: los filtros no suman a las unidades que no los cumplen, los efectos con luz no actúan con la otra luz y la pieza de encargo no entra en ningún sorteo.
- **Evidencia:** `tests/evidence/<fecha>/TC-1430/` (catalogo-51-piezas.json, efectos-por-pieza.json, iconos-reliquias-nuevas.png). Los iconos se generan en `okf/arte/assets` (hojas `hoja-reliquias-3` y `hoja-reliquias-4`) y TC-819 comprueba sus glifos de respaldo.

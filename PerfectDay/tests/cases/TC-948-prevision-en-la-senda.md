---
id: TC-948
type: test
title: "Previsión de golpes en La Senda: armas rivales y origen de los ajustes"
status: vigente
tags: [test, happy-path, camino-alternativo, nivel-unitario, ola-1, prevision, dano]
relations:
  traces_to: [ESP-012, ESP-007]
  implemented_by: [packages/senda/test/prevision-golpes.test.ts, packages/senda/src/fuentes.ts, packages/rules-core/src/preview.ts]
  related: [DEC-095, DEC-048, DEC-079]
---

# TC-948 — Previsión de golpes en La Senda: armas rivales y origen de los ajustes

- **Tipo:** camino feliz y alternativos
- **Nivel:** unitario (Vitest, función pura)
- **Historia de usuario o requisito:** [[ESP-012]], [[ESP-007]]; propuesta D-4 (previsión de golpes en el núcleo, DEC-095).
- **Datos de prueba:** contexto real de La Senda (catalog.json, senda.json y mapas); 14 sendas (semillas 1..14, las tres compañías, las tres luces) llevadas a su primera batalla con `battleSetup`, con las rivales acercadas a la compañía; 12 sendas más con una reliquia de atributo, una cicatriz, una aflicción y un modificador de batalla añadidos.
- **Pasos:** por cada unidad, acción y hasta tres objetivos, pedir `previewStrike` con el catálogo de la batalla y resolver 150 veces con el motor; pedir `strikeSources` y sumar los orígenes de cada atributo; pedir el desglose con y sin `fuentes`.
- **Resultado esperado:** todo golpe y contraataque del motor cae en [min, max], también con las armas propias de los rivales de la senda (impacto base y mínimo distintos), y la media del objetivo queda cerca del valor esperado; para toda unidad y atributo, base del catálogo + suma de orígenes = atributo con el que entra en la batalla; aparecen las causas rango, cicatriz, reliquia, aflicción, afinidad y modificador, todas con nombre; `fuentes` no cambia ninguna cifra y sus ajustes aparecen como sumandos «ajuste» cuya suma sigue reconstruyendo bruto e impacto.
- **Evidencia:** `tests/evidence/<fecha>/TC-948/` (JSON) y salida de Vitest en `tests/results/unit.json`.

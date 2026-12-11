---
id: TC-947
type: test
title: "Amenazas sobre una casilla: quién llega, con qué acción y en qué UT"
status: vigente
tags: [test, happy-path, camino-alternativo, nivel-unitario, ola-1, prevision, dano]
relations:
  traces_to: [ESP-007, HU-033]
  implemented_by: [packages/rules-core/test/preview.test.ts, packages/rules-core/src/threats.ts]
  related: [DEC-095, DEC-048, DEC-079]
---

# TC-947 — Amenazas sobre una casilla: quién llega, con qué acción y en qué UT

- **Tipo:** camino feliz y alternativos
- **Nivel:** unitario (Vitest, función pura)
- **Historia de usuario o requisito:** [[ESP-007]], [[HU-033]]; propuesta D-4 (previsión de golpes en el núcleo, DEC-095).
- **Datos de prueba:** soldado A1 en (4,4) rodeado de cinco rivales: soldado adyacente, arquero a distancia 3, goliat lejos, hechicero con cuatro hechizos de daño y druida (cura y daga); goliat con hacha junto a un soldado para el ataque preparado.
- **Pasos:** pedir `threatsAt` sobre la casilla de A1; repetir sin movimiento, sin PM, sobre una casilla vacía para cada bando, fuera del campo y con la partida terminada; encolar un ataque preparado y volver a pedir.
- **Resultado esperado:** una entrada por rival y acción dañina, con la UT de su próxima activación en la pila, `ahora` según llegue desde su casilla o tenga que moverse, la casilla `desde` y a la que apunta, ordenadas por UT y sin unidades del bando amenazado; el goliat lejano y la cura no aparecen; cada amenaza es un golpe que `previewStrike` acepta con ese `from` y que alcanza a A1. [alternativo] Sin movimiento solo quedan las de alcance inmediato; sin PM no hay hechizos; el área se marca `porArea`; el ataque preparado previsto da `utImpacto` = UT + preparación y, ya en la pila, sale con `enCola` y su UT de impacto.
- **Evidencia:** `tests/evidence/<fecha>/TC-947/amenazas.json` (JSON) y salida de Vitest en `tests/results/unit.json`.

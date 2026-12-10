---
id: TC-1404
type: test
title: "Textos del combate sin jerga y explicados (unitario, cliente)"
status: vigente
tags: [test, happy-path, error, nivel-unitario, ola6]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO, ANALISIS-FEEDBACK-DANO]
  implemented_by: [apps/client/test/ola6-hallazgos.test.ts, apps/client/src/game/textosCombate.ts, apps/client/src/game/senda/textosBatalla.ts, apps/client/src/game/combatLog.ts, apps/client/src/ui/combate/acciones.ts]
  related: [DEC-079, DEC-084]
---

# TC-1404 — Textos del combate sin jerga y explicados (unitario, cliente)

- **Tipo:** camino feliz, alternativo y error
- **Nivel:** unitario (Vitest, cliente)
- **Historia de usuario o requisito:** [[ESP-011]]; ola 6 de [[PEND-EXP-CARTUCHO]] (hallazgos de combate de [[ANALISIS-FEEDBACK-DANO]]).
- **Datos de prueba:** partida hot-seat (semilla 7, Soldado contra Asesino); eventos fabricados de movimiento, carga, muerte por veneno y fin; previsión de recompensa fabricada.
- **Pasos:** describir los eventos; textos de rechazo; terrenos del catálogo; acciones de la activa sin actuar y tras mover; textos de recompensa, participación y riesgo.
- **Resultado esperado:** ninguna línea lleva coordenadas, ids, códigos ni «bando A/B»; el árbol es transitable y cuesta como la hierba; Esperar «suma N UT», Terminar «sin actuar: como Esperar» y, tras mover, «no suma UT»; «¡A por ellos!» «N %: 1 paso extra»; un motivo desconocido con jerga da el texto genérico.
- **Evidencia:** `tests/evidence/<fecha>/TC-1404/*.json`.

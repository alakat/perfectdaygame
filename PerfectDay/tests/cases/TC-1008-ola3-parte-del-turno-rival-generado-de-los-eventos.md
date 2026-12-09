---
id: TC-1008
type: test
title: "Parte del turno rival generado de los eventos"
status: vigente
tags: [test, happy-path, nivel-unitario, exp-ola3, parte-del-turno-rival, a-01]
relations:
  traces_to: [ESP-011]
  implemented_by: [apps/client/test-v2/ola3-feedback.test.ts, apps/client/src/game/parteRival.ts]
  related: [DEC-079]
---

# TC-1008 — Parte del turno rival generado de los eventos

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest, proyecto client-v2)
- **Historia de usuario o requisito:** [[ESP-011]] (interfaz de combate); ola 3 del análisis de feedback (`okf/plan/ANALISIS-feedback-y-dano.md`: D-5, A-01, A-02, A-09).
- **Datos de prueba:** partida de práctica v2 (semilla 4) jugada por la IA en los dos bandos, evento a evento, con el bando A como propio.
- **Pasos:** pasar cada evento al `RecolectorParte` con el estado anterior; cuando devuelve un lote, componer `parteDelRival` y compararlo con la ventana real (del fin de una activación de A al siguiente inicio de A).
- **Resultado esperado:** el parte sale solo al volver a tocar a A y solo si actuó algún rival; tiene una acción por activación rival en orden; los PV perdidos por A son exactamente la suma de golpes, hechizos y estados sobre A en la ventana; las frases dicen «golpea a … con …: −N PV».
- **Evidencia:** `tests/evidence/<fecha>/TC-1008/partes.json`.

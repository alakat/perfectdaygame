---
id: TC-1009
type: test
title: "Parte del turno rival: espera, contraataque, caída, crítico, sucesos fuera de una activación y hot-seat"
status: vigente
tags: [test, camino-alternativo, error, nivel-unitario, exp-ola3, parte-del-turno-rival, a-01]
relations:
  traces_to: [ESP-011]
  implemented_by: [apps/client/test-v2/ola3-feedback.test.ts, apps/client/src/game/parteRival.ts]
  related: [DEC-079]
---

# TC-1009 — Parte del turno rival: espera, contraataque, caída, crítico, sucesos fuera de una activación y hot-seat

- **Tipo:** alternativo y error
- **Nivel:** unitario (Vitest, proyecto client-v2)
- **Historia de usuario o requisito:** [[ESP-011]] (interfaz de combate); ola 3 del análisis de feedback (`okf/plan/ANALISIS-feedback-y-dano.md`: D-5, A-01, A-02, A-09).
- **Datos de prueba:** eventos sintéticos sobre una partida v2: B1 se mueve, golpea crítico a A1 (12 PV), recibe un contraataque (4 PV) y A1 cae; un veneno quita 3 PV a A1 entre activaciones; B2 solo espera.
- **Pasos:** componer el parte con A propio, sin ninguna activación rival, y con los dos bandos propios (hot-seat).
- **Resultado esperado:** B1: «se acerca y golpea a … (crítico), cae; recibe un contraataque: −4 PV»; B2: «… espera»; el veneno va a sucesos; caídos: A1; PV perdidos 15; sin activación rival o en hot-seat no hay parte (null) y el recolector nunca lo devuelve.
- **Evidencia:** `tests/evidence/<fecha>/TC-1009/parte-sintetico.json`.

---
id: TC-530
type: test
title: "Jugadores automáticos en la senda completa"
status: vigente
tags: [test, happy-path, nivel-integracion, ola-3, senda]
relations:
  traces_to: [REQ-075, ESP-009]
  implemented_by: [packages/senda/test/bots-senda.test.ts]
---

# TC-530 — Jugadores automáticos en la senda completa

- **Tipo:** camino feliz
- **Nivel:** integración (vitest)
- **Requisito:** [[REQ-075]] (carril S, ESP-009 §6)
- **Datos de prueba:** senda.json real; semillas 1 a 20 con las compañías iniciales alternadas; las tres políticas (aleatorio, cauto y codicioso).
- **Pasos:** jugar 20 sendas completas por política con runSenda (mapa ramificado, campamento, mercado, encrucijadas y malos encuentros).
- **Resultado esperado:** todas terminan en victoria o derrota con `error: null` y sin abandonar; la evidencia cuenta las paradas visitadas por tipo y los malos encuentros.
- **Evidencia:** `tests/evidence/<fecha>/TC-530/sendas.json`.

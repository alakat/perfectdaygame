---
id: TC-923
type: test
title: "La marca de la activa bota con animaciones y queda fija con movimiento reducido"
status: vigente
tags: [test, camino-alternativo, nivel-e2e, exp-cartucho, pendientes, p-02]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO]
  implemented_by: [tests/e2e/exp-cartucho-pendientes-tablero.spec.ts, apps/client/src/board/Board.ts]
  related: [DEC-077, DEC-042]
---

# TC-923 — La marca de la activa bota con animaciones y queda fija con movimiento reducido

- **Tipo:** camino alternativo (preferencia de movimiento reducido)
- **Nivel:** E2E (Playwright, 1600×900)
- **Historia de usuario o requisito:** [[ESP-011]]; pendiente P-02 de [[PEND-EXP-CARTUCHO]].
- **Datos de prueba:** La partida de TC-922 con `anim=1`; después, `prefers-reduced-motion: reduce` emulado.
- **Pasos:** Leer la flecha dos veces separadas 330 ms → emular movimiento reducido y recargar → repetir.
- **Resultado esperado:** Con animaciones `animada` es verdadero y la flecha cambia de altura; con movimiento reducido `animada` es falso y la flecha no se mueve.
- **Evidencia:** `tests/evidence/<fecha>/EXP-CARTUCHO/TC-923/01-activa-animada.png`; `tests/evidence/<fecha>/EXP-CARTUCHO/TC-923/02-activa-movimiento-reducido.png`. Copia para revisión: `okf/arte/exp-arte/pt-TC-923-01-activa-animada.png`; `okf/arte/exp-arte/pt-TC-923-02-activa-movimiento-reducido.png`.

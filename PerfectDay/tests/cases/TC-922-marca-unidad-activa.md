---
id: TC-922
type: test
title: "Marca de la unidad activa: flecha dorada sobre la cabeza y anillo a los pies"
status: vigente
tags: [test, happy-path, nivel-e2e, exp-cartucho, pendientes, p-02]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO]
  implemented_by: [tests/e2e/exp-cartucho-pendientes-tablero.spec.ts, apps/client/src/board/Board.ts, apps/client/src/ui/BoardView.tsx]
  related: [DEC-077, DEC-086, DEC-091]
---

# TC-922 — Marca de la unidad activa: flecha dorada sobre la cabeza y anillo a los pies

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1600×900)
- **Historia de usuario o requisito:** [[ESP-011]]; pendiente P-02 de [[PEND-EXP-CARTUCHO]].
- **Datos de prueba:** Partida de práctica `?modo=practica&semilla=7&ia=40&anim=0&ejercito=soldier,goliath,archer,mage` (sin animaciones).
- **Pasos:** Esperar el turno → leer `__pdMarcaActiva` → capturar con el encuadre, con zoom de rueda sobre la activa y alejado → terminar la activación.
- **Resultado esperado:** La marca está en la unidad activa de la ventana de la unidad; la punta de la flecha va centrada y más de 60 px sobre los pies; el anillo mide más de 70 px de ancho (rodea base y aro); sin animaciones no se mueve; tras terminar, pasa a la nueva activa.
- **Evidencia:** `tests/evidence/<fecha>/EXP-CARTUCHO/TC-922/01-activa-encuadre.png`; `tests/evidence/<fecha>/EXP-CARTUCHO/TC-922/02-activa-zoom-cerca.png`; `tests/evidence/<fecha>/EXP-CARTUCHO/TC-922/03-activa-zoom-lejos.png`. Copia para revisión: `okf/arte/exp-arte/pt-TC-922-01-activa-encuadre.png`; `okf/arte/exp-arte/pt-TC-922-02-activa-zoom-cerca.png`; `okf/arte/exp-arte/pt-TC-922-03-activa-zoom-lejos.png`.

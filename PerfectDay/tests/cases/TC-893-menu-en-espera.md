---
id: TC-893
type: test
title: "Turno del rival: el menú de acciones sigue en su sitio, en espera"
status: vigente
tags: [test, alternativo, nivel-e2e, combate, exp-cartucho, menu-acciones]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-cartucho-menu.spec.ts, apps/client/src/ui/MatchScreen.tsx]
  related: [DEC-086]
---

# TC-893 — Turno del rival: el menú de acciones sigue en su sitio, en espera

- **Tipo:** camino alternativo
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[ESP-011]]; menú fijo de la petición del 2026-12-03 ([[DEC-086]] regla 5 modificada).
- **Datos de prueba:** Ninguno inyectado: práctica `semilla=7`, ejército `soldier,lancer,archer`, IA con 4 s de espera por jugada (`ia=4000`) para ver su turno, 1600×900.
- **Pasos:** En el turno propio, anotar el sitio del menú → «Terminar» hasta que juegue la IA → comprobar el menú → abrir el menú «Ajustes».
- **Resultado esperado:** Con «Turno de la IA», el menú sigue en el mismo sitio, con la clase de espera (`cc-menu--espera`, atenuado) y las acciones apagadas («No es tu turno»); en el menú «Ajustes», «Jugada de la IA» está apagada.
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-893/01-turno-del-rival-menu-en-espera.png`.

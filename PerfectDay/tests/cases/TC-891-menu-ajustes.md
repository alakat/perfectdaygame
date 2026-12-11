---
id: TC-891
type: test
title: "Menú «Ajustes» de la partida: abre, cierra y cada conmutador funciona"
status: vigente
tags: [test, happy-path, nivel-e2e, combate, exp-cartucho, ajustes]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-cartucho-menu.spec.ts, apps/client/src/ui/MatchScreen.tsx]
  related: [DEC-086, DEC-053, DEC-042, DEC-078]
---

# TC-891 — Menú «Ajustes» de la partida: abre, cierra y cada conmutador funciona

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[ESP-011]]; petición de Miki del 2026-12-03: los controles que había sobre la iniciativa pasan a un menú de ajustes del juego.
- **Datos de prueba:** Ninguno inyectado: práctica `semilla=7`, ejército `soldier,lancer,archer`, 1600×900.
- **Pasos:** Comprobar que fuera del menú no hay conmutadores y que la iniciativa empieza bajo el botón «Ajustes» (con el icono `ui.accion.ajustes`) → abrir (`ajustes-abrir`) → Sonido (dos veces) → Deshacer movimiento (dos veces; preferencia `pd.borrador`) → Zona de peligro (encender y apagar) → Jugada de la IA → cerrar con el aspa → abrir y cerrar con Escape → marcar «IA juega por mí», cerrar, ver que la partida avanza sola, abrir y desmarcar → botón «?» de la leyenda.
- **Resultado esperado:** El popup `ajustes-menu` contiene `leyenda-abrir`, `sonido`, `pref-borrador`, `zona-peligro`, `ia-paso` e `ia-por-mi`, cada uno con su comportamiento de siempre; se cierra con el aspa y con Escape; «IA juega por mí» sigue jugando con el menú cerrado; el «?» cierra el menú y abre la leyenda de iconos.
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-891/` (01-boton-ajustes.png … 05-leyenda-desde-ajustes.png).

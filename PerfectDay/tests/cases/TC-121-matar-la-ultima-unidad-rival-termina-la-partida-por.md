---
id: TC-121
type: test
title: "Matar la última unidad rival termina la partida por aniquilación"
status: borrador
tags: [test, hu, happy-path, nivel-unitario, hito-H1, pendiente-implementacion]
relations:
  traces_to: [HU-011, REQ-011]
---

# TC-121 — Matar la última unidad rival termina la partida por aniquilación

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest sobre el paquete afectado, sin red ni UI)
- **Historia de usuario:** [[HU-011]] — Ganar la partida por aniquilación
- **Requisitos:** [[REQ-011]]
- **Hito:** H1 — Simulación determinista (se implementa en la fase F1)
- **Datos de prueba:** Bando B con una sola unidad con 10 PV restantes; ataque de A con daño ≥ 10.
- **Pasos:** Decidir Attack y avanzar.
- **Resultado esperado:** Eventos UnidadMuerta y PartidaTerminada{ganador: A, motivo: aniquilacion}.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-121/` (log y JSON de Vitest con las aserciones del caso).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

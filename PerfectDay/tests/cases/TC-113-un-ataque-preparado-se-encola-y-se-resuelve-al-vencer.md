---
id: TC-113
type: test
title: "Un ataque preparado se encola y se resuelve al vencer"
status: borrador
tags: [test, hu, happy-path, nivel-unitario, hito-H1, pendiente-implementacion]
relations:
  traces_to: [HU-007, REQ-007]
---

# TC-113 — Un ataque preparado se encola y se resuelve al vencer

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest sobre el paquete afectado, sin red ni UI)
- **Historia de usuario:** [[HU-007]] — Lanzar un ataque preparado
- **Requisitos:** [[REQ-007]]
- **Hito:** H1 — Simulación determinista (se implementa en la fase F1)
- **Datos de prueba:** Goliat con hacha (preparación 6 UT) adyacente a un enemigo en tiempo 20.
- **Pasos:** Decidir Attack con el hacha y avanzar la pila hasta UT 26.
- **Resultado esperado:** PreparedAttackQueued en UT 26 y, al vencer, AtaqueResuelto con tiradas registradas.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-113/` (log y JSON de Vitest con las aserciones del caso).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

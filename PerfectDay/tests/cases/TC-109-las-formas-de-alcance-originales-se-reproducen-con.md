---
id: TC-109
type: test
title: "Las formas de alcance originales se reproducen con primitivas"
status: borrador
tags: [test, hu, happy-path, nivel-unitario, hito-H1, pendiente-implementacion]
relations:
  traces_to: [HU-005, REQ-004, REQ-005]
---

# TC-109 — Las formas de alcance originales se reproducen con primitivas

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest sobre el paquete afectado, sin red ni UI)
- **Historia de usuario:** [[HU-005]] — Atacar a una unidad enemiga
- **Requisitos:** [[REQ-004]], [[REQ-005]]
- **Hito:** H1 — Simulación determinista (se implementa en la fase F1)
- **Datos de prueba:** Primitivas: cruz radio 1, cruz radio 2 y Manhattan 2–3 con exclusión (1,1); centro en (5,5) de un campo 11×11.
- **Pasos:** Listar casillas alcanzables de cada forma y validar ataques a cada casilla listada y a una no listada.
- **Resultado esperado:** 4, 8 y 16 casillas respectivamente; la validación acepta exactamente las listadas (sin divergencias).
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-109/` (log y JSON de Vitest con las aserciones del caso).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

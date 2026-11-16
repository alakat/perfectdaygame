---
id: TC-123
type: test
title: "Una carga exitosa concede movimiento extra con tirada registrada"
status: borrador
tags: [test, hu, happy-path, nivel-unitario, hito-H1, pendiente-implementacion]
relations:
  traces_to: [HU-012, REQ-012]
---

# TC-123 — Una carga exitosa concede movimiento extra con tirada registrada

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest sobre el paquete afectado, sin red ni UI)
- **Historia de usuario:** [[HU-012]] — Cargar con «¡A por ellos!»
- **Requisitos:** [[REQ-012]]
- **Hito:** H1 — Simulación determinista (se implementa en la fase F1)
- **Datos de prueba:** Unidad con MOV 3; semilla tal que la primera tirada (0.2) < p1; datos por defecto.
- **Pasos:** Decidir la intención de carga.
- **Resultado esperado:** Evento con la tirada 0.2 y movimiento extra concedido; casillas alcanzables recalculadas.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-123/` (log y JSON de Vitest con las aserciones del caso).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

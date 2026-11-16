---
id: TC-101
type: test
title: "Al morir una unidad se eliminan de la pila sus activaciones y ataques preparados"
status: borrador
tags: [test, hu, error-path, nivel-unitario, hito-H1, pendiente-implementacion]
relations:
  traces_to: [HU-001, REQ-001]
---

# TC-101 — Al morir una unidad se eliminan de la pila sus activaciones y ataques preparados

- **Tipo:** camino de error
- **Nivel:** unitario (Vitest sobre el paquete afectado, sin red ni UI)
- **Historia de usuario:** [[HU-001]] — Jugar según la pila de activación
- **Requisitos:** [[REQ-001]]
- **Hito:** H1 — Simulación determinista (se implementa en la fase F1)
- **Datos de prueba:** Estado con la unidad D con activación en UT 15 y un ataque preparado en UT 18; D recibe daño ≥ VIT en UT 9.
- **Pasos:** Aplicar el evento de muerte de D y seguir avanzando la pila.
- **Resultado esperado:** Ningún suceso de D se procesa tras su muerte; la pila no contiene ya identificadores de D.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-101/` (log y JSON de Vitest con las aserciones del caso).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

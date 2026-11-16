---
id: TC-100
type: test
title: "La pila de activación procesa los sucesos por UT con desempate estable"
status: borrador
tags: [test, hu, happy-path, nivel-unitario, hito-H1, pendiente-implementacion]
relations:
  traces_to: [HU-001, REQ-001]
---

# TC-100 — La pila de activación procesa los sucesos por UT con desempate estable

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest sobre el paquete afectado, sin red ni UI)
- **Historia de usuario:** [[HU-001]] — Jugar según la pila de activación
- **Requisitos:** [[REQ-001]]
- **Hito:** H1 — Simulación determinista (se implementa en la fase F1)
- **Datos de prueba:** Estado con 3 unidades: A (próxima activación en UT 10), B (UT 10, insertada después) y C (UT 7); un ataque preparado en UT 12.
- **Pasos:** Llamar repetidamente a advance() y registrar el orden de sucesos procesados.
- **Resultado esperado:** Orden C(7), A(10), B(10), ataque preparado(12); cada suceso con su identificador estable.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-100/` (log y JSON de Vitest con las aserciones del caso).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

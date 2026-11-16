---
id: TC-107
type: test
title: "Mover a una casilla no alcanzable u ocupada se rechaza sin cambiar el estado"
status: borrador
tags: [test, hu, error-path, nivel-unitario, hito-H1, pendiente-implementacion]
relations:
  traces_to: [HU-004, REQ-003]
---

# TC-107 — Mover a una casilla no alcanzable u ocupada se rechaza sin cambiar el estado

- **Tipo:** camino de error
- **Nivel:** unitario (Vitest sobre el paquete afectado, sin red ni UI)
- **Historia de usuario:** [[HU-004]] — Mover una unidad por el campo de batalla
- **Requisitos:** [[REQ-003]]
- **Hito:** H1 — Simulación determinista (se implementa en la fase F1)
- **Datos de prueba:** Mismo mapa; intenciones Move a (0,2) (ocupada), a (4,4) (coste > MOV) y a (9,9) (fuera del campo).
- **Pasos:** Llamar a decide() con cada intención.
- **Resultado esperado:** Tres RuleError con códigos distintos; el estado es idéntico (comparación estructural) al anterior.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-107/` (log y JSON de Vitest con las aserciones del caso).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

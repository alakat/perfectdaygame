---
id: TC-126
type: test
title: "Una clase de unidad con pesos que no suman 1 se rechaza al validar el catálogo"
status: borrador
tags: [test, hu, error-path, nivel-unitario, hito-H1, pendiente-implementacion]
relations:
  traces_to: [HU-013, REQ-014, REQ-021]
---

# TC-126 — Una clase de unidad con pesos que no suman 1 se rechaza al validar el catálogo

- **Tipo:** camino de error
- **Nivel:** unitario (Vitest sobre el paquete afectado, sin red ni UI)
- **Historia de usuario:** [[HU-013]] — Progresar por rango según la clase de unidad
- **Requisitos:** [[REQ-014]], [[REQ-021]]
- **Hito:** H1 — Simulación determinista (se implementa en la fase F1)
- **Datos de prueba:** Catálogo de prueba con una clase cuyos pesos suman 0.95 (como el MAGICAN original).
- **Pasos:** Validar el catálogo con el esquema de contenido.
- **Resultado esperado:** Error con fichero, ruta (classes.<id>.weights) y causa; el catálogo no se carga.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-126/` (log y JSON de Vitest con las aserciones del caso).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

---
id: TC-124
type: test
title: "Una carga fallida penaliza en UT y no se admite un cuarto intento"
status: borrador
tags: [test, hu, error-path, nivel-unitario, hito-H1, pendiente-implementacion]
relations:
  traces_to: [HU-012, REQ-012]
---

# TC-124 — Una carga fallida penaliza en UT y no se admite un cuarto intento

- **Tipo:** camino de error
- **Nivel:** unitario (Vitest sobre el paquete afectado, sin red ni UI)
- **Historia de usuario:** [[HU-012]] — Cargar con «¡A por ellos!»
- **Requisitos:** [[REQ-012]]
- **Hito:** H1 — Simulación determinista (se implementa en la fase F1)
- **Datos de prueba:** Semilla con tirada de fallo en el primer intento; otro caso con 3 éxitos seguidos.
- **Pasos:** Decidir la carga y, en el segundo caso, un cuarto intento.
- **Resultado esperado:** Penalización en UT según datos y fin de activación; el cuarto intento se rechaza con MAX_INTENTOS.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-124/` (log y JSON de Vitest con las aserciones del caso).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

---
id: TC-130
type: test
title: "Un fichero de origen corrupto aborta la migración sin catálogo parcial"
status: borrador
tags: [test, hu, error-path, nivel-unitario, hito-H1, pendiente-implementacion]
relations:
  traces_to: [HU-015, REQ-025]
---

# TC-130 — Un fichero de origen corrupto aborta la migración sin catálogo parcial

- **Tipo:** camino de error
- **Nivel:** unitario (Vitest sobre el paquete afectado, sin red ni UI)
- **Historia de usuario:** [[HU-015]] — Migrar el contenido original
- **Requisitos:** [[REQ-025]]
- **Hito:** H1 — Simulación determinista (se implementa en la fase F1)
- **Datos de prueba:** Copia de los datos de origen con un .properties de arma truncado.
- **Pasos:** Ejecutar la migración.
- **Resultado esperado:** Exit distinto de 0 con el nombre del fichero; no existe catálogo de salida.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-130/` (log y JSON de Vitest con las aserciones del caso).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

---
id: TC-128
type: test
title: "Una referencia rota en el catálogo produce un error con fichero, ruta y causa"
status: borrador
tags: [test, hu, error-path, nivel-unitario, hito-H1, pendiente-implementacion]
relations:
  traces_to: [HU-014, REQ-020]
---

# TC-128 — Una referencia rota en el catálogo produce un error con fichero, ruta y causa

- **Tipo:** camino de error
- **Nivel:** unitario (Vitest sobre el paquete afectado, sin red ni UI)
- **Historia de usuario:** [[HU-014]] — Cargar un catálogo de contenido validado
- **Requisitos:** [[REQ-020]]
- **Hito:** H1 — Simulación determinista (se implementa en la fase F1)
- **Datos de prueba:** Copia del catálogo con un arma que referencia el alcance inexistente 'cruz-radio-9'.
- **Pasos:** Cargar el catálogo.
- **Resultado esperado:** Error único con fichero, ruta (weapons.<id>.range) y causa 'referencia inexistente'; no se cierra el proceso sin mensaje.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-128/` (log y JSON de Vitest con las aserciones del caso).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

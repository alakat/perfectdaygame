---
id: TC-173
type: test
title: "La validación del manifiesto detecta arte ausente o sin origen permitido"
status: borrador
tags: [test, hu, error-path, nivel-unitario, hito-H3, pendiente-implementacion]
relations:
  traces_to: [HU-036, REQ-065]
---

# TC-173 — La validación del manifiesto detecta arte ausente o sin origen permitido

- **Tipo:** camino de error
- **Nivel:** unitario (Vitest sobre el paquete afectado, sin red ni UI)
- **Historia de usuario:** [[HU-036]] — Aprobar y usar el arte pixel art
- **Requisitos:** [[REQ-065]]
- **Hito:** H3 — Alfa jugable (se implementa en la fase F3)
- **Datos de prueba:** Manifiesto con un icono de estado inexistente en disco y un asset sin campo de origen.
- **Pasos:** Ejecutar el validador del manifiesto contra el catálogo.
- **Resultado esperado:** Errores ARTE_AUSENTE y ORIGEN_NO_DECLARADO con id y ruta.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-173/` (log y JSON de Vitest con las aserciones del caso).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

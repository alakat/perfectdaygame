---
id: TC-171
type: test
title: "La ficha refleja la muerte de la unidad mostrada"
status: borrador
tags: [test, hu, error-path, nivel-e2e, hito-H3, pendiente-implementacion]
relations:
  traces_to: [HU-035, REQ-063]
---

# TC-171 — La ficha refleja la muerte de la unidad mostrada

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright con dos navegadores y proveedor OAuth falso)
- **Historia de usuario:** [[HU-035]] — Consultar la ficha de unidad
- **Requisitos:** [[REQ-063]]
- **Hito:** H3 — Alfa jugable (se implementa en la fase F3)
- **Datos de prueba:** Ficha abierta de una unidad que muere por un ataque del rival.
- **Pasos:** Recibir el evento UnidadMuerta.
- **Resultado esperado:** La ficha indica 'muerta' y no muestra atributos obsoletos; capturas antes y después.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-171/` (capturas Playwright (inicio, punto clave, fin), traza y log de consola).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

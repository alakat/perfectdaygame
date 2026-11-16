---
id: TC-165
type: test
title: "La pila visible retira los sucesos de una unidad muerta"
status: borrador
tags: [test, hu, error-path, nivel-e2e, hito-H2, pendiente-implementacion]
relations:
  traces_to: [HU-032, REQ-061]
---

# TC-165 — La pila visible retira los sucesos de una unidad muerta

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright con dos navegadores y proveedor OAuth falso)
- **Historia de usuario:** [[HU-032]] — Ver la pila de activación
- **Requisitos:** [[REQ-061]]
- **Hito:** H2 — Vertical slice (se implementa en la fase F2)
- **Datos de prueba:** Partida en la que una unidad con activación y ataque preparado en cola va a morir.
- **Pasos:** Ejecutar el ataque letal.
- **Resultado esperado:** Las entradas de la unidad muerta desaparecen en el mismo refresco; capturas antes y después.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-165/` (capturas Playwright (inicio, punto clave, fin), traza y log de consola).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

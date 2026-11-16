---
id: TC-164
type: test
title: "La pila visible muestra los próximos sucesos y resalta la unidad al pasar el ratón"
status: borrador
tags: [test, hu, happy-path, nivel-e2e, hito-H2, pendiente-implementacion]
relations:
  traces_to: [HU-032, REQ-061]
---

# TC-164 — La pila visible muestra los próximos sucesos y resalta la unidad al pasar el ratón

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright con dos navegadores y proveedor OAuth falso)
- **Historia de usuario:** [[HU-032]] — Ver la pila de activación
- **Requisitos:** [[REQ-061]]
- **Hito:** H2 — Vertical slice (se implementa en la fase F2)
- **Datos de prueba:** Partida del vertical slice con un ataque preparado en cola.
- **Pasos:** Observar la pila, pasar el ratón por una entrada y jugar una intención.
- **Resultado esperado:** ≥5 entradas con icono, nombre y UT; el ataque preparado se distingue; la unidad se resalta; la pila cambia tras el evento; capturas.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-164/` (capturas Playwright (inicio, punto clave, fin), traza y log de consola).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

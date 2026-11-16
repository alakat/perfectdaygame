---
id: TC-176
type: test
title: "Dos navegadores distintos completan una partida a 1280×720"
status: borrador
tags: [test, hu, happy-path, nivel-e2e, hito-H5, pendiente-implementacion]
relations:
  traces_to: [HU-038, REQ-070]
---

# TC-176 — Dos navegadores distintos completan una partida a 1280×720

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright con dos navegadores y proveedor OAuth falso)
- **Historia de usuario:** [[HU-038]] — Jugar desde el navegador sin instalar nada
- **Requisitos:** [[REQ-070]]
- **Hito:** H5 — Iteración cerrada (se implementa en la fase F5)
- **Datos de prueba:** Playwright con proyectos chromium y firefox (webkit como Safari) a 1280×720; proveedor OAuth falso.
- **Pasos:** Ana (firefox) y Bruno (chromium) juegan la partida guionizada del vertical slice.
- **Resultado esperado:** Partida terminada en ambos; 0 errores de consola; capturas de cada navegador.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-176/` (capturas Playwright (inicio, punto clave, fin), traza y log de consola).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

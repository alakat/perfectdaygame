---
id: TC-177
type: test
title: "Por debajo de la resolución mínima se avisa en vez de romper la interfaz"
status: borrador
tags: [test, hu, error-path, nivel-e2e, hito-H5, pendiente-implementacion]
relations:
  traces_to: [HU-038, REQ-070]
---

# TC-177 — Por debajo de la resolución mínima se avisa en vez de romper la interfaz

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright con dos navegadores y proveedor OAuth falso)
- **Historia de usuario:** [[HU-038]] — Jugar desde el navegador sin instalar nada
- **Requisitos:** [[REQ-070]]
- **Hito:** H5 — Iteración cerrada (se implementa en la fase F5)
- **Datos de prueba:** Ventana de 1024×600.
- **Pasos:** Abrir el juego.
- **Resultado esperado:** Aviso de resolución mínima visible; captura.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-177/` (capturas Playwright (inicio, punto clave, fin), traza y log de consola).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

---
id: TC-172
type: test
title: "El tablero muestra tiles y sprites de la biblioteca de arte"
status: borrador
tags: [test, hu, happy-path, nivel-e2e, hito-H3, pendiente-implementacion]
relations:
  traces_to: [HU-036, REQ-065]
---

# TC-172 — El tablero muestra tiles y sprites de la biblioteca de arte

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright con dos navegadores y proveedor OAuth falso)
- **Historia de usuario:** [[HU-036]] — Aprobar y usar el arte pixel art
- **Requisitos:** [[REQ-065]]
- **Hito:** H3 — Alfa jugable (se implementa en la fase F3)
- **Datos de prueba:** Biblioteca de arte con manifiesto aprobado; partida del vertical slice con dos clases por bando.
- **Pasos:** Cargar la partida y capturar el tablero.
- **Resultado esperado:** Transiciones de terreno visibles; sprites por clase en colores de bando; iconos en la barra de acciones; captura.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-172/` (capturas Playwright (inicio, punto clave, fin), traza y log de consola).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

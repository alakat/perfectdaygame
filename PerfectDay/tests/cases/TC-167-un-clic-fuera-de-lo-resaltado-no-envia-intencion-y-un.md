---
id: TC-167
type: test
title: "Un clic fuera de lo resaltado no envía intención y un rechazo se muestra"
status: borrador
tags: [test, hu, error-path, nivel-e2e, hito-H2, pendiente-implementacion]
relations:
  traces_to: [HU-033, REQ-060]
---

# TC-167 — Un clic fuera de lo resaltado no envía intención y un rechazo se muestra

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright con dos navegadores y proveedor OAuth falso)
- **Historia de usuario:** [[HU-033]] — Usar el tablero con resaltados
- **Requisitos:** [[REQ-060]]
- **Hito:** H2 — Vertical slice (se implementa en la fase F2)
- **Datos de prueba:** Misma partida; servidor de test configurado para rechazar el siguiente Attack.
- **Pasos:** Clic en una casilla no resaltada; después un Attack válido que el servidor rechaza.
- **Resultado esperado:** Ningún mensaje enviado en el primer clic (traza de red); aviso con el motivo en el segundo y tablero sin cambios.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-167/` (capturas Playwright (inicio, punto clave, fin), traza y log de consola).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

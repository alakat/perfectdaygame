---
id: TC-146
type: test
title: "Un jugador reconecta a mitad de partida al estado exacto"
status: borrador
tags: [test, hu, happy-path, nivel-e2e, hito-H2, pendiente-implementacion]
relations:
  traces_to: [HU-023, REQ-036]
---

# TC-146 — Un jugador reconecta a mitad de partida al estado exacto

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright con dos navegadores y proveedor OAuth falso)
- **Historia de usuario:** [[HU-023]] — Reconectar a una partida en curso
- **Requisitos:** [[REQ-036]]
- **Hito:** H2 — Vertical slice (se implementa en la fase F2)
- **Datos de prueba:** Partida del vertical slice en curso; ventana de reconexión 120 s.
- **Pasos:** Cerrar el contexto de Bruno tras 3 eventos, el rival juega un evento más y Bruno reabre la sesión.
- **Resultado esperado:** Ana ve 'desconectado'; Bruno recupera el estado con los 4 eventos; capturas antes, durante y después.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-146/` (capturas Playwright (inicio, punto clave, fin), traza y log de consola).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

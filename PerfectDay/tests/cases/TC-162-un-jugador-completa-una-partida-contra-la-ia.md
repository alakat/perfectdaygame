---
id: TC-162
type: test
title: "Un jugador completa una partida contra la IA"
status: borrador
tags: [test, hu, happy-path, nivel-e2e, hito-H3, pendiente-implementacion]
relations:
  traces_to: [HU-031, REQ-040, REQ-041]
---

# TC-162 — Un jugador completa una partida contra la IA

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright con dos navegadores y proveedor OAuth falso)
- **Historia de usuario:** [[HU-031]] — Jugar una partida contra la IA
- **Requisitos:** [[REQ-040]], [[REQ-041]]
- **Hito:** H3 — Alfa jugable (se implementa en la fase F3)
- **Datos de prueba:** Proveedor OAuth falso con 'ana'; ejército fijo de 4 unidades; mapa 10×10; semilla 3.
- **Pasos:** Ana inicia partida contra la IA y juega hasta el final (con guion de intenciones).
- **Resultado esperado:** La IA actúa en sus turnos; PartidaTerminada visible; capturas de inicio, turno de la IA y fin.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-162/` (capturas Playwright (inicio, punto clave, fin), traza y log de consola).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

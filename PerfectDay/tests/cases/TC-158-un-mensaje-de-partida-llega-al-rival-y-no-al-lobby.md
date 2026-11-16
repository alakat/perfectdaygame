---
id: TC-158
type: test
title: "Un mensaje de partida llega al rival y no al lobby"
status: borrador
tags: [test, hu, happy-path, nivel-e2e, hito-H3, pendiente-implementacion]
relations:
  traces_to: [HU-029, REQ-037]
---

# TC-158 — Un mensaje de partida llega al rival y no al lobby

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright con dos navegadores y proveedor OAuth falso)
- **Historia de usuario:** [[HU-029]] — Chatear en el lobby y en la partida
- **Requisitos:** [[REQ-037]]
- **Hito:** H3 — Alfa jugable (se implementa en la fase F3)
- **Datos de prueba:** Partida de 'ana' y 'bruno' en curso; 'carla' en el lobby.
- **Pasos:** Ana envía un mensaje en el chat de partida y otro en el del lobby.
- **Resultado esperado:** Bruno ve el de partida; Carla solo ve el del lobby; capturas de los tres navegadores.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-158/` (capturas Playwright (inicio, punto clave, fin), traza y log de consola).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

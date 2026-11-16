---
id: TC-148
type: test
title: "Un jugador inicia sesión con el proveedor OAuth falso y llega al lobby"
status: borrador
tags: [test, hu, happy-path, nivel-e2e, hito-H3, pendiente-implementacion]
relations:
  traces_to: [HU-024, REQ-038]
---

# TC-148 — Un jugador inicia sesión con el proveedor OAuth falso y llega al lobby

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright con dos navegadores y proveedor OAuth falso)
- **Historia de usuario:** [[HU-024]] — Iniciar sesión con OAuth
- **Requisitos:** [[REQ-038]]
- **Hito:** H3 — Alfa jugable (se implementa en la fase F3)
- **Datos de prueba:** Entorno de test con proveedor OAuth falso; usuario 'ana' sin alias.
- **Pasos:** Abrir el juego, iniciar sesión, elegir alias 'Ana' y entrar.
- **Resultado esperado:** Lobby visible con alias 'Ana'; capturas del login, del alias y del lobby.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-148/` (capturas Playwright (inicio, punto clave, fin), traza y log de consola).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

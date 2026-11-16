---
id: TC-181
type: test
title: "docker compose levanta el juego con healthcheck en verde"
status: borrador
tags: [test, hu, happy-path, nivel-e2e, hito-H5, pendiente-implementacion]
relations:
  traces_to: [HU-040, REQ-072, REQ-073, REQ-074]
---

# TC-181 — docker compose levanta el juego con healthcheck en verde

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright con dos navegadores y proveedor OAuth falso)
- **Historia de usuario:** [[HU-040]] — Construir, probar y desplegar de forma reproducible
- **Requisitos:** [[REQ-072]], [[REQ-073]], [[REQ-074]]
- **Hito:** H5 — Iteración cerrada (se implementa en la fase F5)
- **Datos de prueba:** docker-compose del repositorio con configuración de test.
- **Pasos:** docker compose up -d, esperar al healthcheck y abrir el cliente.
- **Resultado esperado:** Servicios healthy; el cliente carga la pantalla de login; captura.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-181/` (capturas Playwright (inicio, punto clave, fin), traza y log de consola).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

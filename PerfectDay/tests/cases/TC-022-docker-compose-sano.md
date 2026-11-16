---
id: TC-022
type: test
title: "Docker Compose levanta servidor y cliente sanos"
status: vigente
tags: [test, f0, happy-path]
relations:
  traces_to: [REQ-074, REQ-073]
---

# TC-022 — Docker Compose levanta servidor y cliente sanos

- **Tipo:** camino feliz
- **Nivel:** Despliegue (Docker Compose)
- **Data set:** Sin datos: imágenes construidas desde el código.
- **Pasos:** `docker compose up -d --build`; esperar healthchecks; GET http://localhost:8080/api/health.
- **Resultado esperado:** Ambos servicios healthy; /api/health devuelve status ok a través de nginx; salida de `docker compose ps` y respuesta como evidencia.
- **Ejecución:** `python3 tests/run_tests.py` (requiere Docker en marcha; si no lo está, queda como NO EJECUTADO, no como PASS).

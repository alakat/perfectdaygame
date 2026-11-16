---
id: TC-182
type: test
title: "Un test fallido y un servidor que no arranca se detectan"
status: borrador
tags: [test, hu, error-path, nivel-integracion, hito-H5, pendiente-implementacion]
relations:
  traces_to: [HU-040, REQ-072, REQ-073, REQ-074]
---

# TC-182 — Un test fallido y un servidor que no arranca se detectan

- **Tipo:** camino de error
- **Nivel:** integración (Vitest con servidor real en memoria y cliente falso de protocolo)
- **Historia de usuario:** [[HU-040]] — Construir, probar y desplegar de forma reproducible
- **Requisitos:** [[REQ-072]], [[REQ-073]], [[REQ-074]]
- **Hito:** H5 — Iteración cerrada (se implementa en la fase F5)
- **Datos de prueba:** Caso de test forzado a fallar; servidor arrancado con una variable obligatoria ausente.
- **Pasos:** Ejecutar el lanzador de tests y docker compose up.
- **Resultado esperado:** El informe marca FAIL ese caso y ejecuta el resto; el servicio queda unhealthy con log del motivo.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-182/` (log de mensajes enviados/recibidos por el cliente falso y JSON de resultados).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

---
id: TC-179
type: test
title: "Mensajes sobredimensionados, ráfagas y secretos en el repositorio se detectan"
status: borrador
tags: [test, hu, error-path, nivel-integracion, hito-H5, pendiente-implementacion]
relations:
  traces_to: [HU-039, REQ-071]
---

# TC-179 — Mensajes sobredimensionados, ráfagas y secretos en el repositorio se detectan

- **Tipo:** camino de error
- **Nivel:** integración (Vitest con servidor real en memoria y cliente falso de protocolo)
- **Historia de usuario:** [[HU-039]] — Protegerse de entradas maliciosas
- **Requisitos:** [[REQ-071]]
- **Hito:** H5 — Iteración cerrada (se implementa en la fase F5)
- **Datos de prueba:** Cliente falso que envía un mensaje de 1 MB y 200 mensajes en 1 s; escaneo de secretos sobre el árbol del repositorio.
- **Pasos:** Enviar los mensajes; ejecutar el escáner de secretos.
- **Resultado esperado:** Rechazos TAMAÑO y FRECUENCIA y desconexión del abusador; la otra sesión sigue; el escáner no encuentra secretos.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-179/` (log de mensajes enviados/recibidos por el cliente falso y JSON de resultados).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

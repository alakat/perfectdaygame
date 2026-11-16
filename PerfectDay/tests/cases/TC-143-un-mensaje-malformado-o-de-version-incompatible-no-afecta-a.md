---
id: TC-143
type: test
title: "Un mensaje malformado o de versión incompatible no afecta a la sala"
status: borrador
tags: [test, hu, error-path, nivel-integracion, hito-H2, pendiente-implementacion]
relations:
  traces_to: [HU-021, REQ-030, REQ-035]
---

# TC-143 — Un mensaje malformado o de versión incompatible no afecta a la sala

- **Tipo:** camino de error
- **Nivel:** integración (Vitest con servidor real en memoria y cliente falso de protocolo)
- **Historia de usuario:** [[HU-021]] — Enviar intenciones al servidor autoritativo
- **Requisitos:** [[REQ-030]], [[REQ-035]]
- **Hito:** H2 — Vertical slice (se implementa en la fase F2)
- **Datos de prueba:** Cliente falso que envía v=99, otro mensaje sin payload y un JSON con un objeto serializado arbitrario.
- **Pasos:** Enviar los mensajes y después una intención válida del jugador activo.
- **Resultado esperado:** Rejected VERSION y ESQUEMA para los tres; la intención válida posterior se procesa con normalidad.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-143/` (log de mensajes enviados/recibidos por el cliente falso y JSON de resultados).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

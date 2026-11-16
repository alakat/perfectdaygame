---
id: TC-142
type: test
title: "El servidor rechaza intenciones inválidas de un cliente falso"
status: borrador
tags: [test, hu, error-path, nivel-integracion, hito-H2, pendiente-implementacion]
relations:
  traces_to: [HU-021, REQ-030, REQ-035]
---

# TC-142 — El servidor rechaza intenciones inválidas de un cliente falso

- **Tipo:** camino de error
- **Nivel:** integración (Vitest con servidor real en memoria y cliente falso de protocolo)
- **Historia de usuario:** [[HU-021]] — Enviar intenciones al servidor autoritativo
- **Requisitos:** [[REQ-030]], [[REQ-035]]
- **Hito:** H2 — Vertical slice (se implementa en la fase F2)
- **Datos de prueba:** Sala en memoria; cliente falso B envía Move fuera de su turno, Attack con una unidad de A y un mensaje duplicado (mismo seq).
- **Pasos:** Enviar los tres mensajes y comparar el estado antes y después.
- **Resultado esperado:** Rejected NO_ES_TU_TURNO y NO_ES_TU_UNIDAD; el duplicado se ignora devolviendo lastSeq; estado idéntico.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-142/` (log de mensajes enviados/recibidos por el cliente falso y JSON de resultados).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

---
id: TC-103
type: test
title: "El servidor ignora el coste en UT declarado por el cliente"
status: borrador
tags: [test, hu, error-path, nivel-integracion, hito-H1, pendiente-implementacion]
relations:
  traces_to: [HU-002, REQ-002]
---

# TC-103 — El servidor ignora el coste en UT declarado por el cliente

- **Tipo:** camino de error
- **Nivel:** integración (Vitest con servidor real en memoria y cliente falso de protocolo)
- **Historia de usuario:** [[HU-002]] — Pagar el coste en UT con la iniciativa
- **Requisitos:** [[REQ-002]]
- **Hito:** H1 — Simulación determinista (se implementa en la fase F1)
- **Datos de prueba:** Sala en memoria con una unidad de INI 3; el cliente falso envía Move con un campo de coste declarado de 1 UT.
- **Pasos:** Enviar la intención y leer el evento ActivationEnded.
- **Resultado esperado:** La reprogramación usa 7 UT (calculado por el servidor), nunca 1; el tiempo actual compartido no cambia.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-103/` (log de mensajes enviados/recibidos por el cliente falso y JSON de resultados).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

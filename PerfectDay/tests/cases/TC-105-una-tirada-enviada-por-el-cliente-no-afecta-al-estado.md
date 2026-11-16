---
id: TC-105
type: test
title: "Una tirada enviada por el cliente no afecta al estado"
status: borrador
tags: [test, hu, error-path, nivel-integracion, hito-H1, pendiente-implementacion]
relations:
  traces_to: [HU-003, REQ-013]
---

# TC-105 — Una tirada enviada por el cliente no afecta al estado

- **Tipo:** camino de error
- **Nivel:** integración (Vitest con servidor real en memoria y cliente falso de protocolo)
- **Historia de usuario:** [[HU-003]] — Tiradas reproducibles con semilla en el servidor
- **Requisitos:** [[REQ-013]]
- **Hito:** H1 — Simulación determinista (se implementa en la fase F1)
- **Datos de prueba:** Sala en memoria; el cliente falso envía Attack con un campo extra rolls=[0.99, 0.99].
- **Pasos:** Enviar la intención y comparar con la ejecución de referencia de la misma semilla.
- **Resultado esperado:** La intención se rechaza por esquema o el campo se descarta; las tiradas del evento AtaqueResuelto son las del servidor.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-105/` (log de mensajes enviados/recibidos por el cliente falso y JSON de resultados).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

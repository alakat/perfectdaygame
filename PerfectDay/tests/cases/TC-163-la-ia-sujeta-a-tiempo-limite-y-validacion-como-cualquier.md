---
id: TC-163
type: test
title: "La IA sujeta a tiempo límite y validación como cualquier cliente"
status: borrador
tags: [test, hu, error-path, nivel-integracion, hito-H3, pendiente-implementacion]
relations:
  traces_to: [HU-031, REQ-040, REQ-041]
---

# TC-163 — La IA sujeta a tiempo límite y validación como cualquier cliente

- **Tipo:** camino de error
- **Nivel:** integración (Vitest con servidor real en memoria y cliente falso de protocolo)
- **Historia de usuario:** [[HU-031]] — Jugar una partida contra la IA
- **Requisitos:** [[REQ-040]], [[REQ-041]]
- **Hito:** H3 — Alfa jugable (se implementa en la fase F3)
- **Datos de prueba:** Sala en memoria con la IA configurada para no responder y otra IA de prueba que envía un Move inválido.
- **Pasos:** Esperar el tiempo límite; enviar el Move inválido.
- **Resultado esperado:** Se aplica la política de tiempo límite; el Move se rechaza con Rejected y el estado no cambia.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-163/` (log de mensajes enviados/recibidos por el cliente falso y JSON de resultados).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

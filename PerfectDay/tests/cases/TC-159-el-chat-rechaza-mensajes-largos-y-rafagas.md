---
id: TC-159
type: test
title: "El chat rechaza mensajes largos y ráfagas"
status: borrador
tags: [test, hu, error-path, nivel-integracion, hito-H3, pendiente-implementacion]
relations:
  traces_to: [HU-029, REQ-037]
---

# TC-159 — El chat rechaza mensajes largos y ráfagas

- **Tipo:** camino de error
- **Nivel:** integración (Vitest con servidor real en memoria y cliente falso de protocolo)
- **Historia de usuario:** [[HU-029]] — Chatear en el lobby y en la partida
- **Requisitos:** [[REQ-037]]
- **Hito:** H3 — Alfa jugable (se implementa en la fase F3)
- **Datos de prueba:** Límites de test: 200 caracteres y 5 mensajes cada 10 s.
- **Pasos:** Enviar un mensaje de 201 caracteres y 6 mensajes seguidos.
- **Resultado esperado:** Rechazos LONGITUD y FRECUENCIA al emisor; la sala sigue procesando intenciones.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-159/` (log de mensajes enviados/recibidos por el cliente falso y JSON de resultados).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

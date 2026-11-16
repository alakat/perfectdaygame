---
id: TC-153
type: test
title: "Rechazo, cancelación y tiempo límite devuelven a ambos al lobby"
status: borrador
tags: [test, hu, error-path, nivel-integracion, hito-H3, pendiente-implementacion]
relations:
  traces_to: [HU-026, REQ-032]
---

# TC-153 — Rechazo, cancelación y tiempo límite devuelven a ambos al lobby

- **Tipo:** camino de error
- **Nivel:** integración (Vitest con servidor real en memoria y cliente falso de protocolo)
- **Historia de usuario:** [[HU-026]] — Preparar la partida hasta empezar
- **Requisitos:** [[REQ-032]]
- **Hito:** H3 — Alfa jugable (se implementa en la fase F3)
- **Datos de prueba:** Tres escenarios: Decline en INVITADO; Cancel en EJÉRCITOS; tiempo límite de 2 s agotado en DESPLIEGUE.
- **Pasos:** Ejecutar cada escenario y enviar después un SubmitArmy fuera de fase.
- **Resultado esperado:** Ambos jugadores en LOBBY en los tres escenarios; el SubmitArmy fuera de fase se rechaza con FASE_INCORRECTA.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-153/` (log de mensajes enviados/recibidos por el cliente falso y JSON de resultados).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

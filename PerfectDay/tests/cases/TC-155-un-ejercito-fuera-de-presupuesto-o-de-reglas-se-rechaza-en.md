---
id: TC-155
type: test
title: "Un ejército fuera de presupuesto o de reglas se rechaza en el servidor"
status: borrador
tags: [test, hu, error-path, nivel-integracion, hito-H3, pendiente-implementacion]
relations:
  traces_to: [HU-027, REQ-033, REQ-024]
---

# TC-155 — Un ejército fuera de presupuesto o de reglas se rechaza en el servidor

- **Tipo:** camino de error
- **Nivel:** integración (Vitest con servidor real en memoria y cliente falso de protocolo)
- **Historia de usuario:** [[HU-027]] — Componer un ejército validado
- **Requisitos:** [[REQ-033]], [[REQ-024]]
- **Hito:** H3 — Alfa jugable (se implementa en la fase F3)
- **Datos de prueba:** Ejército de 104 puntos; otro con 3 héroes cuando el límite es 1; envío directo por cliente falso.
- **Pasos:** SubmitArmy con cada ejército.
- **Resultado esperado:** ArmyRejected con errores PRESUPUESTO y LIMITE_HEROES; la fase sigue en EJÉRCITOS.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-155/` (log de mensajes enviados/recibidos por el cliente falso y JSON de resultados).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

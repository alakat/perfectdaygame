---
id: TC-136
type: test
title: "Declarar un coste base inferior al mínimo se rechaza"
status: borrador
tags: [test, hu, error-path, nivel-integracion, hito-H4, pendiente-implementacion]
relations:
  traces_to: [HU-018, REQ-024]
---

# TC-136 — Declarar un coste base inferior al mínimo se rechaza

- **Tipo:** camino de error
- **Nivel:** integración (Vitest con servidor real en memoria y cliente falso de protocolo)
- **Historia de usuario:** [[HU-018]] — Calcular el coste en puntos con point-buy
- **Requisitos:** [[REQ-024]]
- **Hito:** H4 — Creación de unidades (se implementa en la fase F4)
- **Datos de prueba:** Unidad de jugador cuyo point-buy da 30 con coste declarado 20.
- **Pasos:** POST /units.
- **Resultado esperado:** 400 con motivo COSTE_INFERIOR_AL_MINIMO y el mínimo 30 en la respuesta.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-136/` (log de mensajes enviados/recibidos por el cliente falso y JSON de resultados).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

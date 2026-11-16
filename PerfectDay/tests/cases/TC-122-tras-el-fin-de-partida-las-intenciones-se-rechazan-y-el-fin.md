---
id: TC-122
type: test
title: "Tras el fin de partida las intenciones se rechazan y el fin llega a ambos clientes"
status: borrador
tags: [test, hu, error-path, nivel-integracion, hito-H1, pendiente-implementacion]
relations:
  traces_to: [HU-011, REQ-011]
---

# TC-122 — Tras el fin de partida las intenciones se rechazan y el fin llega a ambos clientes

- **Tipo:** camino de error
- **Nivel:** integración (Vitest con servidor real en memoria y cliente falso de protocolo)
- **Historia de usuario:** [[HU-011]] — Ganar la partida por aniquilación
- **Requisitos:** [[REQ-011]]
- **Hito:** H1 — Simulación determinista (se implementa en la fase F1)
- **Datos de prueba:** Sala en memoria con dos clientes falsos; la última unidad de B muere por un tick de veneno.
- **Pasos:** Avanzar hasta el tick; después el cliente A envía Move.
- **Resultado esperado:** Ambos clientes reciben PartidaTerminada; el Move se rechaza con PARTIDA_TERMINADA y el estado no cambia.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-122/` (log de mensajes enviados/recibidos por el cliente falso y JSON de resultados).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

---
id: TC-144
type: test
title: "Reproducir el registro de una partida da el mismo estado final"
status: borrador
tags: [test, hu, happy-path, nivel-integracion, hito-H2, pendiente-implementacion]
relations:
  traces_to: [HU-022, REQ-039]
---

# TC-144 — Reproducir el registro de una partida da el mismo estado final

- **Tipo:** camino feliz
- **Nivel:** integración (Vitest con servidor real en memoria y cliente falso de protocolo)
- **Historia de usuario:** [[HU-022]] — Repetir una partida desde su registro de eventos
- **Requisitos:** [[REQ-039]]
- **Hito:** H2 — Vertical slice (se implementa en la fase F2)
- **Datos de prueba:** Registro de eventos de partida de una partida completa del vertical slice (semilla, hash, intenciones).
- **Pasos:** Reproducir las intenciones sobre el núcleo de reglas y comparar eventos y estado final.
- **Resultado esperado:** Eventos idénticos y estado final estructuralmente igual.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-144/` (log de mensajes enviados/recibidos por el cliente falso y JSON de resultados).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

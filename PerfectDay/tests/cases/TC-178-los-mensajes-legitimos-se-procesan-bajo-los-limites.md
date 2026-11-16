---
id: TC-178
type: test
title: "Los mensajes legítimos se procesan bajo los límites configurados"
status: borrador
tags: [test, hu, happy-path, nivel-integracion, hito-H5, pendiente-implementacion]
relations:
  traces_to: [HU-039, REQ-071]
---

# TC-178 — Los mensajes legítimos se procesan bajo los límites configurados

- **Tipo:** camino feliz
- **Nivel:** integración (Vitest con servidor real en memoria y cliente falso de protocolo)
- **Historia de usuario:** [[HU-039]] — Protegerse de entradas maliciosas
- **Requisitos:** [[REQ-071]]
- **Hito:** H5 — Iteración cerrada (se implementa en la fase F5)
- **Datos de prueba:** Sala en memoria con límites de test (64 KB, 20 mensajes/s); dos clientes falsos que juegan a ritmo normal.
- **Pasos:** Jugar una partida guionizada.
- **Resultado esperado:** 0 rechazos por límites; partida completa.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-178/` (log de mensajes enviados/recibidos por el cliente falso y JSON de resultados).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

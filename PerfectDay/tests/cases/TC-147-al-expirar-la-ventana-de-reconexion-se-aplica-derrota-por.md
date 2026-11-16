---
id: TC-147
type: test
title: "Al expirar la ventana de reconexión se aplica derrota por abandono"
status: borrador
tags: [test, hu, error-path, nivel-integracion, hito-H2, pendiente-implementacion]
relations:
  traces_to: [HU-023, REQ-036]
---

# TC-147 — Al expirar la ventana de reconexión se aplica derrota por abandono

- **Tipo:** camino de error
- **Nivel:** integración (Vitest con servidor real en memoria y cliente falso de protocolo)
- **Historia de usuario:** [[HU-023]] — Reconectar a una partida en curso
- **Requisitos:** [[REQ-036]]
- **Hito:** H2 — Vertical slice (se implementa en la fase F2)
- **Datos de prueba:** Sala en memoria con ventana de 2 s (configuración de test).
- **Pasos:** Desconectar al cliente falso B y esperar 3 s.
- **Resultado esperado:** PartidaTerminada{ganador: A, motivo: abandono}; un intento de reconexión posterior se rechaza.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-147/` (log de mensajes enviados/recibidos por el cliente falso y JSON de resultados).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

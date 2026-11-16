---
id: TC-157
type: test
title: "El servidor rechaza posiciones de despliegue inválidas"
status: borrador
tags: [test, hu, error-path, nivel-integracion, hito-H3, pendiente-implementacion]
relations:
  traces_to: [HU-028, REQ-034]
---

# TC-157 — El servidor rechaza posiciones de despliegue inválidas

- **Tipo:** camino de error
- **Nivel:** integración (Vitest con servidor real en memoria y cliente falso de protocolo)
- **Historia de usuario:** [[HU-028]] — Desplegar unidades por zonas
- **Requisitos:** [[REQ-034]]
- **Hito:** H3 — Alfa jugable (se implementa en la fase F3)
- **Datos de prueba:** Colocaciones fuera de la zona, sobre roca no transitable de prueba y dos unidades en la misma casilla.
- **Pasos:** SubmitDeployment con cada colocación; inspeccionar la proyección de estado del rival.
- **Resultado esperado:** Rechazos FUERA_DE_ZONA, NO_TRANSITABLE y OCUPADA con la casilla; la proyección del rival no contiene posiciones.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-157/` (log de mensajes enviados/recibidos por el cliente falso y JSON de resultados).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

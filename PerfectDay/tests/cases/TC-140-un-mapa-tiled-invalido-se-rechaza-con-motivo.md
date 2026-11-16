---
id: TC-140
type: test
title: "Un mapa Tiled inválido se rechaza con motivo"
status: borrador
tags: [test, hu, error-path, nivel-integracion, hito-H3, pendiente-implementacion]
relations:
  traces_to: [HU-020, REQ-051]
---

# TC-140 — Un mapa Tiled inválido se rechaza con motivo

- **Tipo:** camino de error
- **Nivel:** integración (Vitest con servidor real en memoria y cliente falso de protocolo)
- **Historia de usuario:** [[HU-020]] — Jugar en mapas Tiled
- **Requisitos:** [[REQ-051]]
- **Hito:** H3 — Alfa jugable (se implementa en la fase F3)
- **Datos de prueba:** Mapa con un tile de terreno inexistente y otro sin capa de zonas.
- **Pasos:** Cargar ambos mapas.
- **Resultado esperado:** Dos errores con motivo TERRENO_DESCONOCIDO y SIN_ZONAS; no aparecen en la lista de mapas.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-140/` (log de mensajes enviados/recibidos por el cliente falso y JSON de resultados).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

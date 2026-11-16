---
id: TC-139
type: test
title: "Los 3 mapas del MVP cargan con sus zonas de despliegue"
status: borrador
tags: [test, hu, happy-path, nivel-integracion, hito-H3, pendiente-implementacion]
relations:
  traces_to: [HU-020, REQ-051]
---

# TC-139 — Los 3 mapas del MVP cargan con sus zonas de despliegue

- **Tipo:** camino feliz
- **Nivel:** integración (Vitest con servidor real en memoria y cliente falso de protocolo)
- **Historia de usuario:** [[HU-020]] — Jugar en mapas Tiled
- **Requisitos:** [[REQ-051]]
- **Hito:** H3 — Alfa jugable (se implementa en la fase F3)
- **Datos de prueba:** Mapas Tiled del repositorio: original 10×10 migrado y dos nuevos (uno no cuadrado).
- **Pasos:** Cargar y validar cada mapa en el servidor.
- **Resultado esperado:** 3 mapas válidos con dimensiones correctas y 2 zonas de despliegue cada uno.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-139/` (log de mensajes enviados/recibidos por el cliente falso y JSON de resultados).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

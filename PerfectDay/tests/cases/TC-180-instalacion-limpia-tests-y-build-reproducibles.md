---
id: TC-180
type: test
title: "Instalación limpia, tests y build reproducibles"
status: borrador
tags: [test, hu, happy-path, nivel-integracion, hito-H5, pendiente-implementacion]
relations:
  traces_to: [HU-040, REQ-072, REQ-073, REQ-074]
---

# TC-180 — Instalación limpia, tests y build reproducibles

- **Tipo:** camino feliz
- **Nivel:** integración (Vitest con servidor real en memoria y cliente falso de protocolo)
- **Historia de usuario:** [[HU-040]] — Construir, probar y desplegar de forma reproducible
- **Requisitos:** [[REQ-072]], [[REQ-073]], [[REQ-074]]
- **Hito:** H5 — Iteración cerrada (se implementa en la fase F5)
- **Datos de prueba:** Clon limpio del repositorio en un directorio temporal con la versión de Node fijada.
- **Pasos:** Instalar con el comando único, ejecutar lint, tests y build dos veces.
- **Resultado esperado:** Exit 0 en todo; artefactos de build idénticos; informe HTML con evidencias generado.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-180/` (log de mensajes enviados/recibidos por el cliente falso y JSON de resultados).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

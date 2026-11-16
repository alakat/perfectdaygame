---
id: TC-129
type: test
title: "La migración produce un catálogo válido, completo y reproducible"
status: borrador
tags: [test, hu, happy-path, nivel-unitario, hito-H1, pendiente-implementacion]
relations:
  traces_to: [HU-015, REQ-025]
---

# TC-129 — La migración produce un catálogo válido, completo y reproducible

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest sobre el paquete afectado, sin red ni UI)
- **Historia de usuario:** [[HU-015]] — Migrar el contenido original
- **Requisitos:** [[REQ-025]]
- **Hito:** H1 — Simulación determinista (se implementa en la fase F1)
- **Datos de prueba:** Ficheros .properties originales de PerfectDay_MinisDatabase/src/main/data.
- **Pasos:** Ejecutar la migración dos veces y validar el resultado con el esquema de contenido.
- **Resultado esperado:** Recuentos 8/8/2/3/2/3/3/3; Curandero y Cañón marcados como corregidos; ambos catálogos idénticos (mismo hash); informe de diferencias generado.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-129/` (log y JSON de Vitest con las aserciones del caso).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

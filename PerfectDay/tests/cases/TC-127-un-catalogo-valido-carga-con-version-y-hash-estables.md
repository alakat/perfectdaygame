---
id: TC-127
type: test
title: "Un catálogo válido carga con versión y hash estables"
status: borrador
tags: [test, hu, happy-path, nivel-unitario, hito-H1, pendiente-implementacion]
relations:
  traces_to: [HU-014, REQ-020]
---

# TC-127 — Un catálogo válido carga con versión y hash estables

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest sobre el paquete afectado, sin red ni UI)
- **Historia de usuario:** [[HU-014]] — Cargar un catálogo de contenido validado
- **Requisitos:** [[REQ-020]]
- **Hito:** H1 — Simulación determinista (se implementa en la fase F1)
- **Datos de prueba:** Catálogo migrado + una unidad nueva que reutiliza espada y cruz radio 1.
- **Pasos:** Cargar el catálogo dos veces y calcular el hash.
- **Resultado esperado:** Carga sin errores; mismo hash en ambas cargas; la unidad nueva está en el catálogo.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-127/` (log y JSON de Vitest con las aserciones del caso).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

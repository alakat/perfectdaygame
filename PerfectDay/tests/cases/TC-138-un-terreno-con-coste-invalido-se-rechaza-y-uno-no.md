---
id: TC-138
type: test
title: "Un terreno con coste inválido se rechaza y uno no transitable no es alcanzable"
status: borrador
tags: [test, hu, error-path, nivel-unitario, hito-H1, pendiente-implementacion]
relations:
  traces_to: [HU-019, REQ-050]
---

# TC-138 — Un terreno con coste inválido se rechaza y uno no transitable no es alcanzable

- **Tipo:** camino de error
- **Nivel:** unitario (Vitest sobre el paquete afectado, sin red ni UI)
- **Historia de usuario:** [[HU-019]] — Definir terrenos en datos
- **Requisitos:** [[REQ-050]]
- **Hito:** H1 — Simulación determinista (se implementa en la fase F1)
- **Datos de prueba:** Terreno con coste −1; otro 'agua' con transitable=false en (1,0).
- **Pasos:** Validar el catálogo; calcular alcanzables con agua.
- **Resultado esperado:** Error de esquema en terrains.<id>.cost; (1,0) nunca alcanzable.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-138/` (log y JSON de Vitest con las aserciones del caso).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

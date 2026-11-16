---
id: TC-160
type: test
title: "El simulador juega 100 partidas IA contra IA deterministas"
status: borrador
tags: [test, hu, happy-path, nivel-unitario, hito-H1, pendiente-implementacion]
relations:
  traces_to: [HU-030, REQ-041, REQ-013]
---

# TC-160 — El simulador juega 100 partidas IA contra IA deterministas

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest sobre el paquete afectado, sin red ni UI)
- **Historia de usuario:** [[HU-030]] — Simular partidas IA contra IA
- **Requisitos:** [[REQ-041]], [[REQ-013]]
- **Hito:** H1 — Simulación determinista (se implementa en la fase F1)
- **Datos de prueba:** Catálogo migrado; mapa 10×10 original; semillas 1..100.
- **Pasos:** Ejecutar apps/sim dos veces con las mismas semillas.
- **Resultado esperado:** 100 partidas terminadas con ganador; hashes de registros idénticos entre ejecuciones.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-160/` (log y JSON de Vitest con las aserciones del caso).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

---
id: TC-104
type: test
title: "Misma semilla e intenciones producen las mismas tiradas y eventos"
status: borrador
tags: [test, hu, happy-path, nivel-unitario, hito-H1, pendiente-implementacion]
relations:
  traces_to: [HU-003, REQ-013]
---

# TC-104 — Misma semilla e intenciones producen las mismas tiradas y eventos

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest sobre el paquete afectado, sin red ni UI)
- **Historia de usuario:** [[HU-003]] — Tiradas reproducibles con semilla en el servidor
- **Requisitos:** [[REQ-013]]
- **Hito:** H1 — Simulación determinista (se implementa en la fase F1)
- **Datos de prueba:** Semilla fija 42; guion de 20 intenciones de ataque entre dos unidades originales del catálogo migrado.
- **Pasos:** Ejecutar el guion dos veces sobre el núcleo de reglas con generadores nuevos de semilla 42 y comparar los eventos.
- **Resultado esperado:** Las dos listas de eventos son idénticas, incluidas todas las tiradas registradas.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-104/` (log y JSON de Vitest con las aserciones del caso).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

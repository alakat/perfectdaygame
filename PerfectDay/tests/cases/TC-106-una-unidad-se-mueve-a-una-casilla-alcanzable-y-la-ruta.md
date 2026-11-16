---
id: TC-106
type: test
title: "Una unidad se mueve a una casilla alcanzable y la ruta viaja en el evento"
status: borrador
tags: [test, hu, happy-path, nivel-unitario, hito-H1, pendiente-implementacion]
relations:
  traces_to: [HU-004, REQ-003]
---

# TC-106 — Una unidad se mueve a una casilla alcanzable y la ruta viaja en el evento

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest sobre el paquete afectado, sin red ni UI)
- **Historia de usuario:** [[HU-004]] — Mover una unidad por el campo de batalla
- **Requisitos:** [[REQ-003]]
- **Hito:** H1 — Simulación determinista (se implementa en la fase F1)
- **Datos de prueba:** Mapa 5×5 con roca en (2,1); unidad con MOV 3 en (0,0); otra unidad en (0,2).
- **Pasos:** Calcular casillas alcanzables y decidir Move a (2,0).
- **Resultado esperado:** Evento UnidadMovida con ruta [(0,0),(1,0),(2,0)] y coste fijo de movimiento; (0,2) y casillas tras la roca con coste > 3 no son alcanzables.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-106/` (log y JSON de Vitest con las aserciones del caso).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

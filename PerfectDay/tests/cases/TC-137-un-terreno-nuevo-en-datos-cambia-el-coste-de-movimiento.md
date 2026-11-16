---
id: TC-137
type: test
title: "Un terreno nuevo en datos cambia el coste de movimiento"
status: borrador
tags: [test, hu, happy-path, nivel-unitario, hito-H1, pendiente-implementacion]
relations:
  traces_to: [HU-019, REQ-050]
---

# TC-137 — Un terreno nuevo en datos cambia el coste de movimiento

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest sobre el paquete afectado, sin red ni UI)
- **Historia de usuario:** [[HU-019]] — Definir terrenos en datos
- **Requisitos:** [[REQ-050]]
- **Hito:** H1 — Simulación determinista (se implementa en la fase F1)
- **Datos de prueba:** Catálogo con terreno 'pantano' coste 2; mapa 3×1 hierba-pantano-hierba; unidad MOV 3 en (0,0).
- **Pasos:** Calcular casillas alcanzables.
- **Resultado esperado:** (1,0) coste 2 y (2,0) coste 3 alcanzables; coordenadas x a la derecha e y hacia abajo.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-137/` (log y JSON de Vitest con las aserciones del caso).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

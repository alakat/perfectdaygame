---
id: TC-108
type: test
title: "Un ataque dentro de alcance aplica las funciones de impacto y daño golden"
status: borrador
tags: [test, hu, happy-path, nivel-unitario, hito-H1, pendiente-implementacion]
relations:
  traces_to: [HU-005, REQ-004, REQ-005]
---

# TC-108 — Un ataque dentro de alcance aplica las funciones de impacto y daño golden

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest sobre el paquete afectado, sin red ni UI)
- **Historia de usuario:** [[HU-005]] — Atacar a una unidad enemiga
- **Requisitos:** [[REQ-004]], [[REQ-005]]
- **Hito:** H1 — Simulación determinista (se implementa en la fase F1)
- **Datos de prueba:** Atacante ATQ 3, FUE 1 con espada (fuerza 1); defensor DEF 3, RES 1, VIT 3 (300 PV); tiradas fijadas r1=0.6, r2=0.95.
- **Pasos:** Decidir Attack contra el defensor adyacente.
- **Resultado esperado:** Impacto 1.1; daño base max(1, 1+1−1) = 1; crítico ×2 → 2,2 → 220 PV enteros; defensor vivo con 80 PV; evento AtaqueResuelto con crit=true y tiradas [0.6, 0.95].
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-108/` (log y JSON de Vitest con las aserciones del caso).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

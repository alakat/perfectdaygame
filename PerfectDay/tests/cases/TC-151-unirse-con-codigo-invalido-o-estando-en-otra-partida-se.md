---
id: TC-151
type: test
title: "Unirse con código inválido o estando en otra partida se rechaza"
status: borrador
tags: [test, hu, error-path, nivel-integracion, hito-H3, pendiente-implementacion]
relations:
  traces_to: [HU-025, REQ-031]
---

# TC-151 — Unirse con código inválido o estando en otra partida se rechaza

- **Tipo:** camino de error
- **Nivel:** integración (Vitest con servidor real en memoria y cliente falso de protocolo)
- **Historia de usuario:** [[HU-025]] — Usar el lobby y las salas
- **Requisitos:** [[REQ-031]]
- **Hito:** H3 — Alfa jugable (se implementa en la fase F3)
- **Datos de prueba:** Cliente falso B ya en una partida activa; código 'ZZZZ' inexistente.
- **Pasos:** B intenta unirse a otra sala; C intenta unirse con 'ZZZZ'.
- **Resultado esperado:** Errores YA_EN_PARTIDA y CODIGO_INVALIDO; ninguna sala cambia.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-151/` (log de mensajes enviados/recibidos por el cliente falso y JSON de resultados).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

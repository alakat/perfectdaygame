---
id: TC-152
type: test
title: "La preparación recorre todas las fases hasta EN_PARTIDA"
status: borrador
tags: [test, hu, happy-path, nivel-integracion, hito-H3, pendiente-implementacion]
relations:
  traces_to: [HU-026, REQ-032]
---

# TC-152 — La preparación recorre todas las fases hasta EN_PARTIDA

- **Tipo:** camino feliz
- **Nivel:** integración (Vitest con servidor real en memoria y cliente falso de protocolo)
- **Historia de usuario:** [[HU-026]] — Preparar la partida hasta empezar
- **Requisitos:** [[REQ-032]]
- **Hito:** H3 — Alfa jugable (se implementa en la fase F3)
- **Datos de prueba:** Dos clientes falsos con ejércitos válidos y despliegue automático; mapa 10×10.
- **Pasos:** Invite, Accept, SubmitArmy×2, MapAssigned, SubmitDeployment×2, Ready×2.
- **Resultado esperado:** Secuencia de fases LOBBY…EN_PARTIDA en ese orden y MatchStarted para ambos.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-152/` (log de mensajes enviados/recibidos por el cliente falso y JSON de resultados).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

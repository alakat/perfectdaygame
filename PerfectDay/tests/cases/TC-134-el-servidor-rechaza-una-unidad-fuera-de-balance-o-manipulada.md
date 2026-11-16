---
id: TC-134
type: test
title: "El servidor rechaza una unidad fuera de balance o manipulada"
status: borrador
tags: [test, hu, error-path, nivel-integracion, hito-H4, pendiente-implementacion]
relations:
  traces_to: [HU-017, REQ-023]
---

# TC-134 — El servidor rechaza una unidad fuera de balance o manipulada

- **Tipo:** camino de error
- **Nivel:** integración (Vitest con servidor real en memoria y cliente falso de protocolo)
- **Historia de usuario:** [[HU-017]] — Publicar una unidad validada en el catálogo compartido
- **Requisitos:** [[REQ-023]]
- **Hito:** H4 — Creación de unidades (se implementa en la fase F4)
- **Datos de prueba:** Unidad con suma de atributos por encima del límite; otra con hash de contenido que no coincide al empezar la partida.
- **Pasos:** POST /units con la primera; SubmitArmy con la segunda.
- **Resultado esperado:** 400 con motivo LIMITE_BALANCE; ArmyRejected con motivo HASH_CONTENIDO; nada se guarda.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-134/` (log de mensajes enviados/recibidos por el cliente falso y JSON de resultados).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).

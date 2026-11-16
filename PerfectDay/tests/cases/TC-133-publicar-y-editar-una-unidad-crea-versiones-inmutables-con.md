---
id: TC-133
type: test
title: "Publicar y editar una unidad crea versiones inmutables con autor"
status: borrador
tags: [test, hu, happy-path, nivel-integracion, hito-H4, pendiente-implementacion]
relations:
  traces_to: [HU-017, REQ-023]
---

# TC-133 — Publicar y editar una unidad crea versiones inmutables con autor

- **Tipo:** camino feliz
- **Nivel:** integración (Vitest con servidor real en memoria y cliente falso de protocolo)
- **Historia de usuario:** [[HU-017]] — Publicar una unidad validada en el catálogo compartido
- **Requisitos:** [[REQ-023]]
- **Hito:** H4 — Creación de unidades (se implementa en la fase F4)
- **Datos de prueba:** API en memoria con usuario 'ana' del proveedor OAuth falso; unidad válida; ejército guardado que referencia la versión 1.
- **Pasos:** POST /units, PUT de la misma unidad con un cambio de descripción y leer el ejército guardado.
- **Resultado esperado:** Versiones 1 y 2 con autor 'ana'; la versión 1 no cambia; el ejército sigue apuntando a la 1.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-133/` (log de mensajes enviados/recibidos por el cliente falso y JSON de resultados).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).
